import "dotenv/config";
import { z } from "zod";
import { hashPassword } from "../src/common/utils/password";
import { prisma } from "../src/lib/prisma";

const developmentAdminSchema = z.object({
  NODE_ENV: z.literal("development"),
  DEV_ADMIN_NAME: z.string().trim().min(1).max(255),
  DEV_ADMIN_EMAIL: z.string().trim().email().max(255),
  DEV_ADMIN_PASSWORD: z.string().min(8).max(128),
  DEV_ADMIN_RESET_PASSWORD: z.enum(["true", "false"]).default("false"),
});

async function provisionDevelopmentAdmin(): Promise<void> {
  const parsed = developmentAdminSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      "Set NODE_ENV=development and provide DEV_ADMIN_NAME, DEV_ADMIN_EMAIL, and a 12-128 character DEV_ADMIN_PASSWORD.",
    );
  }

  const { DEV_ADMIN_EMAIL, DEV_ADMIN_NAME, DEV_ADMIN_PASSWORD, DEV_ADMIN_RESET_PASSWORD } =
    parsed.data;
  const email = DEV_ADMIN_EMAIL.trim().toLowerCase();
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true, passwordHash: true },
  });

  if (existingUser && existingUser.role !== "ADMIN") {
    throw new Error("Refusing to promote an existing non-admin account.");
  }

  if (existingUser?.passwordHash && DEV_ADMIN_RESET_PASSWORD !== "true") {
    throw new Error("Account already has a password; explicit reset confirmation is required.");
  }

  const passwordHash = await hashPassword(DEV_ADMIN_PASSWORD);
  if (existingUser) {
    await prisma.user.update({ where: { id: existingUser.id }, data: { passwordHash } });
    console.info("Development admin password configured.");
    return;
  }

  await prisma.user.create({
    data: {
      name: DEV_ADMIN_NAME.trim(),
      email,
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
      verificationStatus: "VERIFIED",
    },
  });
  console.info("Development admin account created.");
}

provisionDevelopmentAdmin()
  .catch(() => {
    console.error(
      "Development admin provisioning failed; check local configuration and account state.",
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
