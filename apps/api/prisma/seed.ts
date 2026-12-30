import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { seedUpMarketPrices } from "./seed-market-prices";

const defaultRates = [
  {
    vehicleType: "Truck",
    baseFare: "500.00",
    ratePerKm: "15.00",
    perKgRate: "0.50",
    minCharge: "750.00",
  },
  {
    vehicleType: "Van",
    baseFare: "300.00",
    ratePerKm: "12.00",
    perKgRate: "0.40",
    minCharge: "500.00",
  },
  {
    vehicleType: "Tempo",
    baseFare: "250.00",
    ratePerKm: "8.00",
    perKgRate: "0.35",
    minCharge: "400.00",
  },
];

async function seedTransportRateCards(): Promise<void> {
  const now = new Date();
  for (const rate of defaultRates) {
    const currentDefault = await prisma.transportRateCard.findFirst({
      where: {
        transporterId: null,
        vehicleType: rate.vehicleType,
        isActive: true,
        effectiveFrom: { lte: now },
        OR: [{ effectiveUntil: null }, { effectiveUntil: { gte: now } }],
      },
      select: { id: true },
    });
    if (currentDefault) continue;

    await prisma.transportRateCard.create({
      data: {
        ...rate,
        transporterId: null,
        refrigeratedSurcharge: new Prisma.Decimal("300.00"),
        effectiveFrom: now,
      },
    });
  }
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Development seed data is disabled in production.");
  }
  await seedTransportRateCards();
  await seedUpMarketPrices();
}

main()
  .catch((error: unknown) => {
    console.error("Failed to seed development data", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
