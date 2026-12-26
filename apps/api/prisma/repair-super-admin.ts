import { UserRole } from "@prisma/client";
import { hashPassword, verifyPassword } from "../src/common/utils/password";
import { prisma } from "../src/lib/prisma";
import { ensureAdminRoleAssignment } from "./admin-role-assignment";

async function main(): Promise<void> {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!email || !password || password.length < 8 || password.length > 128) {
    throw new Error(
      "Set SUPER_ADMIN_EMAIL and an 8-128 character SUPER_ADMIN_PASSWORD before running this script.",
    );
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      role: true,
      status: true,
      verificationStatus: true,
      passwordHash: true,
    },
  });
  if (!user) throw new Error("No account exists for SUPER_ADMIN_EMAIL.");

  const passwordMatches = await verifyPassword(password, user.passwordHash);
  const passwordHash = passwordMatches ? user.passwordHash : await hashPassword(password);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        role: UserRole.SUPER_ADMIN,
        status: "ACTIVE",
        verificationStatus: "VERIFIED",
        passwordHash,
      },
    });
    await ensureAdminRoleAssignment(tx, user.id, UserRole.SUPER_ADMIN);
  });

  const confirmed = await prisma.user.findUnique({
    where: { id: user.id },
    select: { role: true, status: true, verificationStatus: true, passwordHash: true },
  });
  if (
    confirmed?.role !== "SUPER_ADMIN" ||
    confirmed.status !== "ACTIVE" ||
    confirmed.verificationStatus !== "VERIFIED" ||
    !(await verifyPassword(password, confirmed.passwordHash))
  ) {
    throw new Error("Super Admin account verification failed.");
  }
  const assignment = await prisma.userRoleAssignment.findUnique({
    where: {
      userId_role_scopeKey: {
        userId: user.id,
        role: UserRole.SUPER_ADMIN,
        scopeKey: "GLOBAL",
      },
    },
  });
  if (!assignment?.isActive || !assignment.isPrimary) {
    throw new Error("Super Admin role assignment verification failed.");
  }
  console.info("Super Admin account role, status, verification, and password were confirmed.");
}

main()
  .catch((error: unknown) => {
    console.error(
      "Failed to repair Super Admin account:",
      error instanceof Error ? error.message : "Unknown error",
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
