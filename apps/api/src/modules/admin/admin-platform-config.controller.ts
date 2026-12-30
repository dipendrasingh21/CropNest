import type { NextFunction, Request, Response } from "express";
import type { Prisma } from "@prisma/client";
import { AppError } from "../../common/errors";
import { sendSuccess } from "../../common/response";
import { prisma } from "../../lib/prisma";
import { immutableAuditLogService } from "../audit-logs/immutable-audit-log.service";

type ActorRequest = Request & {
  user?: { userId: string; role: import("@scs/shared-types").UserRole };
};
type FeeInput = {
  feeType: "CANCELLATION" | "CONVENIENCE" | "SERVICE";
  name: string;
  description?: string;
  rateType: "PERCENTAGE" | "FIXED" | "TIERED";
  rateValue: number;
  minAmount?: number;
  maxAmount?: number;
  conditions?: Record<string, unknown>;
};

function actor(request: ActorRequest) {
  if (!request.user) {
    throw new AppError("Unauthorized", { code: "UNAUTHORIZED", statusCode: 401 });
  }
  const reason =
    request.get("x-audit-reason") ??
    (typeof request.body?.auditReason === "string" ? request.body.auditReason : "");
  if (reason.trim().length < 10) {
    throw new AppError("A meaningful audit reason is required", {
      code: "AUDIT_REASON_REQUIRED",
      statusCode: 422,
    });
  }
  return { ...request.user, reason: reason.trim() };
}

function toJson(value: Record<string, unknown> | undefined): Prisma.InputJsonValue | undefined {
  return value ? (JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue) : undefined;
}

export async function listFeeSchedulesController(
  _request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await prisma.feeSchedule.findMany({
        where: {
          isActive: true,
          effectiveFrom: { lte: new Date() },
          OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: new Date() } }],
        },
        orderBy: [{ feeType: "asc" }, { effectiveFrom: "desc" }],
      }),
    );
  } catch (error) {
    next(error);
  }
}

export async function replaceFeeSchedulesController(
  request: ActorRequest & { body: { schedules: FeeInput[]; auditReason?: string } },
  response: Response,
  next: NextFunction,
) {
  try {
    const admin = actor(request);
    const now = new Date();
    const created = await prisma.$transaction(async (tx) => {
      const previous = await tx.feeSchedule.findMany({ where: { isActive: true } });
      await tx.feeSchedule.updateMany({
        where: { isActive: true },
        data: { isActive: false, effectiveUntil: now },
      });
      const schedules = await Promise.all(
        request.body.schedules.map((schedule: FeeInput) =>
          tx.feeSchedule.create({
            data: {
              feeType: schedule.feeType,
              name: schedule.name,
              description: schedule.description,
              rateType: schedule.rateType,
              rateValue: schedule.rateValue,
              minAmount: schedule.minAmount,
              maxAmount: schedule.maxAmount,
              conditions: toJson(schedule.conditions),
              effectiveFrom: now,
              isActive: true,
            },
          }),
        ),
      );
      return { previous, schedules };
    });
    await immutableAuditLogService.record({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "FEE_SCHEDULES_REPLACED",
      entity: "FeeSchedule",
      oldValues: created.previous,
      newValues: created.schedules,
      reason: admin.reason,
      ipAddress: request.ip ?? request.socket.remoteAddress ?? "",
      userAgent: request.get("user-agent") ?? undefined,
    });
    sendSuccess(response, created.schedules, "Fee schedules updated");
  } catch (error) {
    next(error);
  }
}

export async function listFpoDiscountTiersController(
  _request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    sendSuccess(
      response,
      await prisma.fPODiscountTier.findMany({
        where: { isActive: true },
        orderBy: { minVolumeKg: "asc" },
      }),
    );
  } catch (error) {
    next(error);
  }
}

export async function replaceFpoDiscountTiersController(
  request: ActorRequest & {
    body: {
      tiers: Array<{ minVolumeKg: number; maxVolumeKg: number; discountPercentage: number }>;
      auditReason?: string;
    };
  },
  response: Response,
  next: NextFunction,
) {
  try {
    const admin = actor(request);
    const tiers = [...request.body.tiers].sort((a, b) => a.minVolumeKg - b.minVolumeKg);
    for (let index = 0; index < tiers.length; index += 1) {
      const tier = tiers[index];
      if (tier.minVolumeKg >= tier.maxVolumeKg) {
        throw new AppError("Each tier must have a maximum above its minimum", {
          code: "FPO_TIER_INVALID",
          statusCode: 422,
        });
      }
      if (index > 0 && tiers[index - 1].maxVolumeKg > tier.minVolumeKg) {
        throw new AppError("FPO discount tiers must not overlap", {
          code: "FPO_TIER_OVERLAP",
          statusCode: 422,
        });
      }
    }

    const saved = await prisma.$transaction(async (tx) => {
      const previous = await tx.fPODiscountTier.findMany({ where: { isActive: true } });
      await tx.fPODiscountTier.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
      const created = await Promise.all(
        tiers.map((tier) => tx.fPODiscountTier.create({ data: tier })),
      );
      return { previous, created };
    });
    await immutableAuditLogService.record({
      actorId: admin.userId,
      actorRole: admin.role,
      action: "FPO_DISCOUNT_TIERS_REPLACED",
      entity: "FPODiscountTier",
      oldValues: saved.previous,
      newValues: saved.created,
      reason: admin.reason,
      ipAddress: request.ip ?? request.socket.remoteAddress ?? "",
      userAgent: request.get("user-agent") ?? undefined,
    });
    sendSuccess(response, saved.created, "FPO discount tiers updated");
  } catch (error) {
    next(error);
  }
}
