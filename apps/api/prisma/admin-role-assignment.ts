import { Prisma, UserRole } from "@prisma/client";

export async function ensureAdminRoleAssignment(
  tx: Prisma.TransactionClient,
  userId: string,
  role: UserRole,
): Promise<void> {
  await tx.userRoleAssignment.updateMany({
    where: { userId, isPrimary: true },
    data: { isPrimary: false },
  });
  await tx.userRoleAssignment.upsert({
    where: {
      userId_role_scopeKey: { userId, role, scopeKey: "GLOBAL" },
    },
    create: {
      userId,
      role,
      scopeKey: "GLOBAL",
      isActive: true,
      isPrimary: true,
    },
    update: {
      isActive: true,
      isPrimary: true,
      expiresAt: null,
    },
  });
}
