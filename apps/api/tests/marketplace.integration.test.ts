import path from "node:path";

import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { marketplaceService } from "../src/modules/marketplace/marketplace.service";

describe("REAL DATABASE MARKETPLACE LISTINGS", () => {
  it("persists an owned listing, publishes it, and protects the lot boundary", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const farmerA = `marketplace-farmer-a-${suffix}`;
    const farmerB = `marketplace-farmer-b-${suffix}`;
    const cropId = `marketplace-crop-${suffix}`;
    const lotId = `marketplace-lot-${suffix}`;
    const lotNumber = `MARKETPLACE-${suffix}`;
    let listingId: string | undefined;

    try {
      await prisma.user.createMany({
        data: [
          { id: farmerA, name: "Marketplace Farmer A", role: "FARMER" },
          { id: farmerB, name: "Marketplace Farmer B", role: "FARMER" },
        ],
      });
      await prisma.crop.create({ data: { id: cropId, name: "Marketplace Crop", slug: cropId } });
      await prisma.produceLot.create({
        data: {
          id: lotId,
          lotNumber,
          farmerId: farmerA,
          cropId,
          originalQuantityKg: 100,
          currentQuantityKg: 100,
        },
      });

      await expect(
        marketplaceService.createListing(farmerB, {
          produceLotId: lotId,
          quantityKg: 10,
          pricePerKg: 5,
        }),
      ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });

      const created = await marketplaceService.createListing(farmerA, {
        produceLotId: lotId,
        quantityKg: 70,
        pricePerKg: 12.5,
      });
      expect(created?.status).toBe("DRAFT");
      listingId = created?.id;
      expect(listingId).toBeDefined();

      await expect(
        marketplaceService.createListing(farmerA, {
          produceLotId: lotId,
          quantityKg: 10,
          pricePerKg: 5,
        }),
      ).rejects.toMatchObject({ code: "LOT_ALREADY_LISTED", statusCode: 409 });

      await expect(marketplaceService.getPublicListing(listingId as string)).rejects.toMatchObject({
        code: "NOT_FOUND",
        statusCode: 404,
      });
      const active = await marketplaceService.changeStatus(farmerA, listingId as string, "ACTIVE");
      expect(active?.status).toBe("ACTIVE");

      const marketplace = await marketplaceService.listMarketplace({
        cropId,
        page: 1,
        pageSize: 10,
      });
      expect(marketplace.items).toHaveLength(1);
      expect(marketplace.items[0]?.lot.lotNumber).toBe(lotNumber);
      expect(marketplace.items[0]).not.toHaveProperty("farmerId");

      await expect(
        marketplaceService.getMyListing(farmerB, listingId as string),
      ).rejects.toMatchObject({
        code: "NOT_FOUND",
        statusCode: 404,
      });
      await expect(
        marketplaceService.changeStatus(farmerB, listingId as string, "PAUSED"),
      ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    } finally {
      if (listingId) await prisma.lotListing.deleteMany({ where: { id: listingId } });
      await prisma.produceLot.deleteMany({ where: { id: lotId } });
      await prisma.crop.deleteMany({ where: { id: cropId } });
      await prisma.user.deleteMany({ where: { id: { in: [farmerA, farmerB] } } });
    }
  });
});
