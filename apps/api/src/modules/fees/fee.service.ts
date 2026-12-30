import { Prisma } from "@prisma/client";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";

type FeeScheduleValues = {
  rateType: string;
  rateValue: Prisma.Decimal | number | string;
  minAmount?: Prisma.Decimal | number | string | null;
  maxAmount?: Prisma.Decimal | number | string | null;
  conditions?: Prisma.JsonValue | Record<string, unknown> | null;
};

type DiscountTierValues = {
  minVolumeKg: Prisma.Decimal | number | string;
  maxVolumeKg: Prisma.Decimal | number | string;
  discountPercentage: Prisma.Decimal | number | string;
};

function decimal(value: Prisma.Decimal | number | string): Prisma.Decimal {
  return value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value);
}

export function calculateScheduledFee(
  schedule: FeeScheduleValues | null,
  baseAmount: Prisma.Decimal | number | string,
): Prisma.Decimal {
  const base = decimal(baseAmount);
  if (base.isNegative()) {
    throw new AppError("Fee base amount cannot be negative", {
      code: "FEE_AMOUNT_INVALID",
      statusCode: 422,
    });
  }
  if (!schedule) return new Prisma.Decimal(0);

  let fee: Prisma.Decimal;
  if (schedule.rateType === "FIXED") {
    fee = decimal(schedule.rateValue);
  } else if (schedule.rateType === "PERCENTAGE") {
    fee = base.mul(schedule.rateValue).div(100);
  } else if (schedule.rateType === "TIERED") {
    const conditions = schedule.conditions;
    const tiers =
      conditions &&
      typeof conditions === "object" &&
      !Array.isArray(conditions) &&
      "tiers" in conditions &&
      Array.isArray(conditions.tiers)
        ? conditions.tiers
        : [];
    const tier = tiers.find((candidate) => {
      if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return false;
      const item = candidate as Record<string, unknown>;
      const minimum = typeof item.minAmount === "number" ? item.minAmount : 0;
      const maximum =
        typeof item.maxAmount === "number" ? item.maxAmount : Number.POSITIVE_INFINITY;
      return base.gte(minimum) && base.lte(maximum);
    }) as Record<string, unknown> | undefined;
    if (!tier || typeof tier.rateValue !== "number" || !Number.isFinite(tier.rateValue)) {
      throw new AppError("The active tiered fee schedule is invalid for this amount", {
        code: "FEE_SCHEDULE_INVALID",
        statusCode: 503,
      });
    }
    fee = base.mul(tier.rateValue).div(100);
  } else {
    throw new AppError("The active fee schedule has an unsupported rate type", {
      code: "FEE_SCHEDULE_INVALID",
      statusCode: 503,
    });
  }

  if (schedule.minAmount != null) fee = Prisma.Decimal.max(fee, decimal(schedule.minAmount));
  if (schedule.maxAmount != null) fee = Prisma.Decimal.min(fee, decimal(schedule.maxAmount));
  return Prisma.Decimal.max(fee, new Prisma.Decimal(0)).toDecimalPlaces(
    2,
    Prisma.Decimal.ROUND_HALF_UP,
  );
}

export function findFpoDiscountTier(
  tiers: DiscountTierValues[],
  volumeKg: Prisma.Decimal | number | string,
): DiscountTierValues | null {
  const volume = decimal(volumeKg);
  return (
    [...tiers]
      .sort((left, right) => decimal(right.minVolumeKg).cmp(decimal(left.minVolumeKg)))
      .find((tier) => volume.gte(tier.minVolumeKg) && volume.lte(tier.maxVolumeKg)) ?? null
  );
}

export function applyFpoDiscount(
  fees: Prisma.Decimal,
  discountPercentage: Prisma.Decimal | number | string,
): Prisma.Decimal {
  return fees
    .mul(new Prisma.Decimal(100).minus(discountPercentage))
    .div(100)
    .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

const feeScheduleReader = prisma;

export async function getConfiguredFee(
  feeType: "CANCELLATION" | "CONVENIENCE" | "SERVICE",
  baseAmount: Prisma.Decimal | number | string,
  db: Prisma.TransactionClient | typeof feeScheduleReader = feeScheduleReader,
  now = new Date(),
): Promise<Prisma.Decimal> {
  const schedule = await db.feeSchedule.findFirst({
    where: {
      feeType,
      isActive: true,
      effectiveFrom: { lte: now },
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }],
    },
    orderBy: { effectiveFrom: "desc" },
  });
  return calculateScheduledFee(schedule, baseAmount);
}

export async function calculateOrderPlatformFee(
  buyerId: string,
  subtotal: Prisma.Decimal,
  volumeKg: Prisma.Decimal,
  db: Prisma.TransactionClient | typeof feeScheduleReader,
): Promise<Prisma.Decimal> {
  const [serviceFee, convenienceFee, membership] = await Promise.all([
    getConfiguredFee("SERVICE", subtotal, db),
    getConfiguredFee("CONVENIENCE", subtotal, db),
    db.fPOMembership.findFirst({
      where: {
        userId: buyerId,
        status: "APPROVED",
        fpo: { verificationStatus: "VERIFIED" },
      },
      select: { id: true },
    }),
  ]);
  const fees = serviceFee.add(convenienceFee);
  if (!membership) return fees;

  const tiers = await db.fPODiscountTier.findMany({
    where: { isActive: true },
    orderBy: { minVolumeKg: "desc" },
  });
  const tier = findFpoDiscountTier(tiers, volumeKg);
  if (!tier) return fees;
  return applyFpoDiscount(fees, tier.discountPercentage);
}
