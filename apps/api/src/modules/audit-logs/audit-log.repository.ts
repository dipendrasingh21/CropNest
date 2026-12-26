import { prisma } from "../../lib/prisma";
import { Prisma } from "@prisma/client";
import type { AuditLogDto, AuditLogListParams } from "@scs/shared-types";
import type { AuditLog } from "@prisma/client";

const SENSITIVE_KEY_PATTERN =
  /^(password|.*[_\s]?hash|.*[_\s-]?token|.*[_\s-]?secret|jti|refresh|access[_-]?token)$/i;

type UnknownObject = Record<string, unknown>;

function sanitize(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(sanitize);
  }
  if (typeof value === "object") {
    const obj = value as UnknownObject;
    const next: UnknownObject = {};
    for (const key of Object.keys(obj)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        next[key] = "[REDACTED]";
      } else {
        next[key] = sanitize(obj[key]);
      }
    }
    return next;
  }
  return value;
}

export const auditLogSanitizer = { sanitize };

function toNullableJsonInput(value: unknown): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput {
  if (value === undefined || value === null) return Prisma.DbNull;
  return sanitize(value) as Prisma.InputJsonValue;
}

function toDto(row: AuditLog): AuditLogDto {
  return {
    id: row.id,
    userId: row.userId ?? undefined,
    action: row.action,
    entity: row.entity,
    entityId: row.entityId ?? undefined,
    oldData: row.oldData as AuditLogDto["oldData"],
    newData: row.newData as AuditLogDto["newData"],
    ipAddress: row.ipAddress ?? undefined,
    userAgent: row.userAgent ?? undefined,
    createdAt: row.createdAt.toISOString(),
  };
}

export const auditLogRepository = {
  async create(input: {
    userId?: string;
    action: string;
    entity: string;
    entityId?: string;
    oldData?: unknown;
    newData?: unknown;
    ipAddress?: string;
    userAgent?: string;
    reason?: string;
  }): Promise<AuditLogDto> {
    const metadata =
      input.reason !== undefined
        ? { reason: input.reason }
        : undefined;
    const row = await prisma.auditLog.create({
      data: {
        userId: input.userId,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId,
        oldData: toNullableJsonInput(input.oldData),
        newData:
          metadata === undefined
            ? toNullableJsonInput(input.newData)
            : toNullableJsonInput({ ...((input.newData ?? {}) as UnknownObject), ...metadata }),
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
      },
    });
    return toDto(row);
  },

  async list(params: AuditLogListParams & { pageSize?: number } = {}): Promise<{
    items: AuditLogDto[];
    total: number;
    page: number;
    pageSize: number;
    hasMore: boolean;
  }> {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));
    const search = params.search?.trim();

    const where: Record<string, unknown> = {
      ...(params.action ? { action: params.action } : {}),
      ...(params.actorId ? { userId: params.actorId } : {}),
      ...(params.from || params.to
        ? {
            createdAt: {
              ...(params.from ? { gte: new Date(params.from) } : {}),
              ...(params.to ? { lte: new Date(params.to) } : {}),
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { action: { contains: search, mode: "insensitive" } },
              { entity: { contains: search, mode: "insensitive" } },
              { entityId: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      items: items.map(toDto),
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    };
  },
};
