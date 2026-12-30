import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "@scs/shared-types";
import { Prisma } from "@prisma/client";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { prisma } from "../../lib/prisma";
import { immutableAuditLogService } from "../audit-logs/immutable-audit-log.service";
import { refreshSessionRepository } from "../auth/refresh-session.repository";

type RoleBody = { role: UserRole; scopeKey: string; auditReason: string };
type ActorRequest = Request<{ userId: string }, unknown, RoleBody> & {
  user?: { userId: string; role: UserRole };
};

function actor(request: ActorRequest) {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  return request.user;
}

function auditMetadata(request: Request) {
  return {
    ipAddress: request.ip ?? request.socket.remoteAddress ?? "",
    userAgent: request.get("user-agent") ?? undefined,
  };
}

export async function grantUserRoleController(
  request: ActorRequest,
  response: Response,
  next: NextFunction,
) {
  try {
    const admin = actor(request);
    const { userId } = request.params;
    const { role, scopeKey, auditReason } = request.body;
    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!target) {
      throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
    }

    const assignment = await prisma.userRoleAssignment.upsert({
      where: { userId_role_scopeKey: { userId, role, scopeKey } },
      create: { userId, role, scopeKey, isActive: true, isPrimary: false },
      update: { isActive: true, expiresAt: null, assignedAt: new Date() },
    });
    const metadata = auditMetadata(request);
    await immutableAuditLogService.record({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "USER_ROLE_ASSIGNED",
      entity: "UserRoleAssignment",
      entityId: assignment.id,
      newValues: { userId, role, scopeKey },
      reason: auditReason,
      ...metadata,
    });
    await refreshSessionRepository.revokeAllUserSessions(userId);
    sendSuccess(response, assignment, "Role assigned", 201);
  } catch (error) {
    next(error);
  }
}

export async function revokeUserRoleController(
  request: ActorRequest,
  response: Response,
  next: NextFunction,
) {
  try {
    const admin = actor(request);
    const { userId } = request.params;
    const { role, scopeKey, auditReason } = request.body;
    const result = await prisma.$transaction(
      async (tx) => {
        const current = await tx.userRoleAssignment.findUnique({
          where: { userId_role_scopeKey: { userId, role, scopeKey } },
        });
        if (!current?.isActive) {
          throw new AppError("Active role assignment not found", {
            code: "ROLE_ASSIGNMENT_NOT_FOUND",
            statusCode: 404,
          });
        }

        const remaining = await tx.userRoleAssignment.findMany({
          where: { userId, isActive: true, NOT: { id: current.id } },
          orderBy: [{ isPrimary: "desc" }, { assignedAt: "asc" }],
        });
        if (remaining.length === 0) {
          throw new AppError("A user must retain at least one active role", {
            code: "LAST_ROLE_ASSIGNMENT",
            statusCode: 409,
          });
        }

        if (role === "SUPER_ADMIN") {
          const remainingSuperAdminAssignments = await tx.userRoleAssignment.findMany({
            where: {
              userId,
              role: "SUPER_ADMIN",
              isActive: true,
              NOT: { id: current.id },
              OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            select: { id: true },
          });
          if (remainingSuperAdminAssignments.length === 0) {
            const activeSuperAdmins = await tx.userRoleAssignment.findMany({
              where: {
                role: "SUPER_ADMIN",
                isActive: true,
                OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
              },
              select: { userId: true },
              distinct: ["userId"],
            });
            if (activeSuperAdmins.length <= 1) {
              throw new AppError("The last active Super Admin cannot be removed", {
                code: "LAST_SUPER_ADMIN",
                statusCode: 409,
              });
            }
          }
        }

        await tx.userRoleAssignment.update({
          where: { id: current.id },
          data: { isActive: false, isPrimary: false },
        });
        let promotedRole: UserRole | undefined;
        if (current.isPrimary) {
          const promoted = remaining[0];
          if (!promoted) {
            throw new AppError("A user must retain at least one active role", {
              code: "LAST_ROLE_ASSIGNMENT",
              statusCode: 409,
            });
          }
          await tx.userRoleAssignment.update({
            where: { id: promoted.id },
            data: { isPrimary: true },
          });
          await tx.user.update({ where: { id: userId }, data: { role: promoted.role } });
          promotedRole = promoted.role;
        }
        return { current, promotedRole };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    const metadata = auditMetadata(request);
    await immutableAuditLogService.record({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "USER_ROLE_REVOKED",
      entity: "UserRoleAssignment",
      entityId: result.current.id,
      oldValues: { userId, role, scopeKey, isActive: true },
      newValues: { isActive: false, promotedRole: result.promotedRole },
      reason: auditReason,
      ...metadata,
    });
    await refreshSessionRepository.revokeAllUserSessions(userId);
    sendSuccess(response, { revoked: true, promotedRole: result.promotedRole });
  } catch (error) {
    next(error);
  }
}
