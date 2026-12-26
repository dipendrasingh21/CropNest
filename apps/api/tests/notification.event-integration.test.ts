import path from "node:path";

import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { bookingService } from "../src/modules/bookings/booking.service";
import { offerService } from "../src/modules/marketplace/offer.service";
import { orderService } from "../src/modules/orders/order.service";
import { paymentService } from "../src/modules/payments/payment.service";
import { transportService } from "../src/modules/transport/transport.service";
import { notificationService } from "../src/modules/notifications/notification.service";

describe("REAL DATABASE - Notification Event Integration", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const farmerUserId = `event-farmer-${suffix}`;
  const buyerUserId = `event-buyer-${suffix}`;
  const storageOwnerUserId = `event-owner-${suffix}`;
  const transporterUserId = `event-transporter-${suffix}`;
  const otherUserId = `event-other-${suffix}`;

  const farmerId = farmerUserId;
  const buyerId = buyerUserId;
  const storageOwnerProfileId = `event-owner-id-${suffix}`;
  const transporterProfileId = `event-transporter-id-${suffix}`;
  const vehicleId = `event-vehicle-${suffix}`;

  const cropId = `event-crop-${suffix}`;
  const storageTypeId = `event-storage-type-${suffix}`;
  const facilityId = `event-facility-${suffix}`;
  const chamberId = `event-chamber-${suffix}`;
  const priceId = `event-price-${suffix}`;
  const lotId = `event-lot-${suffix}`;
  const listingId = `event-listing-${suffix}`;

  beforeAll(async () => {
    // 1. Create users
    await prisma.user.createMany({
      data: [
        { id: farmerUserId, name: "Event Farmer", role: "FARMER" },
        { id: buyerUserId, name: "Event Buyer", role: "BUYER" },
        { id: storageOwnerUserId, name: "Event Storage Owner", role: "STORAGE_OWNER" },
        { id: transporterUserId, name: "Event Transporter", role: "TRANSPORTER" },
        { id: otherUserId, name: "Event Other User", role: "FARMER" },
      ],
    });

    // 2. Create user profiles
    await prisma.farmerProfile.create({
      data: { id: farmerId, userId: farmerUserId, preferredLanguage: "en" },
    });
    await prisma.buyerProfile.create({
      data: { id: buyerId, userId: buyerUserId },
    });
    await prisma.storageOwner.create({
      data: { id: storageOwnerProfileId, userId: storageOwnerUserId },
    });
    await prisma.transporter.create({
      data: { id: transporterProfileId, userId: transporterUserId, companyName: "Event Express" },
    });

    // 3. Create a vehicle for the transporter
    await prisma.transportVehicle.create({
      data: {
        id: vehicleId,
        transporterId: transporterProfileId,
        vehicleNumber: `TEST-${suffix.slice(0, 6).toUpperCase()}`,
        vehicleType: "Refrigerated Truck",
        capacityKg: new Prisma.Decimal("5000"),
      },
    });

    // 4. Create crop
    await prisma.crop.create({
      data: { id: cropId, name: "Event Test Crop", slug: cropId },
    });

    // 5. Create storage type
    await prisma.storageType.create({
      data: { id: storageTypeId, name: "Event Test Storage", slug: storageTypeId },
    });

    // 6. Create storage facility
    await prisma.storageFacility.create({
      data: {
        id: facilityId,
        ownerId: storageOwnerProfileId,
        storageTypeId,
        name: "Event Test Facility",
        address: "Test Address",
        district: "Test District",
        state: "Test State",
        totalCapacityKg: 10000,
        availableCapacityKg: 10000,
      },
    });

    // 7. Create storage price (required by bookingService.calculateEstimatedPrice)
    await prisma.storagePrice.create({
      data: {
        id: priceId,
        facilityId,
        unit: "PER_KG_PER_DAY",
        price: new Prisma.Decimal("0.50"),
        effectiveFrom: new Date(0),
      },
    });

    // 8. Create storage chamber
    await prisma.storageChamber.create({
      data: {
        id: chamberId,
        facilityId,
        name: "Event Test Chamber",
        capacityKg: new Prisma.Decimal("1000"),
        occupiedKg: new Prisma.Decimal("0"),
      },
    });

    // 9. Create produce lot
    await prisma.produceLot.create({
      data: {
        id: lotId,
        lotNumber: `LOT-${suffix}`,
        farmerId,
        cropId,
        originalQuantityKg: new Prisma.Decimal("500"),
        currentQuantityKg: new Prisma.Decimal("500"),
        harvestDate: new Date(),
      },
    });

    // 10. Create marketplace listing
    await prisma.lotListing.create({
      data: {
        id: listingId,
        lotId,
        farmerId: farmerUserId,
        quantityKg: new Prisma.Decimal("500"),
        pricePerKg: new Prisma.Decimal("25.50"),
        status: "ACTIVE",
      },
    });
  });

  afterAll(async () => {
    // Cleanup all created records in child-to-parent relational order
    await prisma.notification.deleteMany({
      where: {
        userId: {
          in: [farmerUserId, buyerUserId, storageOwnerUserId, transporterUserId, otherUserId],
        },
      },
    });
    await prisma.transportBooking.deleteMany({
      where: { transporterId: transporterProfileId },
    });
    await prisma.transportVehicle.deleteMany({
      where: { id: vehicleId },
    });
    await prisma.payment.deleteMany({
      where: { userId: { in: [buyerUserId, farmerUserId] } },
    });
    await prisma.orderItem.deleteMany({
      where: { lotId },
    });
    await prisma.order.deleteMany({
      where: { buyerId: buyerUserId },
    });
    await prisma.lotOffer.deleteMany({
      where: { listingId },
    });
    await prisma.lotListing.deleteMany({
      where: { id: listingId },
    });
    await prisma.storageBooking.deleteMany({
      where: { facilityId },
    });
    await prisma.storagePrice.deleteMany({
      where: { facilityId },
    });
    await prisma.produceLot.deleteMany({
      where: { id: lotId },
    });
    await prisma.storageChamber.deleteMany({
      where: { id: chamberId },
    });
    await prisma.storageFacility.deleteMany({
      where: { id: facilityId },
    });
    await prisma.storageType.deleteMany({
      where: { id: storageTypeId },
    });
    await prisma.crop.deleteMany({
      where: { id: cropId },
    });
    await prisma.transporter.deleteMany({
      where: { id: transporterProfileId },
    });
    await prisma.storageOwner.deleteMany({
      where: { id: storageOwnerProfileId },
    });
    await prisma.buyerProfile.deleteMany({
      where: { id: buyerId },
    });
    await prisma.farmerProfile.deleteMany({
      where: { id: farmerId },
    });
    await prisma.user.deleteMany({
      where: {
        id: { in: [farmerUserId, buyerUserId, storageOwnerUserId, transporterUserId, otherUserId] },
      },
    });
    await prisma.$disconnect();
  });

  describe("Domain 1: Storage Booking Events", () => {
    let createdBookingId: string;

    it("should create notifications for farmer and storage owner when booking is created", async () => {
      const startDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const endDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const bookingResult = await bookingService.createBooking(farmerUserId, {
        facilityId,
        chamberId,
        produceLotId: lotId,
        cropId,
        quantityKg: 50,
        startDate,
        endDate,
        notes: "Event integration test booking",
      });

      createdBookingId = bookingResult.id;
      expect(bookingResult.id).toBeDefined();

      // Check farmer notification (Booking Created)
      const farmerNotifs = await prisma.notification.findMany({
        where: {
          userId: farmerUserId,
          type: "BOOKING",
          data: { path: ["bookingId"], equals: bookingResult.id },
        },
      });

      expect(farmerNotifs.length).toBeGreaterThanOrEqual(1);
      expect(farmerNotifs[0]!.title).toBe("Booking Created");
      expect(farmerNotifs[0]!.userId).toBe(farmerUserId);

      // Check storage owner notification (New Booking Request sent to storage owner User.id)
      const ownerNotifs = await prisma.notification.findMany({
        where: {
          userId: storageOwnerUserId,
          type: "BOOKING",
          data: { path: ["bookingId"], equals: bookingResult.id },
        },
      });

      expect(ownerNotifs.length).toBeGreaterThanOrEqual(1);
      expect(ownerNotifs[0]!.title).toBe("New Booking Request");
      expect(ownerNotifs[0]!.userId).toBe(storageOwnerUserId);
    });

    it("should create notification for farmer when booking is confirmed by storage owner", async () => {
      const updated = await bookingService.updateOwnerBookingStatus(
        storageOwnerUserId,
        createdBookingId,
        "CONFIRMED",
      );

      expect(updated.status).toBe("CONFIRMED");

      const farmerNotifs = await prisma.notification.findMany({
        where: {
          userId: farmerUserId,
          type: "BOOKING",
          data: { path: ["bookingId"], equals: createdBookingId },
        },
        orderBy: { createdAt: "desc" },
      });

      const confirmNotif = farmerNotifs.find((n) => n.title === "Booking Confirmed");
      expect(confirmNotif).toBeDefined();
      expect(confirmNotif?.userId).toBe(farmerUserId);
      expect(confirmNotif?.type).toBe("BOOKING");
    });

    it("should create notification for storage owner when booking is cancelled by farmer", async () => {
      const updated = await bookingService.cancelBookingForFarmer(farmerUserId, createdBookingId);

      expect(updated.status).toBe("CANCELLED");

      const ownerNotifs = await prisma.notification.findMany({
        where: {
          userId: storageOwnerUserId,
          type: "BOOKING",
          data: { path: ["bookingId"], equals: createdBookingId },
        },
        orderBy: { createdAt: "desc" },
      });

      const cancelNotif = ownerNotifs.find((n) => n.title === "Booking Cancelled");
      expect(cancelNotif).toBeDefined();
      expect(cancelNotif?.userId).toBe(storageOwnerUserId);
      expect(cancelNotif?.type).toBe("BOOKING");
    });
  });

  describe("Domain 2: Marketplace Offer Events", () => {
    let createdOfferId: string;

    it("should create notification for seller/farmer when a buyer creates an offer", async () => {
      const offerResult = await offerService.createOffer(buyerUserId, {
        listingId,
        quantityKg: 100,
        offeredPricePerKg: 24.0,
        message: "Event test offer",
      });

      expect(offerResult).toBeDefined();
      createdOfferId = offerResult!.id;
      expect(offerResult!.id).toBeDefined();

      // Check seller (farmer) notification
      const sellerNotifs = await prisma.notification.findMany({
        where: {
          userId: farmerUserId,
          type: "MARKETPLACE",
          data: { path: ["offerId"], equals: createdOfferId },
        },
      });

      expect(sellerNotifs.length).toBeGreaterThanOrEqual(1);
      expect(sellerNotifs[0]!.title).toBe("New Offer Received");
      expect(sellerNotifs[0]!.userId).toBe(farmerUserId);
    });

    it("should create notification for buyer when seller accepts the offer", async () => {
      const accepted = await offerService.changeSellerOfferStatus(
        farmerUserId,
        createdOfferId,
        "ACCEPTED",
      );

      expect(accepted).toBeDefined();
      expect(accepted!.status).toBe("ACCEPTED");

      // Check buyer notification
      const buyerNotifs = await prisma.notification.findMany({
        where: {
          userId: buyerUserId,
          type: "MARKETPLACE",
          data: { path: ["offerId"], equals: createdOfferId },
        },
      });

      const acceptNotif = buyerNotifs.find((n) => n.title === "Offer Accepted");
      expect(acceptNotif).toBeDefined();
      expect(acceptNotif?.userId).toBe(buyerUserId);
      expect(acceptNotif?.type).toBe("MARKETPLACE");
    });
  });

  describe("Domain 3: Order Events", () => {
    let createdOrderId: string;

    it("should create notifications for both buyer and farmer when order is placed from accepted offer", async () => {
      // Find the accepted offer
      const offer = await prisma.lotOffer.findFirst({
        where: { listingId, status: "ACCEPTED" },
      });
      expect(offer).toBeDefined();

      const orderResult = await orderService.createFromOffer(buyerUserId, {
        offerId: offer!.id,
      });

      expect(orderResult).toBeDefined();
      createdOrderId = orderResult!.id;
      expect(orderResult!.id).toBeDefined();

      // Check farmer notification (New Order Received)
      const farmerNotifs = await prisma.notification.findMany({
        where: {
          userId: farmerUserId,
          type: "ORDER",
          data: { path: ["orderId"], equals: createdOrderId },
        },
      });

      expect(farmerNotifs.length).toBeGreaterThanOrEqual(1);
      expect(farmerNotifs[0]!.title).toBe("New Order Received");
      expect(farmerNotifs[0]!.userId).toBe(farmerUserId);

      // Check buyer notification (Order Created)
      const buyerNotifs = await prisma.notification.findMany({
        where: {
          userId: buyerUserId,
          type: "ORDER",
          data: { path: ["orderId"], equals: createdOrderId },
        },
      });

      expect(buyerNotifs.length).toBeGreaterThanOrEqual(1);
      expect(buyerNotifs[0]!.title).toBe("Order Created");
      expect(buyerNotifs[0]!.userId).toBe(buyerUserId);
    });

    it("should create notification for buyer when farmer confirms the order", async () => {
      const updatedOrder = await orderService.changeFarmerOrderStatus(
        farmerUserId,
        createdOrderId,
        "CONFIRMED",
      );

      expect(updatedOrder).toBeDefined();
      expect(updatedOrder!.status).toBe("CONFIRMED");

      const buyerNotifs = await prisma.notification.findMany({
        where: {
          userId: buyerUserId,
          type: "ORDER",
          data: { path: ["orderId"], equals: createdOrderId },
        },
      });

      const confirmNotif = buyerNotifs.find((n) => n.title === "Order Confirmed");
      expect(confirmNotif).toBeDefined();
      expect(confirmNotif?.userId).toBe(buyerUserId);
      expect(confirmNotif?.type).toBe("ORDER");
    });
  });

  describe("Domain 4: Payment Events", () => {
    let createdPaymentId: string;
    let currentOrderId: string;

    beforeAll(async () => {
      const order = await prisma.order.findFirst({
        where: { buyerId: buyerUserId, status: "CONFIRMED" },
      });
      expect(order).toBeDefined();
      currentOrderId = order!.id;
    });

    it("should create notification for buyer when payment is initiated", async () => {
      const paymentResult = await paymentService.createPayment(buyerUserId, {
        orderId: currentOrderId,
        type: "MARKETPLACE_ORDER",
      });

      expect(paymentResult).toBeDefined();
      createdPaymentId = paymentResult!.id;
      expect(paymentResult!.id).toBeDefined();

      const buyerNotifs = await prisma.notification.findMany({
        where: {
          userId: buyerUserId,
          type: "PAYMENT",
          data: { path: ["paymentId"], equals: createdPaymentId },
        },
      });

      expect(buyerNotifs.length).toBeGreaterThanOrEqual(1);
      expect(buyerNotifs[0]!.title).toBe("Payment Initiated");
      expect(buyerNotifs[0]!.userId).toBe(buyerUserId);
    });

    it("should create notifications for buyer and farmer when payment status transitions to SUCCESS", async () => {
      // Step 1: Transition to PROCESSING
      await paymentService.updatePaymentStatus(farmerUserId, createdPaymentId, "PROCESSING");

      // Step 2: Transition to SUCCESS
      await paymentService.updatePaymentStatus(farmerUserId, createdPaymentId, "SUCCESS");

      // Buyer receives "Payment Successful"
      const buyerNotifs = await prisma.notification.findMany({
        where: {
          userId: buyerUserId,
          type: "PAYMENT",
          data: { path: ["paymentId"], equals: createdPaymentId },
        },
      });

      const successNotif = buyerNotifs.find((n) => n.title === "Payment Successful");
      expect(successNotif).toBeDefined();
      expect(successNotif?.userId).toBe(buyerUserId);

      // Farmer receives "Payment Received"
      const farmerNotifs = await prisma.notification.findMany({
        where: {
          userId: farmerUserId,
          type: "PAYMENT",
          data: { path: ["paymentId"], equals: createdPaymentId },
        },
      });

      const receivedNotif = farmerNotifs.find((n) => n.title === "Payment Received");
      expect(receivedNotif).toBeDefined();
      expect(receivedNotif?.userId).toBe(farmerUserId);
    });
  });

  describe("Domain 5: Transport Events", () => {
    let createdTransportId: string;
    let paidOrderId: string;

    beforeAll(async () => {
      const order = await prisma.order.findFirst({
        where: { buyerId: buyerUserId },
      });
      expect(order).toBeDefined();
      paidOrderId = order!.id;
    });

    it("should create notifications for buyer and farmer when transport is booked", async () => {
      const transportResult = await transportService.createTransport(buyerUserId, {
        orderId: paidOrderId,
        pickupAddress: "123 Farm Road, District",
        deliveryAddress: "456 Market Road, City",
        quantityKg: 50,
        price: 1500,
      });

      expect(transportResult).toBeDefined();
      createdTransportId = transportResult!.id;
      expect(transportResult!.id).toBeDefined();

      // Check buyer notification
      const buyerNotifs = await prisma.notification.findMany({
        where: {
          userId: buyerUserId,
          type: "TRANSPORT",
          data: { path: ["transportId"], equals: createdTransportId },
        },
      });

      expect(buyerNotifs.length).toBeGreaterThanOrEqual(1);
      expect(buyerNotifs[0]!.title).toBe("Transport Booking Created");
      expect(buyerNotifs[0]!.userId).toBe(buyerUserId);

      // Check farmer notification
      const farmerNotifs = await prisma.notification.findMany({
        where: {
          userId: farmerUserId,
          type: "TRANSPORT",
          data: { path: ["transportId"], equals: createdTransportId },
        },
      });

      expect(farmerNotifs.length).toBeGreaterThanOrEqual(1);
      expect(farmerNotifs[0]!.title).toBe("Transport Requested");
      expect(farmerNotifs[0]!.userId).toBe(farmerUserId);
    });

    it("should create notifications for transporter and buyer when transporter is assigned", async () => {
      const assigned = await transportService.assign(
        farmerUserId,
        createdTransportId,
        transporterProfileId,
        vehicleId,
      );

      expect(assigned).toBeDefined();
      expect(assigned!.status).toBe("ASSIGNED");

      // Check transporter notification (sent to transporter User.id)
      const transporterNotifs = await prisma.notification.findMany({
        where: {
          userId: transporterUserId,
          type: "TRANSPORT",
          data: { path: ["transportId"], equals: createdTransportId },
        },
      });

      expect(transporterNotifs.length).toBeGreaterThanOrEqual(1);
      expect(transporterNotifs[0]!.title).toBe("Transport Assigned");
      expect(transporterNotifs[0]!.userId).toBe(transporterUserId);

      // Check buyer notification
      const buyerNotifs = await prisma.notification.findMany({
        where: {
          userId: buyerUserId,
          type: "TRANSPORT",
          data: { path: ["transportId"], equals: createdTransportId },
        },
      });

      const buyerAssignNotif = buyerNotifs.find((n) => n.title === "Transporter Assigned");
      expect(buyerAssignNotif).toBeDefined();
      expect(buyerAssignNotif?.userId).toBe(buyerUserId);
    });

    it("should create notifications when transporter updates status to ACCEPTED and PICKED_UP", async () => {
      // Transition to ACCEPTED -> Buyer receives "Transport Accepted"
      const accepted = await transportService.updateStatus(
        transporterUserId,
        createdTransportId,
        "ACCEPTED",
      );
      expect(accepted).toBeDefined();
      expect(accepted!.status).toBe("ACCEPTED");

      const buyerNotifs = await prisma.notification.findMany({
        where: {
          userId: buyerUserId,
          type: "TRANSPORT",
          data: { path: ["transportId"], equals: createdTransportId },
        },
      });
      const buyerAcceptedNotif = buyerNotifs.find((n) => n.title === "Transport Accepted");
      expect(buyerAcceptedNotif).toBeDefined();
      expect(buyerAcceptedNotif?.userId).toBe(buyerUserId);

      // Transition to PICKUP_STARTED
      await transportService.updateStatus(transporterUserId, createdTransportId, "PICKUP_STARTED");

      // Transition to PICKED_UP -> Both buyer and farmer receive "Goods Picked Up"
      const pickedUp = await transportService.updateStatus(
        transporterUserId,
        createdTransportId,
        "PICKED_UP",
      );
      expect(pickedUp).toBeDefined();
      expect(pickedUp!.status).toBe("PICKED_UP");

      const farmerNotifs = await prisma.notification.findMany({
        where: {
          userId: farmerUserId,
          type: "TRANSPORT",
          data: { path: ["transportId"], equals: createdTransportId },
        },
      });
      const farmerPickedUpNotif = farmerNotifs.find((n) => n.title === "Goods Picked Up");
      expect(farmerPickedUpNotif).toBeDefined();
      expect(farmerPickedUpNotif?.userId).toBe(farmerUserId);

      const buyerNotifsAfter = await prisma.notification.findMany({
        where: {
          userId: buyerUserId,
          type: "TRANSPORT",
          data: { path: ["transportId"], equals: createdTransportId },
        },
      });
      const buyerPickedUpNotif = buyerNotifsAfter.find((n) => n.title === "Goods Picked Up");
      expect(buyerPickedUpNotif).toBeDefined();
    });
  });

  describe("Failure Path: No False Notifications on Failed Operations", () => {
    it("should not create notification if booking creation fails validation or capacity", async () => {
      const notifCountBefore = await prisma.notification.count({
        where: { userId: { in: [farmerUserId, storageOwnerUserId] } },
      });

      // Attempt invalid booking: checkOut before checkIn
      await expect(
        bookingService.createBooking(farmerUserId, {
          facilityId,
          chamberId,
          produceLotId: lotId,
          cropId,
          quantityKg: 50,
          startDate: new Date(Date.now() + 172800000),
          endDate: new Date(Date.now() + 86400000), // invalid!
        }),
      ).rejects.toThrow();

      // Attempt invalid booking: excessive quantity
      await expect(
        bookingService.createBooking(farmerUserId, {
          facilityId,
          chamberId,
          produceLotId: lotId,
          cropId,
          quantityKg: 9999999, // exceeds chamber capacity!
          startDate: new Date(Date.now() + 86400000),
          endDate: new Date(Date.now() + 172800000),
        }),
      ).rejects.toThrow();

      const notifCountAfter = await prisma.notification.count({
        where: { userId: { in: [farmerUserId, storageOwnerUserId] } },
      });

      // No new notifications created on failure
      expect(notifCountAfter).toBe(notifCountBefore);
    });

    it("should not create notification if marketplace offer creation fails", async () => {
      const notifCountBefore = await prisma.notification.count({
        where: { userId: { in: [farmerUserId, buyerUserId] } },
      });

      // Seller attempts to make an offer on their own listing (forbidden)
      await expect(
        offerService.createOffer(farmerUserId, {
          listingId,
          quantityKg: 50,
          offeredPricePerKg: 20.0,
        }),
      ).rejects.toThrow("Listing owners cannot make offers on their own listing");

      // Buyer attempts offer exceeding listing quantity
      await expect(
        offerService.createOffer(buyerUserId, {
          listingId,
          quantityKg: 1000000,
          offeredPricePerKg: 20.0,
        }),
      ).rejects.toThrow("Offer quantity exceeds listing quantity");

      const notifCountAfter = await prisma.notification.count({
        where: { userId: { in: [farmerUserId, buyerUserId] } },
      });

      expect(notifCountAfter).toBe(notifCountBefore);
    });
  });

  describe("Recipient Security & Cross-User Isolation", () => {
    it("should ensure third-party user receives zero notifications from other users' activities", async () => {
      const otherUserNotifs = await prisma.notification.findMany({
        where: { userId: otherUserId },
      });

      expect(otherUserNotifs.length).toBe(0);
    });

    it("should ensure all notification recipients are determined strictly server-side", async () => {
      // Fetch all notifications created in this test run
      const allTestNotifs = await prisma.notification.findMany({
        where: {
          userId: { in: [farmerUserId, buyerUserId, storageOwnerUserId, transporterUserId] },
        },
      });

      expect(allTestNotifs.length).toBeGreaterThan(0);

      // Verify every notification userId belongs strictly to one of the authorized parties
      const validUserIds = new Set([
        farmerUserId,
        buyerUserId,
        storageOwnerUserId,
        transporterUserId,
      ]);
      for (const notif of allTestNotifs) {
        expect(validUserIds.has(notif.userId)).toBe(true);
        // Ensure profile IDs were never used as userId foreign keys
        expect(notif.userId).not.toBe(storageOwnerProfileId);
        expect(notif.userId).not.toBe(transporterProfileId);
      }
    });
  });

  describe("Duplicate Prevention & Concurrency", () => {
    it("should prevent duplicate notifications within 5-minute window for same referenceId", async () => {
      const referenceId = `dup-ref-${Date.now()}`;

      const notif1 = await notificationService.createNotification(
        {
          userId: farmerUserId,
          type: "BOOKING",
          title: "Duplicate Check Test",
          message: "Attempt 1",
        },
        { preventDuplicates: true, referenceId },
      );

      const notif2 = await notificationService.createNotification(
        {
          userId: farmerUserId,
          type: "BOOKING",
          title: "Duplicate Check Test",
          message: "Attempt 2",
        },
        { preventDuplicates: true, referenceId },
      );

      // Same notification returned
      expect(notif2.id).toBe(notif1.id);

      const count = await prisma.notification.count({
        where: {
          userId: farmerUserId,
          data: { path: ["referenceId"], equals: referenceId },
        },
      });

      expect(count).toBe(1);
    });

    it("should safely handle concurrent creation with duplicate prevention without race conditions", async () => {
      const concurrentRefId = `concurrent-ref-${Date.now()}`;

      // Dispatch 5 concurrent requests simultaneously
      const results = await Promise.all([
        notificationService.createNotification(
          {
            userId: buyerUserId,
            type: "ORDER",
            title: "Concurrent Order Test",
            message: "Concurrent attempt 1",
          },
          { preventDuplicates: true, referenceId: concurrentRefId },
        ),
        notificationService.createNotification(
          {
            userId: buyerUserId,
            type: "ORDER",
            title: "Concurrent Order Test",
            message: "Concurrent attempt 2",
          },
          { preventDuplicates: true, referenceId: concurrentRefId },
        ),
        notificationService.createNotification(
          {
            userId: buyerUserId,
            type: "ORDER",
            title: "Concurrent Order Test",
            message: "Concurrent attempt 3",
          },
          { preventDuplicates: true, referenceId: concurrentRefId },
        ),
        notificationService.createNotification(
          {
            userId: buyerUserId,
            type: "ORDER",
            title: "Concurrent Order Test",
            message: "Concurrent attempt 4",
          },
          { preventDuplicates: true, referenceId: concurrentRefId },
        ),
        notificationService.createNotification(
          {
            userId: buyerUserId,
            type: "ORDER",
            title: "Concurrent Order Test",
            message: "Concurrent attempt 5",
          },
          { preventDuplicates: true, referenceId: concurrentRefId },
        ),
      ]);

      // All 5 returned notifications must have identical ID
      const firstId = results[0].id;
      for (const res of results) {
        expect(res.id).toBe(firstId);
      }

      // Exactly 1 record created in database
      const count = await prisma.notification.count({
        where: {
          userId: buyerUserId,
          data: { path: ["referenceId"], equals: concurrentRefId },
        },
      });

      expect(count).toBe(1);
    });
  });
});
