import path from "node:path";

import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { orderService } from "../src/modules/orders/order.service";

describe("REAL DATABASE ORDER CREATION", () => {
  it("creates exactly one order for concurrent requests against one accepted offer", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const farmerId = `order-farmer-${suffix}`;
    const buyerId = `order-buyer-${suffix}`;
    const cropId = `order-crop-${suffix}`;
    const lotId = `order-lot-${suffix}`;
    const listingId = `order-listing-${suffix}`;
    const offerId = `order-offer-${suffix}`;

    try {
      await prisma.user.createMany({
        data: [
          { id: farmerId, name: "Order Farmer", role: "FARMER" },
          { id: buyerId, name: "Order Buyer", role: "BUYER" },
        ],
      });
      await prisma.crop.create({ data: { id: cropId, name: "Order Crop", slug: cropId } });
      await prisma.produceLot.create({
        data: {
          id: lotId,
          lotNumber: `ORDER-${suffix}`,
          farmerId,
          cropId,
          originalQuantityKg: 100,
          currentQuantityKg: 100,
        },
      });
      await prisma.lotListing.create({
        data: { id: listingId, lotId, farmerId, quantityKg: 100, pricePerKg: 10, status: "ACTIVE" },
      });
      await prisma.lotOffer.create({
        data: {
          id: offerId,
          listingId,
          lotId,
          buyerId,
          quantityKg: 20,
          offeredPricePerKg: 12.5,
          status: "ACCEPTED",
        },
      });

      const results = await Promise.allSettled([
        orderService.createFromOffer(buyerId, { offerId }),
        orderService.createFromOffer(buyerId, { offerId }),
      ]);
      expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
      expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);

      const orders = await prisma.order.findMany({ where: { offerId } });
      expect(orders).toHaveLength(1);
      expect(orders[0]?.totalAmount.toString()).toBe("250");
      expect(await prisma.orderItem.count({ where: { orderId: orders[0]?.id } })).toBe(1);
    } finally {
      await prisma.orderItem.deleteMany({ where: { order: { offerId } } });
      await prisma.order.deleteMany({ where: { offerId } });
      await prisma.lotOffer.deleteMany({ where: { id: offerId } });
      await prisma.lotListing.deleteMany({ where: { id: listingId } });
      await prisma.produceLot.deleteMany({ where: { id: lotId } });
      await prisma.crop.deleteMany({ where: { id: cropId } });
      await prisma.user.deleteMany({ where: { id: { in: [farmerId, buyerId] } } });
    }
  });
});
