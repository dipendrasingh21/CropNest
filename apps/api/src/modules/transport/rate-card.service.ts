import { Prisma } from "@prisma/client";
import type { TransportRateCard } from "@prisma/client";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";

export interface TransportRateCardInput {
  transporterId?: string | null;
  vehicleType: string;
  baseFare: string | number;
  ratePerKm: string | number;
  perKgRate: string | number;
  minCharge: string | number;
  refrigeratedSurcharge?: string | number | null;
  isActive?: boolean;
  effectiveFrom?: Date;
  effectiveUntil?: Date | null;
}

export type TransportRateCardUpdate = Partial<TransportRateCardInput>;

function notFound(): AppError {
  return new AppError("Transport rate card not found", { code: "NOT_FOUND", statusCode: 404 });
}

function toMoney(value: string | number): Prisma.Decimal {
  const amount = new Prisma.Decimal(String(value));
  if (!amount.isFinite() || amount.isNegative()) {
    throw new AppError("Rate card amounts must be finite and non-negative", {
      code: "INVALID_RATE_CARD_AMOUNT",
      statusCode: 422,
    });
  }
  return amount.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

function decimalFields(input: TransportRateCardUpdate) {
  return {
    ...(input.baseFare !== undefined ? { baseFare: toMoney(input.baseFare) } : {}),
    ...(input.ratePerKm !== undefined ? { ratePerKm: toMoney(input.ratePerKm) } : {}),
    ...(input.perKgRate !== undefined ? { perKgRate: toMoney(input.perKgRate) } : {}),
    ...(input.minCharge !== undefined ? { minCharge: toMoney(input.minCharge) } : {}),
    ...(input.refrigeratedSurcharge !== undefined
      ? {
          refrigeratedSurcharge:
            input.refrigeratedSurcharge === null ? null : toMoney(input.refrigeratedSurcharge),
        }
      : {}),
  };
}

function validateEffectiveDates(input: TransportRateCardUpdate): void {
  if (
    input.effectiveFrom &&
    input.effectiveUntil &&
    input.effectiveUntil < input.effectiveFrom
  ) {
    throw new AppError("effectiveUntil must be on or after effectiveFrom", {
      code: "INVALID_EFFECTIVE_DATES",
      statusCode: 422,
    });
  }
}

export const rateCardService = {
  async create(input: TransportRateCardInput): Promise<TransportRateCard> {
    validateEffectiveDates(input);
    return prisma.transportRateCard.create({
      data: {
        ...(input.transporterId ? { transporter: { connect: { id: input.transporterId } } } : {}),
        vehicleType: input.vehicleType.trim(),
        baseFare: toMoney(input.baseFare),
        ratePerKm: toMoney(input.ratePerKm),
        perKgRate: toMoney(input.perKgRate),
        minCharge: toMoney(input.minCharge),
        ...(input.refrigeratedSurcharge !== undefined
          ? {
              refrigeratedSurcharge:
                input.refrigeratedSurcharge === null ? null : toMoney(input.refrigeratedSurcharge),
            }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.effectiveFrom ? { effectiveFrom: input.effectiveFrom } : {}),
        ...(input.effectiveUntil !== undefined ? { effectiveUntil: input.effectiveUntil } : {}),
      },
    });
  },

  async list(filters: { vehicleType?: string; transporterId?: string; isActive?: boolean } = {}) {
    return prisma.transportRateCard.findMany({
      where: {
        ...(filters.vehicleType ? { vehicleType: filters.vehicleType } : {}),
        ...(filters.transporterId ? { transporterId: filters.transporterId } : {}),
        ...(filters.isActive !== undefined ? { isActive: filters.isActive } : {}),
      },
      orderBy: [{ vehicleType: "asc" }, { effectiveFrom: "desc" }],
    });
  },

  async update(id: string, input: TransportRateCardUpdate): Promise<TransportRateCard> {
    if (input.effectiveFrom !== undefined || input.effectiveUntil !== undefined) {
      const current = await prisma.transportRateCard.findUnique({
        where: { id },
        select: { effectiveFrom: true, effectiveUntil: true },
      });
      if (!current) throw notFound();
      validateEffectiveDates({
        effectiveFrom: input.effectiveFrom ?? current.effectiveFrom,
        effectiveUntil: input.effectiveUntil === undefined ? current.effectiveUntil : input.effectiveUntil,
      });
    }
    try {
      return await prisma.transportRateCard.update({
        where: { id },
        data: {
          ...(input.transporterId !== undefined
            ? {
                transporter:
                  input.transporterId === null
                    ? { disconnect: true }
                    : { connect: { id: input.transporterId } },
              }
            : {}),
          ...(input.vehicleType !== undefined ? { vehicleType: input.vehicleType.trim() } : {}),
          ...decimalFields(input),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          ...(input.effectiveFrom !== undefined ? { effectiveFrom: input.effectiveFrom } : {}),
          ...(input.effectiveUntil !== undefined ? { effectiveUntil: input.effectiveUntil } : {}),
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw notFound();
      }
      throw error;
    }
  },

  async deactivate(id: string): Promise<TransportRateCard> {
    return this.update(id, { isActive: false });
  },

  async findBestRate(
    transporterId?: string,
    vehicleType?: string,
    at: Date = new Date(),
  ): Promise<TransportRateCard | null> {
    const cards = await prisma.transportRateCard.findMany({
      where: {
        isActive: true,
        effectiveFrom: { lte: at },
        ...(vehicleType ? { vehicleType } : {}),
        AND: [
          { OR: [{ effectiveUntil: null }, { effectiveUntil: { gte: at } }] },
          ...(transporterId
            ? [{ OR: [{ transporterId }, { transporterId: null }] }]
            : [{ transporterId: null }]),
        ],
      },
      orderBy: { effectiveFrom: "desc" },
    });

    return (
      (transporterId ? cards.find((card) => card.transporterId === transporterId) : undefined) ??
      cards.find((card) => card.transporterId === null) ??
      null
    );
  },
};