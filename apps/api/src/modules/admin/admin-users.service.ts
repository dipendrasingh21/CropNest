import type {
  PublicUserDto,
  UserAdminDetailDto,
  UserBanRequest,
  UserAppealDecision,
  UserRestoreRequest,
  UserRoleChangeRequest,
  UserRole,
  UserStatus,
  UserQueryParams,
} from "@scs/shared-types";
import { AppError } from "../../common/errors/app-error";
import { prisma } from "../../lib/prisma";
import { userService } from "../users/user.service";
import { auditLogRepository } from "../audit-logs/audit-log.repository";
import { notificationService } from "../notifications/notification.service";
import { sendUserPushNotification } from "../notifications/push-notification.service";
import { hashPassword, verifyPassword } from "../../common/utils/password";
import { refreshSessionRepository } from "../auth/refresh-session.repository";

type RequestMeta = { ip?: string; userAgent?: string };

function ensureAdminOrThrow(actor: { userId: string; role: string }) {
  if (
    ![
      "ADMIN",
      "SUPER_ADMIN",
      "OPERATIONS_MANAGER",
      "LOGISTICS_LEAD",
      "FINANCE_ANALYST",
      "VERIFICATION_OFFICER",
      "COLD_CHAIN_MONITOR",
      "SUPPORT_ADMIN",
    ].includes(actor.role)
  ) {
    throw new AppError("Administrator access required", {
      code: "FORBIDDEN",
      statusCode: 403,
    });
  }
}

const PUBLIC_USER_SELECT = {
  id: true,
  phone: true,
  email: true,
  username: true,
  loginId: true,
  name: true,
  role: true,
  status: true,
  suspensionEndDate: true,
  suspensionReason: true,
  appealText: true,
  verificationStatus: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
  lastLoginAt: true,
} as const;

export class AdminUsersService {
  async verifySuperAdminPassword(userId: string, password: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, passwordHash: true },
    });
    if (user?.role !== "SUPER_ADMIN") {
      throw new AppError("Super Admin access required", { code: "FORBIDDEN", statusCode: 403 });
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      throw new AppError("Password confirmation failed", {
        code: "INVALID_CREDENTIALS",
        statusCode: 401,
      });
    }
  }

  async createAdmin(
    actor: { userId: string; role: string },
    input: {
      name: string;
      email: string;
      password: string;
      role: "ADMIN";
      superAdminPassword: string;
    },
    meta: RequestMeta = {},
  ): Promise<PublicUserDto> {
    if (actor.role !== "SUPER_ADMIN") {
      throw new AppError("Super Admin access required", { code: "FORBIDDEN", statusCode: 403 });
    }
    await this.verifySuperAdminPassword(actor.userId, input.superAdminPassword);
    const email = input.email.trim().toLowerCase();
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
      throw new AppError("A user with this email already exists", {
        code: "USER_EMAIL_CONFLICT",
        statusCode: 409,
      });
    }
    const created = await prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        passwordHash: await hashPassword(input.password),
        role: input.role,
        status: "ACTIVE",
        verificationStatus: "VERIFIED",
        roleAssignments: {
          create: {
            role: input.role,
            scopeKey: "GLOBAL",
            isPrimary: true,
          },
        },
      },
      select: PUBLIC_USER_SELECT,
    });
    await auditLogRepository.create({
      userId: actor.userId,
      action: "SUPER_ADMIN_CREATED_ADMIN",
      entity: "USER",
      entityId: created.id,
      oldData: null,
      newData: { id: created.id, email, role: "ADMIN" },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return created as PublicUserDto;
  }

  async listUsers(params: UserQueryParams = {}) {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
    const search = params.search?.trim();
    const where = {
      ...(params.role ? { role: params.role } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.verificationStatus ? { verificationStatus: params.verificationStatus } : {}),
      ...(params.pendingAppeal ? { status: "SUSPENDED" as const, appealText: { not: null } } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { phone: { contains: search, mode: "insensitive" as const } },
              { username: { contains: search, mode: "insensitive" as const } },
              { loginId: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: PUBLIC_USER_SELECT,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);
    return {
      items: items as PublicUserDto[],
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    };
  }

  async banUser(
    actor: { userId: string; role: string },
    targetUserId: string,
    input: UserBanRequest,
    meta: RequestMeta = {},
  ): Promise<PublicUserDto> {
    ensureAdminOrThrow(actor);
    const reasonText =
      input.reasonCode === "OTHER" ? (input.customReason ?? input.reasonCode) : input.reasonCode;
    return this.blockUser(targetUserId, reasonText, actor.userId, meta);
  }

  async blockUser(
    targetUserId: string,
    reason: string,
    adminId: string,
    meta: RequestMeta = {},
  ): Promise<PublicUserDto> {
    if (targetUserId === adminId) {
      throw new AppError("You cannot block your own account", {
        code: "SELF_BLOCK_FORBIDDEN",
        statusCode: 403,
      });
    }
    if (reason.trim().length < 10) {
      throw new AppError("A block reason of at least 10 characters is required", {
        code: "INVALID_BLOCK_REASON",
        statusCode: 422,
      });
    }
    const admin = await prisma.user.findUnique({ where: { id: adminId }, select: { role: true } });
    if (admin?.role !== "ADMIN" && admin?.role !== "SUPER_ADMIN") {
      throw new AppError("Administrator access required", { code: "FORBIDDEN", statusCode: 403 });
    }
    const before = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { ...PUBLIC_USER_SELECT, status: true, role: true },
    });
    if (!before) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    if (
      before.role === "SUPER_ADMIN" ||
      (before.role === "ADMIN" && admin.role !== "SUPER_ADMIN")
    ) {
      throw new AppError("You are not authorized to block this administrator", {
        code: "FORBIDDEN_TARGET",
        statusCode: 403,
      });
    }
    if (before.status === "SUSPENDED") {
      return before as PublicUserDto;
    }
    const now = new Date();
    const suspensionEndDate = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);
    const updated = await prisma.$transaction(async (transaction) => {
      const user = await transaction.user.update({
        where: { id: targetUserId },
        data: {
          status: "SUSPENDED",
          suspensionEndDate,
          suspensionReason: reason.trim(),
          appealText: null,
        },
        select: PUBLIC_USER_SELECT,
      });
      await transaction.refreshSession.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: now, lastUsedAt: now },
      });
      return user;
    });
    await auditLogRepository.create({
      userId: adminId,
      action: "USER_BANNED",
      entity: "USER",
      entityId: targetUserId,
      oldData: { status: before.status },
      newData: { status: "SUSPENDED", suspensionEndDate },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
      reason,
    });
    try {
      await notificationService.createSystemNotification(
        adminId,
        targetUserId,
        "Account temporarily suspended",
        `Your account is suspended for 15 days. Reason: ${reason}`,
        { suspensionEndDate: suspensionEndDate.toISOString() },
      );
      await sendUserPushNotification(
        targetUserId,
        "Account temporarily suspended",
        `Your account is suspended for 15 days. Reason: ${reason}`,
      );
    } catch (error) {
      console.error("Failed to notify blocked user:", error);
    }
    return updated as PublicUserDto;
  }

  async restoreUser(
    actor: { userId: string; role: string },
    targetUserId: string,
    input: UserRestoreRequest,
    meta: RequestMeta = {},
  ): Promise<PublicUserDto> {
    ensureAdminOrThrow(actor);
    const before = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { ...PUBLIC_USER_SELECT, status: true, role: true },
    });
    if (!before) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    if (
      before.role === "SUPER_ADMIN" ||
      (before.role === "ADMIN" && actor.role !== "SUPER_ADMIN")
    ) {
      throw new AppError("You are not authorized to modify this administrator", {
        code: "FORBIDDEN_TARGET",
        statusCode: 403,
      });
    }
    if (before.status !== "SUSPENDED") {
      return before as PublicUserDto;
    }
    const nextStatus: UserStatus = "ACTIVE";
    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: {
        status: nextStatus,
        suspensionEndDate: null,
        suspensionReason: null,
        appealText: null,
      },
      select: PUBLIC_USER_SELECT,
    });
    await auditLogRepository.create({
      userId: actor.userId,
      action: "USER_RESTORED",
      entity: "USER",
      entityId: targetUserId,
      oldData: { status: before.status },
      newData: { status: nextStatus, reason: input.reason ?? null },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
      reason: input.reason ?? "Administrative restore",
    });
    return updated as PublicUserDto;
  }

  async updateManagedUser(
    actor: { userId: string; role: string },
    targetUserId: string,
    input: { name?: string; email?: string | null; phone?: string | null },
    meta: RequestMeta = {},
  ): Promise<PublicUserDto> {
    if (actor.role !== "SUPER_ADMIN") {
      throw new AppError("Super Admin access required", { code: "FORBIDDEN", statusCode: 403 });
    }
    const before = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { ...PUBLIC_USER_SELECT, role: true },
    });
    if (!before) throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    if (before.role === "SUPER_ADMIN") {
      throw new AppError("Super Admin accounts cannot be modified through user management", {
        code: "FORBIDDEN_TARGET",
        statusCode: 403,
      });
    }

    const name = input.name?.trim();
    const email = input.email === undefined ? undefined : input.email?.trim().toLowerCase() || null;
    const phone = input.phone === undefined ? undefined : input.phone?.trim() || null;
    const duplicate = await prisma.user.findFirst({
      where: {
        id: { not: targetUserId },
        OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])],
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new AppError("Email or phone is already assigned to another account", {
        code: "USER_IDENTITY_CONFLICT",
        statusCode: 409,
      });
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: {
        ...(name ? { name } : {}),
        ...(email !== undefined ? { email } : {}),
        ...(phone !== undefined ? { phone } : {}),
      },
      select: PUBLIC_USER_SELECT,
    });
    await auditLogRepository.create({
      userId: actor.userId,
      action: "SUPER_ADMIN_USER_EDITED",
      entity: "USER",
      entityId: targetUserId,
      oldData: { name: before.name, email: before.email, phone: before.phone },
      newData: { name: updated.name, email: updated.email, phone: updated.phone },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    return updated as PublicUserDto;
  }

  async submitAppeal(userId: string, text: string): Promise<PublicUserDto> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, status: true, suspensionEndDate: true },
    });
    if (!user) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    if (user.status !== "SUSPENDED") {
      throw new AppError("Only suspended users can submit an appeal", {
        code: "APPEAL_NOT_ALLOWED",
        statusCode: 409,
      });
    }
    const appealText = text.trim();
    if (appealText.length < 10 || appealText.length > 2000) {
      throw new AppError("Appeal text must be between 10 and 2000 characters", {
        code: "INVALID_APPEAL",
        statusCode: 422,
      });
    }
    if (user.suspensionEndDate && user.suspensionEndDate <= new Date()) {
      await this.expireTemporaryBlocks();
      throw new AppError("The suspension period has ended; sign in again to restore access", {
        code: "SUSPENSION_EXPIRED",
        statusCode: 409,
      });
    }
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { appealText },
      select: PUBLIC_USER_SELECT,
    });
    await auditLogRepository.create({
      userId,
      action: "USER_APPEAL_SUBMITTED",
      entity: "USER",
      entityId: userId,
      oldData: null,
      newData: { appealText },
    });
    return updated as PublicUserDto;
  }

  async reviewAppeal(
    actor: { userId: string; role: string },
    targetUserId: string,
    decision: UserAppealDecision,
    meta: RequestMeta = {},
  ): Promise<PublicUserDto> {
    ensureAdminOrThrow(actor);
    if (decision === "APPROVE") {
      throw new AppError("Use evidence-based reactivation to approve an appeal", {
        code: "REACTIVATION_EVIDENCE_REQUIRED",
        statusCode: 422,
      });
    }
    const before = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { ...PUBLIC_USER_SELECT, status: true, role: true },
    });
    if (!before) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    if (before.role === "SUPER_ADMIN") {
      throw new AppError("Super Admin accounts cannot be modified through appeal review", {
        code: "FORBIDDEN_TARGET",
        statusCode: 403,
      });
    }
    if (!before.appealText) {
      throw new AppError("This user has no pending appeal", {
        code: "APPEAL_NOT_FOUND",
        statusCode: 404,
      });
    }
    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: { appealText: null },
      select: PUBLIC_USER_SELECT,
    });
    await auditLogRepository.create({
      userId: actor.userId,
      action: "USER_APPEAL_REVIEWED",
      entity: "USER",
      entityId: targetUserId,
      oldData: { status: before.status, appealText: before.appealText },
      newData: { decision, status: updated.status },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
    });
    const title = "Suspension appeal declined";
    const message =
      "Your appeal was reviewed and your current account restriction remains in effect.";
    try {
      await notificationService.createSystemNotification(
        actor.userId,
        targetUserId,
        title,
        message,
      );
    } catch (error) {
      console.error("Failed to notify user about appeal decision:", error);
    }
    try {
      await sendUserPushNotification(targetUserId, title, message);
    } catch (error) {
      console.error("Failed to push appeal decision:", error);
    }
    return updated as PublicUserDto;
  }

  async expireTemporaryBlocks(): Promise<number> {
    const now = new Date();
    const result = await prisma.user.updateMany({
      where: { status: "SUSPENDED", suspensionEndDate: { lte: now } },
      data: { status: "ACTIVE", suspensionEndDate: null },
    });
    return result.count;
  }

  async changeUserRole(
    actor: { userId: string; role: string },
    targetUserId: string,
    input: UserRoleChangeRequest,
    meta: RequestMeta = {},
  ): Promise<PublicUserDto> {
    ensureAdminOrThrow(actor);
    const before = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { ...PUBLIC_USER_SELECT, role: true },
    });
    if (!before) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }
    if (before.role === input.newRole) {
      return before as PublicUserDto;
    }
    if (
      before.role === "ADMIN" ||
      before.role === "SUPER_ADMIN" ||
      input.newRole === "ADMIN" ||
      input.newRole === "SUPER_ADMIN"
    ) {
      throw new AppError(
        "Administrator role changes require a direct database operation and are not exposed through this endpoint",
        { code: "FORBIDDEN_ROLE_CHANGE", statusCode: 403 },
      );
    }
    const newRole = input.newRole as UserRole;
    const updated = await prisma.$transaction(async (tx) => {
      await tx.userRoleAssignment.updateMany({
        where: { userId: targetUserId, isPrimary: true },
        data: { isPrimary: false },
      });
      await tx.userRoleAssignment.updateMany({
        where: {
          userId: targetUserId,
          role: before.role,
          scopeKey: "GLOBAL",
          isActive: true,
        },
        data: { isActive: false },
      });
      await tx.userRoleAssignment.upsert({
        where: {
          userId_role_scopeKey: {
            userId: targetUserId,
            role: newRole,
            scopeKey: "GLOBAL",
          },
        },
        create: {
          userId: targetUserId,
          role: newRole,
          scopeKey: "GLOBAL",
          isActive: true,
          isPrimary: true,
        },
        update: { isActive: true, isPrimary: true, expiresAt: null },
      });
      return tx.user.update({
        where: { id: targetUserId },
        data: { role: newRole },
        select: PUBLIC_USER_SELECT,
      });
    });
    await refreshSessionRepository.revokeAllUserSessions(targetUserId);
    await auditLogRepository.create({
      userId: actor.userId,
      action: "USER_ROLE_CHANGED",
      entity: "USER",
      entityId: targetUserId,
      oldData: { role: before.role },
      newData: { role: newRole },
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
      reason: input.reason,
    });
    return updated as PublicUserDto;
  }

  async getUserDetail(
    actor: { userId: string; role: string },
    targetUserId: string,
  ): Promise<UserAdminDetailDto> {
    ensureAdminOrThrow(actor);
    const base = await userService.getUserForAdmin(targetUserId);
    const [ordersCount, bookingsCount, paymentsCount, disputesCount] = await Promise.all([
      prisma.order.count({
        where: { OR: [{ buyerId: targetUserId }, { farmerId: targetUserId }] },
      }),
      prisma.storageBooking.count({ where: { farmerId: targetUserId } }),
      prisma.payment.count({ where: { userId: targetUserId } }),
      prisma.dispute.count({ where: { openedById: targetUserId } }),
    ]);
    const totalSpentRow = await prisma.payment.aggregate({
      where: { userId: targetUserId, status: "SUCCESS" },
      _sum: { amount: true },
    });
    const earnedRow = await prisma.order.aggregate({
      where: { farmerId: targetUserId, status: "COMPLETED" },
      _sum: { totalAmount: true },
    });
    const recentActivity: UserAdminDetailDto["recentActivity"] = [];
    const orders = await prisma.order.findMany({
      where: { OR: [{ buyerId: targetUserId }, { farmerId: targetUserId }] },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, status: true, createdAt: true, orderNumber: true },
    });
    for (const o of orders) {
      recentActivity!.push({
        type: "ORDER",
        message: `Order #${o.orderNumber} — status ${o.status}`,
        createdAt: o.createdAt.toISOString(),
      });
    }
    const payments = await prisma.payment.findMany({
      where: { userId: targetUserId },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { id: true, status: true, createdAt: true, paymentNumber: true, amount: true },
    });
    for (const p of payments) {
      recentActivity!.push({
        type: "PAYMENT",
        message: `Payment #${p.paymentNumber} — ${p.amount} INR (${p.status})`,
        createdAt: p.createdAt.toISOString(),
      });
    }
    recentActivity!.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    return {
      ...base,
      statistics: {
        ordersCount,
        bookingsCount,
        paymentsCount,
        disputesCount,
        totalSpent: totalSpentRow._sum.amount?.toString() ?? "0",
        totalEarned: earnedRow._sum.totalAmount?.toString() ?? "0",
      },
      recentActivity: recentActivity!.slice(0, 8),
    };
  }
}

export const adminUsersService = new AdminUsersService();
