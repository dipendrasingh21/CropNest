import path from "node:path";

import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { offerService } from "../src/modules/marketplace/offer.service";

describe("REAL DATABASE MARKETPLACE OFFERS", () => {
  it("creates, manages, and isolates offers without creating an order", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const farmerA = `offer-farmer-a-${suffix}`;
    const farmerB = `offer-farmer-b-${suffix}`;
    const buyerA = `offer-buyer-a-${suffix}`;
    const buyerB = `offer-buyer-b-${suffix}`;
    const cropId = `offer-crop-${suffix}`;
    const lotId = `offer-lot-${suffix}`;
    const listingId = `offer-listing-${suffix}`;
    const offerId: string[] = [];

    try {
      await prisma.user.createMany({
        data: [
          { id: farmerA, name: "Offer Farmer A", role: "FARMER" },
          { id: farmerB, name: "Offer Farmer B", role: "FARMER" },
          { id: buyerA, name: "Offer Buyer A", role: "BUYER" },
          { id: buyerB, name: "Offer Buyer B", role: "BUYER" },
        ],
      });
      await prisma.crop.create({ data: { id: cropId, name: "Offer Crop", slug: cropId } });
      await prisma.produceLot.create({
        data: {
          id: lotId,
          lotNumber: `OFFER-${suffix}`,
          farmerId: farmerA,
          cropId,
          originalQuantityKg: 100,
          currentQuantityKg: 100,
        },
      });
      await prisma.lotListing.create({
        data: {
          id: listingId,
          lotId,
          farmerId: farmerA,
          quantityKg: 100,
          pricePerKg: 10,
          status: "ACTIVE",
        },
      });

      const created = await offerService.createOffer(buyerA, {
        listingId,
        quantityKg: 20,
        offeredPricePerKg: 8,
        message: "Fresh produce",
      });
      expect(created?.status).toBe("PENDING");
      offerId.push(created?.id as string);

      await expect(offerService.getBuyerOffer(buyerB, created?.id as string)).rejects.toMatchObject(
        { code: "NOT_FOUND", statusCode: 404 },
      );
      await expect(
        offerService.getSellerOffer(farmerB, created?.id as string),
      ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });

      const accepted = await offerService.changeSellerOfferStatus(
        farmerA,
        created?.id as string,
        "ACCEPTED",
      );
      expect(accepted?.status).toBe("ACCEPTED");
      await expect(
        offerService.cancelBuyerOffer(buyerA, created?.id as string),
      ).rejects.toMatchObject({ code: "OFFER_NOT_ACTIONABLE", statusCode: 409 });
      expect(await prisma.order.count({ where: { offerId: { in: offerId } } })).toBe(0);
    } finally {
      if (offerId.length) await prisma.lotOffer.deleteMany({ where: { id: { in: offerId } } });
      await prisma.lotListing.deleteMany({ where: { id: listingId } });
      await prisma.produceLot.deleteMany({ where: { id: lotId } });
      await prisma.crop.deleteMany({ where: { id: cropId } });
      await prisma.user.deleteMany({ where: { id: { in: [farmerA, farmerB, buyerA, buyerB] } } });
    }
  });
});
