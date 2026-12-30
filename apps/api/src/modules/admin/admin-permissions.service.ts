import type { AdminPermission, UserRole } from "@prisma/client";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { immutableAuditLogService } from "../audit-logs/immutable-audit-log.service";

export class AdminPermissionsService {
  async replacePermissions(
    actor: { userId: string; role: UserRole },
    targetUserId: string,
    permissions: AdminPermission[],
    auditReason: string,
    metadata: { ipAddress?: string; userAgent?: string } = {},
  ): Promise<{ userId: string; permissions: AdminPermission[] }> {
    if (actor.role !== "SUPER_ADMIN") {
      throw new AppError("Super Admin access required", { code: "FORBIDDEN", statusCode: 403 });
    }
    if (actor.userId === targetUserId) {
      throw new AppError("You cannot change your own permissions", {
        code: "SELF_PERMISSION_CHANGE_FORBIDDEN",
        statusCode: 403,
      });
    }

    const result = await prisma.$transaction(async (transaction) => {
      const target = await transaction.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, role: true },
      });
      if (!target) {
        throw new AppError("User not found", { code: "USER_NOT_FOUND", statusCode: 404 });
      }
      if (target.role !== "ADMIN") {
        throw new AppError("Permissions can only be assigned to ADMIN accounts", {
          code: "INVALID_ADMIN_TARGET",
          statusCode: 409,
        });
      }

      const before = await transaction.adminPermissionAssignment.findMany({
        where: { userId: targetUserId },
        select: { permission: true },
      });
      await transaction.adminPermissionAssignment.deleteMany({ where: { userId: targetUserId } });
      if (permissions.length > 0) {
        await transaction.adminPermissionAssignment.createMany({
          data: permissions.map((permission) => ({
            userId: targetUserId,
            permission,
            grantedBy: actor.userId,
          })),
        });
      }
      return {
        before: before.map(({ permission }) => permission),
        permissions: [...permissions].sort((first, second) => first.localeCompare(second)),
      };
    });

    await immutableAuditLogService.record({
      actorId: actor.userId,
      actorRole: actor.role,
      action: "ADMIN_PERMISSIONS_REPLACED",
      entity: "AdminPermissionAssignment",
      entityId: targetUserId,
      oldValues: { permissions: result.before },
      newValues: { permissions: result.permissions },
      reason: auditReason,
      ...metadata,
    });

    return { userId: targetUserId, permissions: result.permissions };
  }
}

export const adminPermissionsService = new AdminPermissionsService();
