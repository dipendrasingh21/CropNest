jest.mock("../src/modules/marketplace/marketplace.repository", () => ({
  marketplaceRepository: {
    findLotForFarmer: jest.fn(),
    findListingById: jest.fn(),
    findListingForFarmer: jest.fn(),
    findListingByLotId: jest.fn(),
    listFarmerListings: jest.fn(),
    listPublicListings: jest.fn(),
    createListing: jest.fn(),
    updateListing: jest.fn(),
  },
}));

import { Prisma } from "@prisma/client";
import { marketplaceRepository } from "../src/modules/marketplace/marketplace.repository";
import { marketplaceService } from "../src/modules/marketplace/marketplace.service";

const lot = {
  id: "lot-a",
  farmerId: "farmer-a",
  status: "CREATED",
  currentQuantityKg: new Prisma.Decimal(100),
  reservedQuantityKg: new Prisma.Decimal(10),
  soldQuantityKg: new Prisma.Decimal(5),
};

describe("marketplace listing ownership and lifecycle", () => {
  beforeEach(() => jest.clearAllMocks());

  it("rejects a foreign ProduceLot", async () => {
    jest.mocked(marketplaceRepository.findLotForFarmer).mockResolvedValue(null);
    await expect(
      marketplaceService.createListing("farmer-a", {
        produceLotId: "lot-b",
        quantityKg: 10,
        pricePerKg: 5,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("rejects quantity above available lot quantity", async () => {
    jest.mocked(marketplaceRepository.findLotForFarmer).mockResolvedValue(lot as never);
    await expect(
      marketplaceService.createListing("farmer-a", {
        produceLotId: "lot-a",
        quantityKg: 90,
        pricePerKg: 5,
      }),
    ).rejects.toMatchObject({ code: "LISTING_QUANTITY_UNAVAILABLE", statusCode: 422 });
  });

  it("creates a draft listing from an eligible owned lot", async () => {
    const listing = {
      id: "listing-a",
      lot,
      quantityKg: new Prisma.Decimal(50),
      pricePerKg: new Prisma.Decimal(5),
      minimumOrderKg: null,
      maximumOrderKg: null,
      status: "DRAFT",
      farmerId: "farmer-a",
      lotId: "lot-a",
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as never;
    jest.mocked(marketplaceRepository.findLotForFarmer).mockResolvedValue(lot as never);
    jest.mocked(marketplaceRepository.findListingByLotId).mockResolvedValue(null);
    jest.mocked(marketplaceRepository.createListing).mockResolvedValue(listing);
    const result = await marketplaceService.createListing("farmer-a", {
      produceLotId: "lot-a",
      quantityKg: 50,
      pricePerKg: 5,
    });
    expect(result?.id).toBe("listing-a");
    expect(marketplaceRepository.createListing).toHaveBeenCalledWith(
      expect.objectContaining({
        lot: { connect: { id: "lot-a" } },
        farmer: { connect: { id: "farmer-a" } },
      }),
    );
  });

  it("rejects invalid lifecycle transitions", async () => {
    jest
      .mocked(marketplaceRepository.findListingForFarmer)
      .mockResolvedValue({ status: "CANCELLED" } as never);
    await expect(
      marketplaceService.changeStatus("farmer-a", "listing-a", "ACTIVE"),
    ).rejects.toMatchObject({ code: "LISTING_STATUS_INVALID", statusCode: 409 });
  });

  it("does not expose inactive listings publicly", async () => {
    jest
      .mocked(marketplaceRepository.findListingById)
      .mockResolvedValue({ status: "PAUSED" } as never);
    await expect(marketplaceService.getPublicListing("listing-a")).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
  });
});
