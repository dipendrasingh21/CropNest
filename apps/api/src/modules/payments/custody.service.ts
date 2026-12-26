import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { AppError } from "../../common/errors/app-error";
import { prisma } from "../../lib/prisma";
import { env } from "../../config/env";
import { immutableAuditLogService } from "../audit-logs/immutable-audit-log.service";

const DEFAULT_VARIANCE = {
  maxWeightVariancePercentage: 2,
  maxMoisturePercentage: 3,
};

export function payoutSchedule(now: Date) {
  return {
    t1: new Date(now.getTime() + 24 * 60 * 60 * 1000),
    t2: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
  };
}

function otpHash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

async function varianceConfig() {
  const setting = await prisma.platformSetting.findUnique({
    where: { key: "platform:escrow:variance" },
    select: { value: true },
  });
  const value =
    setting?.value && typeof setting.value === "object" && !Array.isArray(setting.value)
      ? (setting.value as Record<string, unknown>)
      : {};
  return {
    maxWeightVariancePercentage:
      typeof value.maxWeightVariancePercentage === "number"
        ? value.maxWeightVariancePercentage
        : DEFAULT_VARIANCE.maxWeightVariancePercentage,
    maxMoisturePercentage:
      typeof value.maxMoisturePercentage === "number"
        ? value.maxMoisturePercentage
        : DEFAULT_VARIANCE.maxMoisturePercentage,
  };
}

export const custodyService = {
  async issueDispatchPass(
    transporterUserId: string,
    transportId: string,
    input: {
      grossWeightKg: number;
      tareWeightKg: number;
      moisturePercentage?: number;
      latitude: number;
      longitude: number;
      imageUrl?: string;
      weighSlipUrl?: string;
      partialAdvancePercentage?: number;
    },
    auditMetadata: { ipAddress?: string; userAgent?: string } = {},
  ) {
    if (input.grossWeightKg <= 0 || input.tareWeightKg < 0 || input.tareWeightKg >= input.grossWeightKg) {
      throw new AppError("Invalid gross or tare weight", { code: "INVALID_WEIGHTS", statusCode: 422 });
    }
    if (input.partialAdvancePercentage !== undefined &&
      (input.partialAdvancePercentage < 0 || input.partialAdvancePercentage > 100)) {
      throw new AppError("Invalid partial advance percentage", { code: "INVALID_ADVANCE", statusCode: 422 });
    }
    const transport = await prisma.transportBooking.findFirst({
      where: { id: transportId, transporter: { userId: transporterUserId } },
      include: {
        order: {
          include: {
            escrowAccount: true,
            items: { include: { lot: { include: { facility: { include: { owner: true } } } } } },
          },
        },
      },
    });
    if (!transport?.order) {
      throw new AppError("Transport not found", { code: "NOT_FOUND", statusCode: 404 });
    }
    if (!["PICKED_UP", "IN_TRANSIT"].includes(transport.status)) {
      throw new AppError("Dispatch pass requires a picked-up or in-transit booking", {
        code: "TRANSPORT_NOT_DISPATCHABLE",
        statusCode: 409,
      });
    }
    const existing = await prisma.dispatchPass.findUnique({ where: { orderId: transport.orderId! } });
    if (existing) {
      throw new AppError("Dispatch pass already issued", { code: "DISPATCH_PASS_EXISTS", statusCode: 409 });
    }
    const netWeight = input.grossWeightKg - input.tareWeightKg;
    const qrCode = randomUUID();
    const otp = randomBytes(3).toString("hex").slice(0, 6).padStart(6, "0").replace(/[a-f]/g, (char) =>
      String(char.charCodeAt(0) % 10),
    );

    const result = await prisma.$transaction(async (tx) => {
      const dispatch = await tx.dispatchPass.create({
        data: {
          orderId: transport.orderId!,
          qrCode,
          otp: otpHash(otp),
          grossWeightKg: new Prisma.Decimal(input.grossWeightKg),
          tareWeightKg: new Prisma.Decimal(input.tareWeightKg),
          netWeightKg: new Prisma.Decimal(netWeight),
          moisturePercentage:
            input.moisturePercentage === undefined
              ? null
              : new Prisma.Decimal(input.moisturePercentage),
          dispatchedAt: new Date(),
          dispatchedBy: transporterUserId,
          locationLat: new Prisma.Decimal(input.latitude),
          locationLng: new Prisma.Decimal(input.longitude),
          imageUrl: input.imageUrl,
          weighSlipUrl: input.weighSlipUrl,
        },
      });
      if (input.partialAdvancePercentage !== undefined && input.partialAdvancePercentage > 0) {
        await tx.payoutMilestone.upsert({
          where: { orderId_milestoneType: { orderId: transport.orderId!, milestoneType: "DISPATCH" } },
          create: {
            orderId: transport.orderId!,
            milestoneType: "DISPATCH",
            percentage: new Prisma.Decimal(input.partialAdvancePercentage),
            achievedAt: new Date(),
            qrCode,
            qrScannedAt: new Date(),
            otp: otpHash(otp),
            otpVerifiedAt: new Date(),
          },
          update: {
            percentage: new Prisma.Decimal(input.partialAdvancePercentage),
            achievedAt: new Date(),
            qrCode,
            qrScannedAt: new Date(),
            otp: otpHash(otp),
            otpVerifiedAt: new Date(),
          },
        });
      }
      return dispatch;
    });

    await immutableAuditLogService.record({
      actorId: transporterUserId,
      actorRole: "TRANSPORTER",
      action: "DISPATCH_PASS_ISSUED",
      entity: "DispatchPass",
      entityId: result.id,
      newValues: { transportId, qrCode, grossWeightKg: input.grossWeightKg, tareWeightKg: input.tareWeightKg },
      reason: "Signed dispatch and dual-weight evidence",
      ...auditMetadata,
    });
    return {
      id: result.id,
      qrCode,
      otp,
      netWeightKg: netWeight,
      note: "Return the OTP securely to the buyer; it is stored only as a SHA-256 hash.",
    };
  },

  async confirmEPOD(
    buyerUserId: string,
    transportId: string,
    input: {
      confirmationMethod: "QR" | "OTP";
      confirmationCode: string;
      grossWeightKg: number;
      tareWeightKg: number;
      moisturePercentage?: number;
      latitude: number;
      longitude: number;
      imageUrl?: string;
      weighSlipUrl?: string;
    },
    auditMetadata: { ipAddress?: string; userAgent?: string } = {},
  ) {
    if (input.grossWeightKg <= 0 || input.tareWeightKg < 0 || input.tareWeightKg >= input.grossWeightKg) {
      throw new AppError("Invalid destination weights", { code: "INVALID_WEIGHTS", statusCode: 422 });
    }
    const transport = await prisma.transportBooking.findFirst({
      where: { id: transportId, order: { buyerId: buyerUserId } },
      include: {
        order: {
          include: {
            escrowAccount: true,
            dispatchPass: true,
            items: {
              include: {
                lot: {
                  include: {
                    facility: { include: { owner: true } },
                  },
                },
              },
            },
          },
        },
        transporter: true,
      },
    });
    if (!transport) {
      throw new AppError("Transport not found", { code: "NOT_FOUND", statusCode: 404 });
    }
    const dispatch = await prisma.dispatchPass.findUnique({ where: { orderId: transport.orderId! } });
    if (!dispatch) {
      throw new AppError("Dispatch pass not found", { code: "DISPATCH_PASS_REQUIRED", statusCode: 409 });
    }
    const codeValid =
      input.confirmationMethod === "QR"
        ? input.confirmationCode === dispatch.qrCode
        : otpHash(input.confirmationCode) === dispatch.otp;
    if (!codeValid) {
      throw new AppError("Buyer confirmation code is invalid", { code: "EPOD_CONFIRMATION_INVALID", statusCode: 422 });
    }
    if (await prisma.electronicPOD.findUnique({ where: { orderId: transport.orderId! } })) {
      throw new AppError("ePOD already confirmed", { code: "EPOD_ALREADY_CONFIRMED", statusCode: 409 });
    }

    const destinationNet = input.grossWeightKg - input.tareWeightKg;
    const sourceNet = dispatch.netWeightKg.toNumber();
    const varianceKg = Math.abs(destinationNet - sourceNet);
    const variancePercentage = sourceNet > 0 ? (varianceKg / sourceNet) * 100 : 100;
    const config = await varianceConfig();
    const moistureVariance =
      input.moisturePercentage !== undefined && dispatch.moisturePercentage
        ? Math.abs(input.moisturePercentage - dispatch.moisturePercentage.toNumber())
        : 0;
    const frozen = variancePercentage > config.maxWeightVariancePercentage ||
      moistureVariance > config.maxMoisturePercentage;

    const epod = await prisma.$transaction(async (tx) => {
      const pod = await tx.electronicPOD.create({
        data: {
          orderId: transport.orderId!,
          transportId,
          buyerConfirmationMethod: input.confirmationMethod,
          buyerConfirmationCode: otpHash(input.confirmationCode),
          confirmedAt: new Date(),
          confirmedBy: buyerUserId,
          destinationGrossWeightKg: new Prisma.Decimal(input.grossWeightKg),
          destinationTareWeightKg: new Prisma.Decimal(input.tareWeightKg),
          destinationNetWeightKg: new Prisma.Decimal(destinationNet),
          destinationMoisturePercentage:
            input.moisturePercentage === undefined
              ? null
              : new Prisma.Decimal(input.moisturePercentage),
          weightVarianceKg: new Prisma.Decimal(varianceKg),
          locationLat: new Prisma.Decimal(input.latitude),
          locationLng: new Prisma.Decimal(input.longitude),
          imageUrl: input.imageUrl,
          weighSlipUrl: input.weighSlipUrl,
          status: frozen ? "DISPUTED" : "CONFIRMED",
        },
      });
      await tx.payoutMilestone.upsert({
        where: { orderId_milestoneType: { orderId: transport.orderId!, milestoneType: "EPOD" } },
        create: {
          orderId: transport.orderId!,
          milestoneType: "EPOD",
          percentage: new Prisma.Decimal(100),
          achievedAt: new Date(),
        },
        update: { percentage: new Prisma.Decimal(100), achievedAt: new Date() },
      });
      await tx.escrowAccount.update({
        where: { orderId: transport.orderId! },
        data: frozen
          ? {
              status: "FROZEN",
              frozenAt: new Date(),
              freezeReason: "Destination weight or moisture variance exceeded configured thresholds",
            }
          : { status: "HELD" },
      });

      if (!frozen && env.escrowLedgerMode === "internal") {
        if (transport.order) {
          await createPayoutSplits(tx, transport as {
            transporter?: { userId: string } | null;
            order: {
              id: string;
              farmerId: string | null;
              platformFee: Prisma.Decimal;
              transportCost: Prisma.Decimal;
              items?: Array<{
                lot?: {
                  storageCostAccrued?: Prisma.Decimal;
                  facility?: {
                    owner?: { userId: string } | null;
                  } | null;
                } | null;
              }>;
            };
          });
        }
      }
      return pod;
    });

    await immutableAuditLogService.record({
      actorId: buyerUserId,
      actorRole: "BUYER",
      action: "EPOD_CONFIRMED",
      entity: "ElectronicPOD",
      entityId: epod.id,
      newValues: {
        transportId,
        varianceKg,
        variancePercentage,
        frozen,
        destinationNetWeightKg: destinationNet,
      },
      reason: frozen
        ? "Variance freeze applied automatically"
        : "Buyer-confirmed ePOD with geolocation evidence",
      ...auditMetadata,
    });
    return { ...epod, varianceKg, variancePercentage, frozen };
  },

  async markDueSplitsReadyForPsp(now = new Date()) {
    if (env.escrowLedgerMode !== "internal") return 0;
    const result = await prisma.payoutSplit.updateMany({
      where: {
        status: "PENDING",
        scheduledFor: { lte: now },
        escrowAccount: { status: { notIn: ["FROZEN", "DISPUTED"] } },
      },
      data: { status: "READY_FOR_PSP" },
    });
    return result.count;
  },
};

async function createPayoutSplits(
  tx: Prisma.TransactionClient,
  transport: {
    transporter?: { userId: string } | null;
    order: {
      id: string;
      farmerId: string | null;
      platformFee: Prisma.Decimal;
      transportCost: Prisma.Decimal;
      items?: Array<{
        lot?: {
          storageCostAccrued?: Prisma.Decimal;
          facility?: {
            owner?: { userId: string } | null;
          } | null;
        } | null;
      }>;
    };
  },
) {
  if (env.escrowLedgerMode !== "internal") return;
  if (!transport.order) return;
  const order = transport.order;
  const existing = await tx.payoutSplit.findMany({ where: { escrowAccount: { orderId: order.id } } });
  if (existing.length) return;
  const escrow = await tx.escrowAccount.findUnique({ where: { orderId: order.id } });
  if (!escrow) return;
  const held = escrow.heldAmount.toNumber();
  const platformFee = Math.min(order.platformFee.toNumber(), held);
  const transportFee = Math.min(order.transportCost.toNumber(), held - platformFee);
  const storageOwners = new Map<string, number>();
  for (const item of order.items ?? []) {
    const owner = item.lot?.facility?.owner;
    if (owner?.userId) {
      storageOwners.set(
        owner.userId,
        (storageOwners.get(owner.userId) ?? 0) + Number(item.lot?.storageCostAccrued ?? 0),
      );
    }
  }
  const remainingAfterPlatformAndTransport = Math.max(0, held - platformFee - transportFee);
  const requestedStoragePool = [...storageOwners.values()].reduce((sum, value) => sum + value, 0);
  const storagePool = Math.min(requestedStoragePool, remainingAfterPlatformAndTransport);
  const farmerAmount = held - platformFee - transportFee - storagePool;
  const schedule = payoutSchedule(new Date());
  const splits: Prisma.PayoutSplitCreateManyInput[] = [];
  if (order.farmerId) {
    splits.push({
      escrowAccountId: escrow.id,
      recipientType: "FARMER",
      recipientId: order.farmerId,
      amount: new Prisma.Decimal(farmerAmount),
      status: "PENDING",
      scheduledFor: schedule.t2,
    });
  }
  if (transport.transporter?.userId) {
    splits.push({
      escrowAccountId: escrow.id,
      recipientType: "TRANSPORTER",
      recipientId: transport.transporter.userId,
      amount: new Prisma.Decimal(transportFee),
      status: "PENDING",
      scheduledFor: schedule.t2,
    });
  }
  let allocatedStorage = 0;
  const owners = [...storageOwners.entries()];
  owners.forEach(([ownerId, requestedAmount], index) => {
    const amount =
      index === owners.length - 1
        ? Math.max(0, storagePool - allocatedStorage)
        : requestedStoragePool > 0
          ? Math.round((storagePool * requestedAmount / requestedStoragePool) * 100) / 100
          : 0;
    allocatedStorage += amount;
    splits.push({
      escrowAccountId: escrow.id,
      recipientType: "STORAGE_OWNER",
      recipientId: ownerId,
      amount: new Prisma.Decimal(amount),
      status: "PENDING",
      scheduledFor: schedule.t1,
    });
  });
  splits.push({
    escrowAccountId: escrow.id,
    recipientType: "PLATFORM",
    recipientId: null,
    amount: new Prisma.Decimal(platformFee),
    status: "PENDING",
    scheduledFor: schedule.t1,
  });
  await tx.payoutSplit.createMany({ data: splits });
}
