import { createHmac } from "node:crypto";
import { AppError } from "../errors/app-error";
import { env } from "../../config/env";
import { prisma } from "../../lib/prisma";

export function hashBlacklistedIdentity(entityType: string, value: string): string {
  if (!env.blacklistHashKey || env.blacklistHashKey.length < 32) {
    throw new AppError(
      "BLACKLIST_HASH_KEY must be configured before managing blacklisted identities",
      {
        code: "BLACKLIST_HASHING_NOT_CONFIGURED",
        statusCode: 503,
      },
    );
  }
  const normalized =
    entityType === "PHONE" ? value.replace(/[^\d+]/g, "") : value.trim().toUpperCase();
  return createHmac("sha256", env.blacklistHashKey)
    .update(`${entityType}:${normalized}`)
    .digest("hex");
}

export async function isIdentityBlacklisted(
  entityType: string,
  value: string,
  now = new Date(),
): Promise<boolean> {
  if (!env.blacklistHashKey) {
    return false;
  }
  return Boolean(
    await prisma.blacklist.findFirst({
      where: {
        entityType,
        entityValue: hashBlacklistedIdentity(entityType, value),
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: { id: true },
    }),
  );
}
