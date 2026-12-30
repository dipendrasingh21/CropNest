jest.mock("../src/lib/prisma", () => ({
  prisma: {
    transportRateCard: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { rateCardService } from "../src/modules/transport/rate-card.service";

const db = jest.mocked(prisma.transportRateCard);

function rateCard(transporterId: string | null) {
  return {
    id: transporterId ?? "default-rate",
    transporterId,
    vehicleType: "Truck",
    baseFare: new Prisma.Decimal("100.00"),
    ratePerKm: new Prisma.Decimal("10.00"),
    perKgRate: new Prisma.Decimal("0.50"),
    minCharge: new Prisma.Decimal("250.00"),
    refrigeratedSurcharge: null,
    isActive: true,
    effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
    effectiveUntil: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

describe("rateCardService", () => {
  beforeEach(() => jest.clearAllMocks());

  it("prefers a transporter-specific active card over the default card", async () => {
    db.findMany.mockResolvedValue([rateCard(null), rateCard("transporter-1")] as never);

    const result = await rateCardService.findBestRate("transporter-1", "Truck");

    expect(result?.transporterId).toBe("transporter-1");
    expect(db.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          vehicleType: "Truck",
          isActive: true,
          AND: expect.arrayContaining([
            { OR: [{ transporterId: "transporter-1" }, { transporterId: null }] },
          ]),
        }),
      }),
    );
  });

  it("falls back to the default card when no transporter-specific card exists", async () => {
    db.findMany.mockResolvedValue([rateCard(null)] as never);

    await expect(rateCardService.findBestRate("transporter-1", "Truck")).resolves.toMatchObject({
      transporterId: null,
    });
  });

  it("only returns default cards when no transporter is selected", async () => {
    db.findMany.mockResolvedValue([rateCard(null)] as never);

    await rateCardService.findBestRate(undefined, "Truck");

    expect(db.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ AND: expect.arrayContaining([{ transporterId: null }]) }),
      }),
    );
  });

  it("stores financial input as Decimal without floating-point conversion", async () => {
    db.create.mockResolvedValue(rateCard(null) as never);

    await rateCardService.create({
      vehicleType: "Truck",
      baseFare: "0.10",
      ratePerKm: "1.25",
      perKgRate: "0.05",
      minCharge: "2.00",
    });

    const createArgs = db.create.mock.calls[0]![0];
    expect(Prisma.Decimal.isDecimal(createArgs.data.baseFare)).toBe(true);
    expect(createArgs.data.baseFare.toString()).toBe("0.1");
    expect(createArgs.data.ratePerKm.toString()).toBe("1.25");
  });

  it("deactivates a rate card through the update operation", async () => {
    db.update.mockResolvedValue(rateCard(null) as never);

    await rateCardService.deactivate("default-rate");

    expect(db.update).toHaveBeenCalledWith({
      where: { id: "default-rate" },
      data: { isActive: false },
    });
  });

  it("rejects partial date updates that conflict with the stored effective window", async () => {
    db.findUnique.mockResolvedValue({
      effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
      effectiveUntil: new Date("2026-06-01T00:00:00.000Z"),
    } as never);

    await expect(
      rateCardService.update("default-rate", {
        effectiveFrom: new Date("2026-07-01T00:00:00.000Z"),
      }),
    ).rejects.toMatchObject({ code: "INVALID_EFFECTIVE_DATES", statusCode: 422 });
    expect(db.update).not.toHaveBeenCalled();
  });
});
