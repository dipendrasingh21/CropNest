import path from "node:path";
import { createHmac } from "node:crypto";
import { type Server } from "node:http";
import { request as httpRequest } from "node:http";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import type { AdminPermission } from "@prisma/client";
import { app } from "../src/app";
import { signAccessToken } from "../src/common/utils/jwt";
import { prisma } from "../src/lib/prisma";
import { mfaService } from "../src/modules/auth/mfa.service";

type Method = "GET" | "POST" | "PATCH";
interface ResponseBody {
  success: boolean;
  data?: any;
  error?: { code: string; message: string };
}

function request(
  pathname: string,
  method: Method,
  token?: string,
  body?: unknown,
): Promise<{ statusCode: number; body: ResponseBody }> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const request = httpRequest(
      {
        host: "127.0.0.1",
        port,
        path: pathname,
        method,
        headers: {
          ...(token
            ? {
                authorization: `Bearer ${token}`,
                ...([adminToken, superAdminToken].includes(token)
                  ? {
                      "x-mfa-code": currentTotp(adminMfaSecret),
                      "x-audit-reason": "Integration test approved admin mutation",
                    }
                  : {}),
              }
            : {}),
          ...(payload
            ? {
                "content-type": "application/json",
                "content-length": String(Buffer.byteLength(payload)),
              }
            : {}),
        },
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () =>
          resolve({
            statusCode: response.statusCode ?? 0,
            body: JSON.parse(Buffer.concat(chunks).toString("utf8")),
          }),
        );
      },
    );
    request.on("error", reject);
    if (payload) request.write(payload);
    request.end();
  });
}

let server: Server;
let port: number;
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
let adminMfaSecret: string;
const ids = {
  admin: `admin-contract-${suffix}`,
  buyer: `buyer-contract-${suffix}`,
  farmer: `farmer-contract-${suffix}`,
  fpo: `fpo-contract-${suffix}`,
  storage: `storage-contract-${suffix}`,
  transporterUser: `transporter-contract-${suffix}`,
  transporter: `transporter-record-${suffix}`,
  crop: `admin-crop-${suffix}`,
  lot: `admin-lot-${suffix}`,
  order: `admin-order-${suffix}`,
  payment: `admin-payment-${suffix}`,
  transport: `admin-transport-${suffix}`,
};
let adminToken: string;
let superAdminToken: string;
const nonAdminTokens: string[] = [];

function currentTotp(secret: string): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let accumulator = 0;
  const bytes: number[] = [];
  for (const character of secret) {
    accumulator = (accumulator << 5) | alphabet.indexOf(character);
    bits += 5;
    if (bits >= 8) {
      bytes.push((accumulator >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = digest.readUInt8(digest.length - 1) & 15;
  const code = (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return code.toString().padStart(6, "0");
}

describe("ADMIN ORDER PAYMENT TRANSPORT CONTRACTS", () => {
  beforeAll(async () => {
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Test server did not start");
    port = address.port;

    await prisma.user.createMany({
      data: [
        { id: ids.admin, name: "Contract Admin", role: "ADMIN" },
        { id: ids.buyer, name: "Contract Buyer", role: "BUYER" },
        { id: ids.farmer, name: "Contract Farmer", role: "FARMER" },
        { id: ids.fpo, name: "Contract FPO", role: "FPO" },
        { id: ids.storage, name: "Contract Storage", role: "STORAGE_OWNER" },
        { id: ids.transporterUser, name: "Contract Transporter", role: "TRANSPORTER" },
      ],
    });
    await prisma.userRoleAssignment.createMany({
      data: [
        { userId: ids.admin, role: "ADMIN", isPrimary: true },
        { userId: ids.admin, role: "SUPER_ADMIN" },
        { userId: ids.buyer, role: "BUYER", isPrimary: true },
        { userId: ids.farmer, role: "FARMER", isPrimary: true },
        { userId: ids.fpo, role: "FPO", isPrimary: true },
        { userId: ids.storage, role: "STORAGE_OWNER", isPrimary: true },
        { userId: ids.transporterUser, role: "TRANSPORTER", isPrimary: true },
      ],
    });
    const adminPermissions: AdminPermission[] = [
        "FULL_CONTROL",
        "USER_MANAGEMENT",
        "DATA_REQUEST_MANAGEMENT",
        "COMMISSION_CONFIG",
        "ROLE_ASSIGNMENT",
        "DISPUTE_MANAGEMENT",
        "ORDER_HANDOFF",
        "TRANSPORT_MANAGEMENT",
        "ESCROW_MANAGEMENT",
        "PAYOUT_APPROVAL",
        "MARKET_PRICE_SYNC",
        "VERIFICATION_REVIEW",
        "IOT_MONITORING",
        "TICKET_MANAGEMENT",
        "AUDIT_LOG_VIEW",
        "CONFIGURATION",
      ];
    await prisma.adminPermissionAssignment.createMany({
      data: adminPermissions.map((permission) => ({
        userId: ids.admin,
        permission,
        grantedBy: ids.admin,
      })),
    });
    const setup = await mfaService.beginSetup(ids.admin);
    adminMfaSecret = setup.secret;
    await mfaService.confirmSetup(ids.admin, currentTotp(adminMfaSecret));
    await prisma.transporter.create({
      data: { id: ids.transporter, userId: ids.transporterUser, companyName: "Contract Logistics" },
    });
    await prisma.crop.create({
      data: { id: ids.crop, name: "Admin Audit Crop", slug: `admin-audit-${suffix}` },
    });
    await prisma.produceLot.create({
      data: {
        id: ids.lot,
        lotNumber: `ADMIN-${suffix}`,
        farmerId: ids.farmer,
        cropId: ids.crop,
        originalQuantityKg: 50,
        currentQuantityKg: 50,
      },
    });
    await prisma.order.create({
      data: {
        id: ids.order,
        orderNumber: `ADMIN-ORDER-${suffix}`,
        buyerId: ids.buyer,
        farmerId: ids.farmer,
        status: "PENDING",
        subtotal: "250.00",
        totalAmount: "250.00",
        items: { create: { lotId: ids.lot, quantityKg: 10, pricePerKg: 25, totalAmount: 250 } },
      },
    });
    await prisma.payment.create({
      data: {
        id: ids.payment,
        paymentNumber: `ADMIN-PAY-${suffix}`,
        orderId: ids.order,
        userId: ids.buyer,
        type: "MARKETPLACE_ORDER",
        amount: 250,
        currency: "INR",
        status: "PENDING",
        provider: "test-provider",
        providerPaymentId: "secret-provider-reference",
        metadata: { secret: "must-not-leak" },
      },
    });
    await prisma.transportBooking.create({
      data: {
        id: ids.transport,
        orderId: ids.order,
        pickupAddress: "Pickup",
        deliveryAddress: "Dropoff",
        quantityKg: 10,
        price: 15,
        status: "PENDING",
      },
    });

    adminToken = signAccessToken({ sub: ids.admin, role: "ADMIN" });
    superAdminToken = signAccessToken({ sub: ids.admin, role: "SUPER_ADMIN" });
    for (const [id, role] of [
      [ids.buyer, "BUYER"],
      [ids.farmer, "FARMER"],
      [ids.fpo, "FPO"],
      [ids.storage, "STORAGE_OWNER"],
      [ids.transporterUser, "TRANSPORTER"],
    ] as const) {
      nonAdminTokens.push(signAccessToken({ sub: id, role }));
    }
  });

  afterAll(async () => {
    await prisma.transportBooking.deleteMany({ where: { id: ids.transport } });
    await prisma.dispute.deleteMany({ where: { orderId: ids.order } });
    await prisma.payment.deleteMany({ where: { id: ids.payment } });
    await prisma.orderItem.deleteMany({ where: { orderId: ids.order } });
    await prisma.order.deleteMany({ where: { id: ids.order } });
    await prisma.produceLot.deleteMany({ where: { id: ids.lot } });
    await prisma.crop.deleteMany({ where: { id: ids.crop } });
    await prisma.transporter.deleteMany({ where: { id: ids.transporter } });
    await prisma.user.deleteMany({
      where: {
        id: {
          in: Object.values(ids).filter(
            (id) =>
              id !== ids.transporter &&
              id !== ids.crop &&
              id !== ids.lot &&
              id !== ids.order &&
              id !== ids.payment &&
              id !== ids.transport,
          ),
        },
      },
    });
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  });

  it("requires authentication and ADMIN role for every admin contract", async () => {
    expect((await request("/api/v1/admin/orders", "GET")).statusCode).toBe(401);
    expect((await request("/api/v1/admin/payments", "GET", nonAdminTokens[0])).statusCode).toBe(
      403,
    );
    expect((await request("/api/v1/admin/transports", "GET", nonAdminTokens[1])).statusCode).toBe(
      403,
    );
    for (const token of nonAdminTokens.slice(2)) {
      expect((await request("/api/v1/admin/orders", "GET", token)).statusCode).toBe(403);
      expect((await request("/api/v1/admin/payments", "GET", token)).statusCode).toBe(403);
      expect((await request("/api/v1/admin/transports", "GET", token)).statusCode).toBe(403);
    }
  });

  it("lists and filters admin orders with pagination, detail, and valid status transition", async () => {
    const list = await request(
      `/api/v1/admin/orders?page=1&pageSize=1&status=PENDING&buyerId=${ids.buyer}`,
      "GET",
      adminToken,
    );
    expect(list.statusCode).toBe(200);
    expect(list.body.data.items).toHaveLength(1);
    expect(list.body.data.total).toBeGreaterThanOrEqual(1);
    const detail = await request(`/api/v1/admin/orders/${ids.order}`, "GET", adminToken);
    expect(detail.statusCode).toBe(200);
    expect(detail.body.data.buyer.id).toBe(ids.buyer);
    expect(detail.body.data.items[0].totalAmount).toBe("250");
    const updated = await request(`/api/v1/admin/orders/${ids.order}/status`, "PATCH", adminToken, {
      status: "CONFIRMED",
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.body.data.status).toBe("CONFIRMED");
    expect(updated.body.data.totalAmount).toBe("250");
    const invalid = await request(`/api/v1/admin/orders/${ids.order}/status`, "PATCH", adminToken, {
      status: "COMPLETED",
    });
    expect(invalid.statusCode).toBe(409);
    expect((await request("/api/v1/admin/orders/not-valid", "GET", adminToken)).statusCode).toBe(
      404,
    );
  });

  it("lists safe payment details and protects amount and manual refund overrides", async () => {
    const list = await request(
      `/api/v1/admin/payments?page=1&pageSize=10&status=PENDING&orderId=${ids.order}`,
      "GET",
      adminToken,
    );
    expect(list.statusCode).toBe(200);
    expect(list.body.data.items[0].amount).toBe("250");
    const detail = await request(`/api/v1/admin/payments/${ids.payment}`, "GET", adminToken);
    expect(detail.statusCode).toBe(200);
    expect(detail.body.data.amount).toBe("250");
    expect(detail.body.data.providerPaymentId).toBeUndefined();
    expect(detail.body.data.metadata).toBeUndefined();
    const rejectedOverride = await request(
      `/api/v1/admin/payments/${ids.payment}/status`,
      "PATCH",
      adminToken,
      { status: "PROCESSING", amount: 1 },
    );
    expect(rejectedOverride.statusCode).toBe(422);
    const updated = await request(
      `/api/v1/admin/payments/${ids.payment}/status`,
      "PATCH",
      adminToken,
      { status: "PROCESSING" },
    );
    expect(updated.statusCode).toBe(200);
    expect(updated.body.data.amount).toBe("250");
    const invalid = await request(
      `/api/v1/admin/payments/${ids.payment}/status`,
      "PATCH",
      adminToken,
      { status: "REFUNDED" },
    );
    expect(invalid.statusCode).toBe(422);
  });

  it("lists transport details and preserves lifecycle prerequisites", async () => {
    const list = await request(
      `/api/v1/admin/transports?page=1&pageSize=10&status=PENDING&orderId=${ids.order}`,
      "GET",
      adminToken,
    );
    expect(list.statusCode).toBe(200);
    expect(list.body.data.items).toHaveLength(1);
    const detail = await request(`/api/v1/admin/transports/${ids.transport}`, "GET", adminToken);
    expect(detail.statusCode).toBe(200);
    expect(detail.body.data.order.buyer.id).toBe(ids.buyer);
    const cancelled = await request(
      `/api/v1/admin/transports/${ids.transport}/status`,
      "PATCH",
      adminToken,
      { status: "CANCELLED" },
    );
    expect(cancelled.statusCode).toBe(200);
    expect(cancelled.body.data.status).toBe("CANCELLED");
    expect(
      (
        await request(`/api/v1/admin/transports/${ids.transport}/status`, "PATCH", adminToken, {
          status: "DELIVERED",
        })
      ).statusCode,
    ).toBe(409);
  });

  it("serves persistent admin settings and rejects non-admin access", async () => {
    const market = await request("/api/v1/admin/settings/market-price", "GET", adminToken);
    const storage = await request("/api/v1/admin/settings/storage-hub", "GET", adminToken);
    const notifications = await request(
      "/api/v1/admin/settings/notification-preferences",
      "GET",
      adminToken,
    );

    expect(market.statusCode).toBe(200);
    expect(market.body.data).toMatchObject({
      source: expect.stringMatching(/^(LOCAL_DATASTORE|AGMARKNET|ENAM)$/),
      enabled: expect.any(Boolean),
      refreshIntervalMin: expect.any(Number),
    });
    expect(storage.statusCode).toBe(200);
    expect(notifications.statusCode).toBe(200);
    expect(Array.isArray(notifications.body.data)).toBe(true);

    const originalConfig = storage.body.data;
    const changedConfig = {
      ...originalConfig,
      requireVerifiedFacilities: !originalConfig.requireVerifiedFacilities,
    };
    const update = await request("/api/v1/admin/settings/update", "POST", adminToken, {
      key: "platform:storage-hub:config",
      value: changedConfig,
    });
    expect(update.statusCode).toBe(200);
    const persisted = await request("/api/v1/admin/settings/storage-hub", "GET", adminToken);
    expect(persisted.body.data.requireVerifiedFacilities).toBe(
      changedConfig.requireVerifiedFacilities,
    );

    await request("/api/v1/admin/settings/update", "POST", adminToken, {
      key: "platform:storage-hub:config",
      value: originalConfig,
    });

    for (const path of [
      "/api/v1/admin/settings/market-price",
      "/api/v1/admin/settings/storage-hub",
      "/api/v1/admin/settings/notification-preferences",
    ]) {
      expect((await request(path, "GET")).statusCode).toBe(401);
      expect((await request(path, "GET", nonAdminTokens[0])).statusCode).toBe(403);
    }
  });

  it("blocks users for 15 days, revokes sessions, and reviews pending appeals", async () => {
    const session = await prisma.refreshSession.create({
      data: {
        userId: ids.buyer,
        tokenHash: `blocked-session-${suffix}`,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    const blocked = await request(`/api/v1/admin/users/${ids.buyer}/ban`, "POST", superAdminToken, {
      reasonCode: "POLICY_VIOLATION",
    });
    expect(blocked.statusCode).toBe(200);
    expect(blocked.body.data.status).toBe("SUSPENDED");
    const suspensionEndDate = new Date(blocked.body.data.suspensionEndDate).getTime();
    expect(suspensionEndDate).toBeGreaterThan(Date.now() + 14 * 24 * 60 * 60 * 1000);
    expect(suspensionEndDate).toBeLessThanOrEqual(Date.now() + 15 * 24 * 60 * 60 * 1000 + 1000);
    const revokedSession = await prisma.refreshSession.findUnique({ where: { id: session.id } });
    expect(revokedSession?.revokedAt).not.toBeNull();

    const suspendedAppealAttempt = await request(
      "/api/v1/users/me/appeal",
      "POST",
      nonAdminTokens[0],
      { text: "I believe this suspension was applied in error." },
    );
    expect(suspendedAppealAttempt.statusCode).toBe(403);
    expect(suspendedAppealAttempt.body.error?.code).toBe("ROLE_ASSIGNMENT_INACTIVE");
    await prisma.user.update({
      where: { id: ids.buyer },
      data: { appealText: "I believe this suspension was applied in error." },
    });

    const evidence = await prisma.document.create({
      data: {
        userId: ids.buyer,
        type: "IDENTITY",
        name: "Corrective evidence",
        url: "https://example.test/corrective-evidence",
        verificationStatus: "VERIFIED",
      },
    });
    const appealApproval = await request(
      `/api/v1/admin/users/${ids.buyer}/appeal/review`,
      "POST",
      superAdminToken,
      {
        decision: "APPROVE",
        evidenceDocumentIds: [evidence.id],
        auditReason: "Approved only after verified corrective evidence",
      },
    );
    expect(appealApproval.statusCode).toBe(200);
    expect(appealApproval.body.data.status).toBe("MONITORED");
    expect(appealApproval.body.data.monitoringEndsAt).toBeDefined();
    const reactivatedBuyer = await prisma.user.findUnique({
      where: { id: ids.buyer },
      select: { suspensionEndDate: true, appealText: true },
    });
    expect(reactivatedBuyer?.suspensionEndDate).toBeNull();
    expect(reactivatedBuyer?.appealText).toBeNull();
    const banAudit = await prisma.auditLog.findFirst({
      where: { action: "USER_BANNED", entityId: ids.buyer },
      orderBy: { createdAt: "desc" },
    });
    expect(banAudit?.newData).toMatchObject({ reason: "POLICY_VIOLATION" });
  });

  it("resolves an order report and updates order status", async () => {
    const dispute = await prisma.dispute.create({
      data: {
        orderId: ids.order,
        openedById: ids.buyer,
        reason: "Order quality report",
        description: "The delivered product did not match the listing.",
      },
    });
    const resolved = await request(
      `/api/v1/admin/orders/${ids.order}/report/resolve`,
      "POST",
      adminToken,
      { decision: "ACCEPT", notes: "Evidence reviewed and report accepted." },
    );
    expect(resolved.statusCode).toBe(200);
    expect(resolved.body.data.report.id).toBe(dispute.id);
    expect(resolved.body.data.report.status).toBe("RESOLVED");
    expect(resolved.body.data.order.status).toBe("CANCELLED");
  });

  it("returns safe not-found and validation errors", async () => {
    const missing = await request("/api/v1/admin/payments/missing-payment", "GET", adminToken);
    expect(missing.statusCode).toBe(404);
    const malformed = await request(`/api/v1/admin/orders/${"x".repeat(65)}`, "GET", adminToken);
    expect(malformed.statusCode).toBe(422);
    const badQuery = await request("/api/v1/admin/transports?page=0", "GET", adminToken);
    expect(badQuery.statusCode).toBe(422);
  });
});
