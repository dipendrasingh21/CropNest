import { createHash } from "node:crypto";
import type { UserRole } from "@scs/shared-types";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

type AuditInput = {
  actorId: string;
  actorRole: UserRole;
  action: string;
  entity: string;
  entityId?: string;
  oldValues?: unknown;
  newValues?: unknown;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
};

function jsonValue(value: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull {
  if (value === undefined || value === null) {
    return Prisma.DbNull;
  }
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

export const immutableAuditLogService = {
  async record(input: AuditInput) {
    const timestamp = new Date();
    const hash = createHash("sha256")
      .update(
        JSON.stringify({
          actorId: input.actorId,
          actorRole: input.actorRole,
          action: input.action,
          entity: input.entity,
          entityId: input.entityId ?? null,
          oldValues: input.oldValues ?? null,
          newValues: input.newValues ?? null,
          reason: input.reason ?? null,
          ipAddress: input.ipAddress ?? null,
          timestamp: timestamp.toISOString(),
        }),
      )
      .digest("hex");

    return prisma.immutableAuditLog.create({
      data: {
        actorId: input.actorId,
        actorRole: input.actorRole,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId,
        oldValues: jsonValue(input.oldValues),
        newValues: jsonValue(input.newValues),
        reason: input.reason,
        ipAddress: input.ipAddress ?? "",
        userAgent: input.userAgent,
        timestamp,
        hash,
      },
    });
  },
};
