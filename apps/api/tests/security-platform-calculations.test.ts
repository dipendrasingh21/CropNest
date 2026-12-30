import { Prisma } from "@prisma/client";
import {
  calculateOrderPlatformFee,
  applyFpoDiscount,
  calculateScheduledFee,
  getConfiguredFee,
  findFpoDiscountTier,
} from "../src/modules/fees/fee.service";
import {
  mergeCommodityBands,
  normalizeCommodityKey,
} from "../src/modules/iot/commodity-safe-bands";
import { prisma } from "../src/lib/prisma";

jest.mock("../src/lib/prisma", () => ({
  prisma: {
    feeSchedule: { findFirst: jest.fn() },
    fPOMembership: { findFirst: jest.fn() },
    fPODiscountTier: { findMany: jest.fn() },
  },
}));

describe("dynamic fee schedules and FPO tiers", () => {
  it("calculates fixed, percentage, tiered, and clamped fees from configuration", () => {
    expect(calculateScheduledFee({ rateType: "FIXED", rateValue: 12.5 }, 100).toString()).toBe(
      "12.5",
    );
    expect(calculateScheduledFee({ rateType: "PERCENTAGE", rateValue: 2.5 }, 1000).toString()).toBe(
      "25",
    );
    expect(
      calculateScheduledFee(
        {
          rateType: "TIERED",
          rateValue: 0,
          conditions: {
            tiers: [
              { minAmount: 0, maxAmount: 999, rateValue: 1 },
              { minAmount: 1000, rateValue: 0.5 },
            ],
          },
        },
        2000,
      ).toString(),
    ).toBe("10");
    expect(
      calculateScheduledFee(
        { rateType: "FIXED", rateValue: 12, minAmount: 15, maxAmount: 18 },
        100,
      ).toString(),
    ).toBe("15");
    expect(calculateScheduledFee(null, 100).toString()).toBe("0");
  });

  it("selects the applicable FPO volume tier without inventing a default discount", () => {
    const tiers = [
      {
        minVolumeKg: new Prisma.Decimal(0),
        maxVolumeKg: new Prisma.Decimal(999),
        discountPercentage: new Prisma.Decimal(2),
      },
      {
        minVolumeKg: new Prisma.Decimal(1000),
        maxVolumeKg: new Prisma.Decimal(5000),
        discountPercentage: new Prisma.Decimal(7),
      },
    ];
    expect(findFpoDiscountTier(tiers, 1500)?.discountPercentage.toString()).toBe("7");
    expect(findFpoDiscountTier(tiers, 6000)).toBeNull();
    expect(applyFpoDiscount(new Prisma.Decimal(100), 7).toString()).toBe("93");
  });

  it("loads service, convenience, cancellation, and FPO discount values from active configuration", async () => {
    (prisma.feeSchedule.findFirst as jest.Mock)
      .mockResolvedValueOnce({ rateType: "PERCENTAGE", rateValue: new Prisma.Decimal(5) })
      .mockResolvedValueOnce({ rateType: "PERCENTAGE", rateValue: new Prisma.Decimal(2) })
      .mockResolvedValueOnce({ rateType: "FIXED", rateValue: new Prisma.Decimal(25) });
    (prisma.fPOMembership.findFirst as jest.Mock).mockResolvedValue({ id: "membership-1" });
    (prisma.fPODiscountTier.findMany as jest.Mock).mockResolvedValue([
      {
        minVolumeKg: new Prisma.Decimal(1000),
        maxVolumeKg: new Prisma.Decimal(5000),
        discountPercentage: new Prisma.Decimal(10),
      },
    ]);
    const orderFee = await calculateOrderPlatformFee(
      "fpo-buyer",
      new Prisma.Decimal(1000),
      new Prisma.Decimal(1500),
      prisma,
    );
    expect(orderFee.toString()).toBe("63");
    expect(await getConfiguredFee("CANCELLATION", 1000, prisma)).toEqual(new Prisma.Decimal(25));
  });
});

describe("commodity-specific cold-chain bands", () => {
  it.each([
    ["Potato", "potato"],
    ["Tomatoes", "tomato"],
    ["Onion", "onion"],
    ["Apple", "apple"],
  ])("normalizes %s to its safe-band key", (name, expected) => {
    expect(normalizeCommodityKey(name)).toBe(expected);
  });

  it("uses the strictest overlapping bands for commodities sharing a chamber", () => {
    const merged = mergeCommodityBands(
      { temperatureMin: -5, temperatureMax: 20, humidityMin: 20, humidityMax: 100 },
      [
        { temperatureMin: 4, temperatureMax: 10, humidityMin: 90, humidityMax: 95 },
        { temperatureMin: 5, temperatureMax: 12, humidityMin: 88, humidityMax: 92 },
      ],
    );
    expect(merged).toEqual({
      temperatureMin: 5,
      temperatureMax: 10,
      humidityMin: 90,
      humidityMax: 92,
    });
  });
});
