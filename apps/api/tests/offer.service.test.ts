jest.mock("../src/modules/marketplace/marketplace.repository", () => ({
  marketplaceRepository: {
    findActiveListing: jest.fn(),
    createOffer: jest.fn(),
    findOfferById: jest.fn(),
    findOfferForBuyer: jest.fn(),
    findOfferForSeller: jest.fn(),
    listOffersForBuyer: jest.fn(),
    listOffersForSeller: jest.fn(),
    updateOfferStatus: jest.fn(),
  },
}));

jest.mock("../src/modules/notifications/notification.service", () => ({
  notificationService: {
    createNotification: jest.fn().mockResolvedValue({}),
    createNotificationInTransaction: jest.fn().mockResolvedValue({}),
  },
}));

import { Prisma } from "@prisma/client";
import { marketplaceRepository } from "../src/modules/marketplace/marketplace.repository";
import { offerService } from "../src/modules/marketplace/offer.service";

const listing = {
  id: "listing-a",
  lotId: "lot-a",
  farmerId: "farmer-a",
  quantityKg: new Prisma.Decimal(100),
  pricePerKg: new Prisma.Decimal(10),
  status: "ACTIVE",
};

describe("marketplace offers", () => {
  beforeEach(() => jest.clearAllMocks());

  it("requires an active listing", async () => {
    jest.mocked(marketplaceRepository.findActiveListing).mockResolvedValue(null);
    await expect(
      offerService.createOffer("buyer-a", {
        listingId: "listing-a",
        quantityKg: 5,
        offeredPricePerKg: 8,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("prevents the seller from offering on their own listing", async () => {
    jest.mocked(marketplaceRepository.findActiveListing).mockResolvedValue(listing as never);
    await expect(
      offerService.createOffer("farmer-a", {
        listingId: "listing-a",
        quantityKg: 5,
        offeredPricePerKg: 8,
      }),
    ).rejects.toMatchObject({ code: "OFFER_SELF_FORBIDDEN", statusCode: 403 });
  });

  it("rejects quantity above the listing quantity", async () => {
    jest.mocked(marketplaceRepository.findActiveListing).mockResolvedValue(listing as never);
    await expect(
      offerService.createOffer("buyer-a", {
        listingId: "listing-a",
        quantityKg: 101,
        offeredPricePerKg: 8,
      }),
    ).rejects.toMatchObject({ code: "OFFER_QUANTITY_UNAVAILABLE", statusCode: 422 });
  });

  it("accepts a valid buyer offer", async () => {
    const offer = {
      id: "offer-a",
      buyerId: "buyer-a",
      quantityKg: new Prisma.Decimal(5),
      offeredPricePerKg: new Prisma.Decimal(8),
      listing,
      status: "PENDING",
      message: null,
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as never;
    jest.mocked(marketplaceRepository.findActiveListing).mockResolvedValue(listing as never);
    jest.mocked(marketplaceRepository.createOffer).mockResolvedValue(offer);
    const result = await offerService.createOffer("buyer-a", {
      listingId: "listing-a",
      quantityKg: 5,
      offeredPricePerKg: 8,
    });
    expect(result?.id).toBe("offer-a");
  });

  it("blocks seller action on a foreign offer", async () => {
    jest.mocked(marketplaceRepository.findOfferForSeller).mockResolvedValue(null);
    await expect(
      offerService.changeSellerOfferStatus("farmer-b", "offer-a", "ACCEPTED"),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("allows a buyer to cancel only a pending offer", async () => {
    jest
      .mocked(marketplaceRepository.findOfferForBuyer)
      .mockResolvedValue({ status: "PENDING" } as never);
    jest.mocked(marketplaceRepository.updateOfferStatus).mockResolvedValue({
      id: "offer-a",
      buyerId: "buyer-a",
      quantityKg: new Prisma.Decimal(5),
      offeredPricePerKg: new Prisma.Decimal(8),
      listing,
      status: "CANCELLED",
      message: null,
      expiresAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as never);
    await expect(offerService.cancelBuyerOffer("buyer-a", "offer-a")).resolves.toMatchObject({
      status: "CANCELLED",
    });
  });
});
