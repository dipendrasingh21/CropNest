import { prisma } from "../../lib/prisma";
import type { PublicUserDto, UserRole } from "@scs/shared-types";

export interface RefreshSessionRecord {
  id: string;
  userId: string;
  role: UserRole | null;
  scopeKey: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  user: PublicUserDto;
}

export class RefreshSessionRotationConflict extends Error {}

export const refreshSessionRepository = {
  async findByTokenHash(tokenHash: string): Promise<RefreshSessionRecord | null> {
    return prisma.refreshSession.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        role: true,
        scopeKey: true,
        tokenHash: true,
        expiresAt: true,
        revokedAt: true,
        user: {
          select: {
            id: true,
            phone: true,
            email: true,
            username: true,
            loginId: true,
            name: true,
            role: true,
            status: true,
            verificationStatus: true,
            avatarUrl: true,
            createdAt: true,
            updatedAt: true,
            lastLoginAt: true,
          },
        },
      },
    }) as Promise<RefreshSessionRecord | null>;
  },

  async create(data: {
    userId: string;
    role: UserRole;
    scopeKey?: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    await prisma.refreshSession.create({ data });
  },

  async revokeByTokenHash(tokenHash: string, revokedAt: Date): Promise<boolean> {
    const result = await prisma.$transaction(async (transaction) =>
      transaction.refreshSession.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt },
      }),
    );

    return result.count === 1;
  },

  async rotate(
    sessionId: string,
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    now: Date,
    role: UserRole,
    scopeKey: string,
  ): Promise<void> {
    await prisma.$transaction(async (transaction) => {
      const replacement = await transaction.refreshSession.create({
        data: { userId, role, scopeKey, tokenHash, expiresAt },
      });
      const revoked = await transaction.refreshSession.updateMany({
        where: {
          id: sessionId,
          userId,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: {
          revokedAt: now,
          lastUsedAt: now,
          replacedBySessionId: replacement.id,
        },
      });

      if (revoked.count !== 1) {
        throw new RefreshSessionRotationConflict("Refresh session is no longer valid");
      }

      await transaction.activeRoleSession.upsert({
        where: { userId },
        create: { userId, activeRole: role, scopeKey, switchedAt: now },
        update: { activeRole: role, scopeKey, switchedAt: now },
      });
    });
  },

  async revokeAllUserSessions(
    userId: string,
    opts: { exceptSessionId?: string; revokedAt?: Date } = {},
  ): Promise<number> {
    const revokedAt = opts.revokedAt ?? new Date();
    const result = await prisma.refreshSession.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(opts.exceptSessionId ? { NOT: { id: opts.exceptSessionId } } : {}),
      },
      data: { revokedAt, lastUsedAt: revokedAt },
    });
    return result.count;
  },
};
