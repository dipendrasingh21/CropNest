import { UserRole } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { ensureAdminRoleAssignment } from "./admin-role-assignment";

async function main(): Promise<void> {
  const configuredEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const candidates = await prisma.user.findMany({
    where: configuredEmail ? { email: configuredEmail } : { name: "Ritik Singh" },
    select: { id: true, name: true, email: true, role: true },
  });
  if (candidates.length !== 1) {
    throw new Error(
      configuredEmail
        ? `Expected one user for SUPER_ADMIN_EMAIL, found ${candidates.length}`
        : `Expected exactly one user named Ritik Singh, found ${candidates.length}. Set SUPER_ADMIN_EMAIL to identify the account safely.`,
    );
  }
  const superAdmin = candidates[0]!;
  await prisma.$transaction(async (tx) => {
    await tx.user.deleteMany({
      where: { role: "ADMIN", id: { not: superAdmin.id } },
    });
    await tx.user.update({
      where: { id: superAdmin.id },
      data: { role: UserRole.SUPER_ADMIN, status: "ACTIVE", verificationStatus: "VERIFIED" },
    });
    await ensureAdminRoleAssignment(tx, superAdmin.id, UserRole.SUPER_ADMIN);
  });
  console.info(
    `Promoted ${superAdmin.name} (${superAdmin.email ?? superAdmin.id}) to SUPER_ADMIN and removed other ADMIN accounts.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error("Failed to set up Super Admin", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
