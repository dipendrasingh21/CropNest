import path from "node:path";

import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { paymentService } from "../src/modules/payments/payment.service";

describe("REAL DATABASE PAYMENTS", () => {
  it("persists exactly one payment for concurrent requests against one order", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const farmerId = `payment-farmer-${suffix}`;
    const buyerId = `payment-buyer-${suffix}`;
    const cropId = `payment-crop-${suffix}`;
    const lotId = `payment-lot-${suffix}`;
    const listingId = `payment-listing-${suffix}`;
    const offerId = `payment-offer-${suffix}`;
    const orderId: string[] = [];
    const paymentId: string[] = [];

    try {
      await prisma.user.createMany({
        data: [
          { id: farmerId, name: "Payment Farmer", role: "FARMER" },
          { id: buyerId, name: "Payment Buyer", role: "BUYER" },
        ],
      });
      await prisma.crop.create({ data: { id: cropId, name: "Payment Crop", slug: cropId } });
      await prisma.produceLot.create({
        data: {
          id: lotId,
          lotNumber: `PAYMENT-${suffix}`,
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
      const order = await prisma.order.create({
        data: {
          id: `payment-order-${suffix}`,
          orderNumber: `PAY-ORDER-${suffix}`,
          offerId,
          buyerId,
          farmerId,
          status: "CONFIRMED",
          subtotal: 250,
          totalAmount: 250,
          items: { create: { lotId, quantityKg: 20, pricePerKg: 12.5, totalAmount: 250 } },
        },
      });
      orderId.push(order.id);

      const results = await Promise.allSettled([
        paymentService.createPayment(buyerId, { orderId: order.id }),
        paymentService.createPayment(buyerId, { orderId: order.id }),
      ]);
      expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
      expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
      const payments = await prisma.payment.findMany({ where: { orderId: order.id } });
      expect(payments).toHaveLength(1);
      expect(payments[0]?.amount.toString()).toBe("250");
      paymentId.push(payments[0]?.id as string);
    } finally {
      if (paymentId.length) await prisma.payment.deleteMany({ where: { id: { in: paymentId } } });
      await prisma.orderItem.deleteMany({ where: { orderId: { in: orderId } } });
      if (orderId.length) await prisma.order.deleteMany({ where: { id: { in: orderId } } });
      await prisma.lotOffer.deleteMany({ where: { id: offerId } });
      await prisma.lotListing.deleteMany({ where: { id: listingId } });
      await prisma.produceLot.deleteMany({ where: { id: lotId } });
      await prisma.crop.deleteMany({ where: { id: cropId } });
      await prisma.user.deleteMany({ where: { id: { in: [farmerId, buyerId] } } });
    }
  });
});
