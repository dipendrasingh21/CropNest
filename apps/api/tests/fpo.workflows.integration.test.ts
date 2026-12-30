import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { fpoService } from "../src/modules/fpo/fpo.service";

describe("FPO membership and manual payout workflows", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const fpoId = `fpo-${suffix}`;
  const managerId = `fpo-manager-${suffix}`;
  const farmerId = `fpo-farmer-${suffix}`;
  const otherFarmerId = `fpo-other-farmer-${suffix}`;
  const newManagerId = `fpo-new-manager-${suffix}`;
  const adminId = `fpo-admin-${suffix}`;
  const otherFpoId = `fpo-other-${suffix}`;
  const createdOrgIds: string[] = [];

  beforeAll(async () => {
    await prisma.user.createMany({
      data: [
        { id: managerId, name: "FPO Manager", role: "FPO" },
        { id: farmerId, name: "FPO Farmer", role: "FARMER" },
        { id: otherFarmerId, name: "Other FPO Farmer", role: "FARMER" },
        { id: newManagerId, name: "New FPO Manager", role: "FPO" },
        { id: adminId, name: "FPO Admin", role: "ADMIN" },
      ],
    });
    await prisma.fPO.createMany({
      data: [
        { id: fpoId, name: "Workflow FPO", verificationStatus: "VERIFIED" },
        { id: otherFpoId, name: "Other FPO", verificationStatus: "VERIFIED" },
      ],
    });
    await prisma.fPOMembership.create({
      data: { userId: managerId, fpoId, status: "APPROVED" },
    });
  });

  afterAll(async () => {
    const fpoIds = [fpoId, otherFpoId, ...createdOrgIds];
    await prisma.fPOPayout.deleteMany({ where: { fpoId: { in: fpoIds } } });
    await prisma.fPOMembership.deleteMany({
      where: {
        OR: [
          { fpoId: { in: fpoIds } },
          { userId: farmerId },
          { userId: otherFarmerId },
          { userId: newManagerId },
        ],
      },
    });
    await prisma.fPO.deleteMany({ where: { id: { in: fpoIds } } });
    await prisma.user.deleteMany({
      where: { id: { in: [managerId, farmerId, otherFarmerId, newManagerId, adminId] } },
    });
  });

  it("approves a farmer membership and only permits payouts for approved members", async () => {
    const request = await fpoService.requestMembership(farmerId, fpoId);
    expect(request.status).toBe("PENDING");
    await expect(
      fpoService.requestPayout(managerId, {
        memberUserId: farmerId,
        amount: 125.5,
        reason: "Produce settlement",
      }),
    ).rejects.toMatchObject({ statusCode: 404 });

    const members = await fpoService.listMembers(managerId);
    const pending = members.find((member) => member.userId === farmerId);
    expect(pending?.status).toBe("PENDING");
    await fpoService.reviewMembership(managerId, request.id, "APPROVED");
    await expect(
      fpoService.reviewMembership(managerId, request.id, "REJECTED"),
    ).rejects.toMatchObject({ statusCode: 409 });

    const payout = await fpoService.requestPayout(managerId, {
      memberUserId: farmerId,
      amount: 125.5,
      reason: "Produce settlement",
    });
    expect(payout.status).toBe("PENDING");
    expect(payout.amount).toBe("125.5");
  });

  it("requires admin approval and explicitly records manual payment references", async () => {
    const payout = await fpoService.requestPayout(managerId, {
      memberUserId: farmerId,
      amount: 80,
      reason: "Additional produce settlement",
    });
    await expect(
      fpoService.recordManualPayout(adminId, payout.id, "bank-ref-123"),
    ).rejects.toMatchObject({ statusCode: 409 });

    const approved = await fpoService.reviewPayout(
      adminId,
      payout.id,
      "APPROVED",
      "Verified by finance",
    );
    expect(approved.status).toBe("APPROVED");
    const paid = await fpoService.recordManualPayout(adminId, payout.id, "bank-ref-123");
    expect(paid).toMatchObject({
      status: "PAID",
      paymentReference: "bank-ref-123",
    });
    expect(paid.paidAt).toBeInstanceOf(Date);
  });

  it("prevents managers from reviewing memberships belonging to another FPO", async () => {
    const request = await fpoService.requestMembership(otherFarmerId, otherFpoId);
    await expect(
      fpoService.reviewMembership(managerId, request.id, "APPROVED"),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("creates FPOs in pending verification and enables their manager after admin verification", async () => {
    const organization = await fpoService.createOrganization(adminId, {
      name: "New Workflow FPO",
      managerUserId: newManagerId,
    });
    createdOrgIds.push(organization.id);
    expect(organization.verificationStatus).toBe("PENDING");
    await expect(fpoService.listMembers(newManagerId)).rejects.toMatchObject({ statusCode: 403 });

    await fpoService.updateOrganizationVerification(organization.id, "VERIFIED");
    const members = await fpoService.listMembers(newManagerId);
    expect(members).toHaveLength(1);
    expect(members[0]?.userId).toBe(newManagerId);
  });
});
