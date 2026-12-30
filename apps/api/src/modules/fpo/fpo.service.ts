import { FPOPayoutStatus, FPOMembershipStatus, Prisma } from "@prisma/client";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

async function getManagedFpo(
  userId: string,
  tx: Prisma.TransactionClient | typeof prisma = prisma,
) {
  const membership = await tx.fPOMembership.findFirst({
    where: { userId, status: "APPROVED", fpo: { verificationStatus: "VERIFIED" } },
    include: { fpo: true },
  });
  if (!membership) {
    throw new AppError("An approved membership in a verified FPO is required", {
      code: "FPO_MEMBERSHIP_REQUIRED",
      statusCode: 403,
    });
  }
  return membership.fpo;
}

function mapPayout<T extends { amount: Prisma.Decimal }>(payout: T) {
  return { ...payout, amount: payout.amount.toString() };
}

export const fpoService = {
  async listOrganizations() {
    return prisma.fPO.findMany({
      where: { verificationStatus: "VERIFIED" },
      select: { id: true, name: true, village: true, district: true, state: true },
      orderBy: { name: "asc" },
    });
  },

  async requestMembership(userId: string, fpoId: string) {
    const [user, fpo] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
      prisma.fPO.findFirst({ where: { id: fpoId, verificationStatus: "VERIFIED" } }),
    ]);
    if (!user || user.role !== "FARMER") {
      throw new AppError("Only farmer accounts can request FPO membership", {
        code: "FPO_MEMBERSHIP_ROLE_INVALID",
        statusCode: 403,
      });
    }
    if (!fpo) throw notFound("Verified FPO");

    const existing = await prisma.fPOMembership.findUnique({ where: { userId } });
    if (existing && existing.status !== "REJECTED") {
      throw new AppError("A membership request or active membership already exists", {
        code: "FPO_MEMBERSHIP_EXISTS",
        statusCode: 409,
      });
    }
    if (existing) {
      return prisma.fPOMembership.update({
        where: { userId },
        data: { fpoId, status: "PENDING", reviewedAt: null, reviewedById: null },
        include: { fpo: { select: { id: true, name: true } } },
      });
    }
    return prisma.fPOMembership.create({
      data: { userId, fpoId, status: "PENDING" },
      include: { fpo: { select: { id: true, name: true } } },
    });
  },

  async listMembers(managerId: string) {
    const fpo = await getManagedFpo(managerId);
    return prisma.fPOMembership.findMany({
      where: { fpoId: fpo.id },
      include: {
        user: { select: { id: true, name: true, phone: true, email: true, status: true } },
        reviewedBy: { select: { id: true, name: true } },
      },
      orderBy: [{ status: "asc" }, { joinedAt: "desc" }],
    });
  },

  async reviewMembership(managerId: string, membershipId: string, status: "APPROVED" | "REJECTED") {
    return prisma.$transaction(async (tx) => {
      const fpo = await getManagedFpo(managerId, tx);
      const membership = await tx.fPOMembership.findFirst({
        where: { id: membershipId, fpoId: fpo.id },
      });
      if (!membership) throw notFound("Membership request");
      if (membership.status !== "PENDING") {
        throw new AppError("Only pending membership requests can be reviewed", {
          code: "FPO_MEMBERSHIP_ALREADY_REVIEWED",
          statusCode: 409,
        });
      }
      const result = await tx.fPOMembership.updateMany({
        where: { id: membership.id, fpoId: fpo.id, status: "PENDING" },
        data: { status, reviewedAt: new Date(), reviewedById: managerId },
      });
      if (result.count !== 1) {
        throw new AppError("Membership request was already reviewed", {
          code: "FPO_MEMBERSHIP_ALREADY_REVIEWED",
          statusCode: 409,
        });
      }
      return tx.fPOMembership.findUniqueOrThrow({
        where: { id: membership.id },
        include: { user: { select: { id: true, name: true, phone: true, email: true } } },
      });
    });
  },

  async listPayouts(managerId: string) {
    const fpo = await getManagedFpo(managerId);
    const payouts = await prisma.fPOPayout.findMany({
      where: { fpoId: fpo.id },
      include: {
        member: { select: { id: true, name: true } },
        requestedBy: { select: { id: true, name: true } },
        reviewedBy: { select: { id: true, name: true } },
        paidBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return payouts.map(mapPayout);
  },

  async requestPayout(
    managerId: string,
    input: { memberUserId: string; amount: number; reason: string },
  ) {
    const fpo = await getManagedFpo(managerId);
    const member = await prisma.fPOMembership.findFirst({
      where: { fpoId: fpo.id, userId: input.memberUserId, status: "APPROVED" },
      select: { userId: true },
    });
    if (!member) throw notFound("Approved FPO member");
    const payout = await prisma.fPOPayout.create({
      data: {
        fpoId: fpo.id,
        memberUserId: member.userId,
        requestedById: managerId,
        amount: new Prisma.Decimal(input.amount.toFixed(2)),
        reason: input.reason,
      },
      include: { member: { select: { id: true, name: true } } },
    });
    return mapPayout(payout);
  },

  async listAdminPayouts(status?: FPOPayoutStatus) {
    const payouts = await prisma.fPOPayout.findMany({
      where: status ? { status } : undefined,
      include: {
        fpo: { select: { id: true, name: true } },
        member: { select: { id: true, name: true, phone: true, email: true } },
        requestedBy: { select: { id: true, name: true } },
        reviewedBy: { select: { id: true, name: true } },
        paidBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    return payouts.map(mapPayout);
  },

  async reviewPayout(
    adminId: string,
    payoutId: string,
    status: "APPROVED" | "REJECTED",
    reviewNote: string,
  ) {
    return prisma.$transaction(async (tx) => {
      const payout = await tx.fPOPayout.findUnique({ where: { id: payoutId } });
      if (!payout) throw notFound("Payout request");
      if (payout.status !== "PENDING") {
        throw new AppError("Only pending payout requests can be reviewed", {
          code: "FPO_PAYOUT_ALREADY_REVIEWED",
          statusCode: 409,
        });
      }
      const result = await tx.fPOPayout.updateMany({
        where: { id: payoutId, status: "PENDING" },
        data: { status, reviewNote, reviewedAt: new Date(), reviewedById: adminId },
      });
      if (result.count !== 1) {
        throw new AppError("Payout request was already reviewed", {
          code: "FPO_PAYOUT_ALREADY_REVIEWED",
          statusCode: 409,
        });
      }
      return mapPayout(await tx.fPOPayout.findUniqueOrThrow({ where: { id: payoutId } }));
    });
  },

  async recordManualPayout(adminId: string, payoutId: string, paymentReference: string) {
    return prisma.$transaction(async (tx) => {
      const payout = await tx.fPOPayout.findUnique({ where: { id: payoutId } });
      if (!payout) throw notFound("Payout request");
      if (payout.status !== "APPROVED") {
        throw new AppError("Only approved payouts can be recorded as paid", {
          code: "FPO_PAYOUT_NOT_APPROVED",
          statusCode: 409,
        });
      }
      const result = await tx.fPOPayout.updateMany({
        where: { id: payoutId, status: "APPROVED" },
        data: { status: "PAID", paymentReference, paidAt: new Date(), paidById: adminId },
      });
      if (result.count !== 1) {
        throw new AppError("Payout status changed before payment was recorded", {
          code: "FPO_PAYOUT_NOT_APPROVED",
          statusCode: 409,
        });
      }
      return mapPayout(await tx.fPOPayout.findUniqueOrThrow({ where: { id: payoutId } }));
    });
  },

  async listAdminOrganizations() {
    return prisma.fPO.findMany({
      include: {
        memberships: {
          where: { user: { role: "FPO" } },
          select: { user: { select: { id: true, name: true, email: true, phone: true } } },
          take: 1,
        },
        _count: { select: { memberships: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async createOrganization(
    adminId: string,
    input: {
      name: string;
      managerUserId: string;
      registrationNumber?: string;
      phone?: string;
      email?: string;
      address?: string;
      village?: string;
      district?: string;
      state?: string;
      pincode?: string;
    },
  ) {
    const manager = await prisma.user.findUnique({
      where: { id: input.managerUserId },
      select: { id: true, role: true, status: true },
    });
    if (!manager || manager.role !== "FPO" || manager.status !== "ACTIVE") {
      throw new AppError("Select an active user with the FPO role as organization manager", {
        code: "FPO_MANAGER_INVALID",
        statusCode: 422,
      });
    }
    if (await prisma.fPOMembership.findUnique({ where: { userId: manager.id } })) {
      throw new AppError("This FPO manager is already linked to an organization", {
        code: "FPO_MANAGER_ALREADY_ASSIGNED",
        statusCode: 409,
      });
    }
    return prisma.$transaction(async (tx) => {
      const fpo = await tx.fPO.create({
        data: {
          name: input.name,
          registrationNumber: input.registrationNumber,
          phone: input.phone,
          email: input.email,
          address: input.address,
          village: input.village,
          district: input.district,
          state: input.state,
          pincode: input.pincode,
          verificationStatus: "PENDING",
        },
      });
      await tx.fPOMembership.create({
        data: {
          userId: manager.id,
          fpoId: fpo.id,
          designation: "Organization manager",
          status: "APPROVED",
          reviewedAt: new Date(),
          reviewedById: adminId,
        },
      });
      return fpo;
    });
  },

  async updateOrganizationVerification(
    fpoId: string,
    verificationStatus: "PENDING" | "VERIFIED" | "REJECTED",
  ) {
    const updated = await prisma.fPO.updateMany({
      where: { id: fpoId },
      data: { verificationStatus },
    });
    if (updated.count !== 1) throw notFound("FPO");
    return prisma.fPO.findUniqueOrThrow({ where: { id: fpoId } });
  },
};

export { FPOMembershipStatus, FPOPayoutStatus };
