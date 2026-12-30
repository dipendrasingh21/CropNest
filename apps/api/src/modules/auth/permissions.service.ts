import { AdminPermission as PrismaAdminPermission } from "@prisma/client";
import type { AdminPermission, UserRole } from "@prisma/client";
import type { AuthPermission } from "@scs/shared-types";
import { prisma } from "../../lib/prisma";

const ALL_ADMIN_PERMISSIONS: AuthPermission[] = Object.values(PrismaAdminPermission);

const ROLE_DEFAULT_PERMISSIONS: Partial<Record<UserRole, AdminPermission[]>> = {
  OPERATIONS_MANAGER: ["DISPUTE_MANAGEMENT", "ORDER_HANDOFF", "TICKET_MANAGEMENT"],
  LOGISTICS_LEAD: ["TRANSPORT_MANAGEMENT", "ORDER_HANDOFF", "IOT_MONITORING"],
  FINANCE_ANALYST: [
    "ESCROW_MANAGEMENT",
    "PAYOUT_APPROVAL",
    "MARKET_PRICE_SYNC",
    "COMMISSION_CONFIG",
  ],
  VERIFICATION_OFFICER: ["VERIFICATION_REVIEW", "USER_MANAGEMENT", "DATA_REQUEST_MANAGEMENT"],
  COLD_CHAIN_MONITOR: ["IOT_MONITORING", "TRANSPORT_MANAGEMENT"],
  SUPPORT_ADMIN: ["TICKET_MANAGEMENT"],
};

export async function getEffectiveAdminPermissions(
  userId: string,
  role: UserRole,
): Promise<AuthPermission[]> {
  if (role === "SUPER_ADMIN") return [...ALL_ADMIN_PERMISSIONS];

  const assignments = await prisma.adminPermissionAssignment.findMany({
    where: { userId },
    select: { permission: true },
  });
  const permissions = new Set<AuthPermission>([
    ...(ROLE_DEFAULT_PERMISSIONS[role] ?? []),
    ...assignments.map(({ permission }) => permission),
  ]);
  return [...permissions].sort((first, second) => first.localeCompare(second));
}
