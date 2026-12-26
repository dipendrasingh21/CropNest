import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });
import { prisma } from "../src/lib/prisma";
import { transportService } from "../src/modules/transport/transport.service";

describe("REAL DATABASE TRANSPORT", () => {
  it("creates exactly one transport for concurrent requests against one paid order", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const farmerId = `transport-farmer-${suffix}`;
    const buyerId = `transport-buyer-${suffix}`;
    const cropId = `transport-crop-${suffix}`;
    const lotId = `transport-lot-${suffix}`;
    const orderId = `transport-order-${suffix}`;
    const offerId = `transport-offer-${suffix}`;
    const listingId = `transport-listing-${suffix}`;
    const paymentId = `transport-payment-${suffix}`;
    const orderNumber = `TRANSPORT-ORDER-${suffix}`;
    const paymentNumber = `TRANSPORT-PAY-${suffix}`;
    try {
      await prisma.user.createMany({
        data: [
          { id: farmerId, name: "Transport Farmer", role: "FARMER" },
          { id: buyerId, name: "Transport Buyer", role: "BUYER" },
        ],
      });
      await prisma.crop.create({ data: { id: cropId, name: "Transport Crop", slug: cropId } });
      await prisma.produceLot.create({
        data: {
          id: lotId,
          lotNumber: `TRANSPORT-${suffix}`,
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
      await prisma.order.create({
        data: {
          id: orderId,
          orderNumber,
          offerId,
          buyerId,
          farmerId,
          status: "CONFIRMED",
          subtotal: 250,
          totalAmount: 250,
          items: { create: { lotId, quantityKg: 20, pricePerKg: 12.5, totalAmount: 250 } },
        },
      });
      await prisma.payment.create({
        data: {
          id: paymentId,
          paymentNumber,
          orderId,
          userId: buyerId,
          type: "MARKETPLACE_ORDER",
          amount: 250,
          status: "SUCCESS",
        },
      });
      const results = await Promise.allSettled([
        transportService.createTransport(buyerId, {
          orderId,
          pickupAddress: "A",
          deliveryAddress: "B",
          quantityKg: 20,
        }),
        transportService.createTransport(buyerId, {
          orderId,
          pickupAddress: "A",
          deliveryAddress: "B",
          quantityKg: 20,
        }),
      ]);
      expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
      expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
      expect(await prisma.transportBooking.count({ where: { orderId } })).toBe(1);
    } finally {
      await prisma.transportBooking.deleteMany({ where: { orderId } });
      await prisma.payment.deleteMany({ where: { id: paymentId } });
      await prisma.orderItem.deleteMany({ where: { orderId } });
      await prisma.order.deleteMany({ where: { id: orderId } });
      await prisma.lotOffer.deleteMany({ where: { id: offerId } });
      await prisma.lotListing.deleteMany({ where: { id: listingId } });
      await prisma.produceLot.deleteMany({ where: { id: lotId } });
      await prisma.crop.deleteMany({ where: { id: cropId } });
      await prisma.user.deleteMany({ where: { id: { in: [farmerId, buyerId] } } });
    }
  });
});
