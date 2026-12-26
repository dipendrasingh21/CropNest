import path from "node:path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { farmerService } from "../src/modules/farmers/farmer.service";
import { storageService } from "../src/modules/storage/storage.service";
import { bookingService } from "../src/modules/bookings/booking.service";
import { marketplaceService } from "../src/modules/marketplace/marketplace.service";
import { offerService } from "../src/modules/marketplace/offer.service";
import { orderService } from "../src/modules/orders/order.service";
import { paymentService } from "../src/modules/payments/payment.service";
import { transportService } from "../src/modules/transport/transport.service";
import { notificationService } from "../src/modules/notifications/notification.service";
import { analyticsService } from "../src/modules/analytics/analytics.service";

describe("END-TO-END BUSINESS WORKFLOW (Cross-Domain Integration)", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  // Test User IDs
  const farmerUserId = `e2e-farmer-u-${suffix}`;
  const buyerUserId = `e2e-buyer-u-${suffix}`;
  const ownerUserId = `e2e-owner-u-${suffix}`;
  const transporterUserId = `e2e-transporter-u-${suffix}`;
  const adminUserId = `e2e-admin-u-${suffix}`;

  // Domain Entity IDs
  const cropId = `e2e-crop-${suffix}`;
  const storageTypeId = `e2e-stype-${suffix}`;
  const ownerRecordId = `e2e-owner-r-${suffix}`;
  const transporterProfileId = `e2e-transp-p-${suffix}`;
  const vehicleId = `e2e-veh-${suffix}`;

  // State populated during execution
  let farmId: string;
  let plotId: string;
  let lotId: string;
  let facilityId: string;
  let chamberId: string;
  let bookingId: string;
  let listingId: string;
  let offerId: string;
  let orderId: string;
  let paymentId: string;
  let transportId: string;

  beforeAll(async () => {
    // 1. Provision Users across all platform roles
    await prisma.user.createMany({
      data: [
        {
          id: farmerUserId,
          email: `farmer-${suffix}@example.com`,
          name: "E2E Farmer",
          role: "FARMER",
        },
        { id: buyerUserId, email: `buyer-${suffix}@example.com`, name: "E2E Buyer", role: "BUYER" },
        {
          id: ownerUserId,
          email: `owner-${suffix}@example.com`,
          name: "E2E Storage Owner",
          role: "STORAGE_OWNER",
        },
        {
          id: transporterUserId,
          email: `transporter-${suffix}@example.com`,
          name: "E2E Transporter",
          role: "TRANSPORTER",
        },
        { id: adminUserId, email: `admin-${suffix}@example.com`, name: "E2E Admin", role: "ADMIN" },
      ],
    });

    // 2. Provision Profiles & References
    await prisma.farmerProfile.create({
      data: { id: farmerUserId, userId: farmerUserId, preferredLanguage: "en" },
    });
    await prisma.buyerProfile.create({
      data: { id: buyerUserId, userId: buyerUserId },
    });
    await prisma.storageOwner.create({
      data: { id: ownerRecordId, userId: ownerUserId },
    });
    await prisma.transporter.create({
      data: {
        id: transporterProfileId,
        userId: transporterUserId,
        companyName: `Speedy Transports ${suffix}`,
      },
    });
    await prisma.transportVehicle.create({
      data: {
        id: vehicleId,
        transporterId: transporterProfileId,
        vehicleNumber: `MH-${suffix.toUpperCase()}`,
        vehicleType: "TRUCK_REFRIGERATED",
        capacityKg: 5000,
      },
    });

    // 3. Catalog Data: Crop & StorageType
    await prisma.crop.create({
      data: { id: cropId, name: "Premium Apple", slug: `apple-${suffix}` },
    });
    await prisma.storageType.create({
      data: {
        id: storageTypeId,
        name: "Controlled Atmosphere Cold Store",
        slug: `ca-store-${suffix}`,
      },
    });
  });

  afterAll(async () => {
    // Teardown in reverse dependency order to keep PostgreSQL clean
    try {
      await prisma.notification.deleteMany({
        where: {
          userId: { in: [farmerUserId, buyerUserId, ownerUserId, transporterUserId, adminUserId] },
        },
      });
      if (transportId) await prisma.transportBooking.deleteMany({ where: { id: transportId } });
      if (orderId) await prisma.transportBooking.deleteMany({ where: { orderId } });
      if (paymentId) await prisma.payment.deleteMany({ where: { id: paymentId } });
      await prisma.payment.deleteMany({ where: { userId: buyerUserId } });
      if (orderId) {
        await prisma.orderItem.deleteMany({ where: { orderId } });
        await prisma.order.deleteMany({ where: { id: orderId } });
      }
      await prisma.orderItem.deleteMany({ where: { order: { buyerId: buyerUserId } } });
      await prisma.order.deleteMany({ where: { buyerId: buyerUserId } });
      if (offerId) await prisma.lotOffer.deleteMany({ where: { id: offerId } });
      await prisma.lotOffer.deleteMany({ where: { buyerId: buyerUserId } });
      if (listingId) await prisma.lotListing.deleteMany({ where: { id: listingId } });
      await prisma.lotListing.deleteMany({ where: { farmerId: farmerUserId } });
      // produceLot MUST be deleted before storageBooking and crop due to FK relations
      if (lotId) await prisma.produceLot.deleteMany({ where: { id: lotId } });
      await prisma.produceLot.deleteMany({ where: { farmerId: farmerUserId } });
      if (bookingId) await prisma.storageBooking.deleteMany({ where: { id: bookingId } });
      await prisma.storageBooking.deleteMany({ where: { farmerId: farmerUserId } });
      if (facilityId) {
        await prisma.storageChamber.deleteMany({ where: { facilityId } });
        await prisma.storagePrice.deleteMany({ where: { facilityId } });
        await prisma.storageFacility.deleteMany({ where: { id: facilityId } });
      }
      if (plotId) await prisma.farmPlot.deleteMany({ where: { id: plotId } });
      if (farmId) {
        await prisma.farmPlot.deleteMany({ where: { farmId } });
        await prisma.farm.deleteMany({ where: { id: farmId } });
      }
      await prisma.transportVehicle.deleteMany({ where: { id: vehicleId } });
      await prisma.transporter.deleteMany({ where: { id: transporterProfileId } });
      await prisma.storageOwner.deleteMany({ where: { id: ownerRecordId } });
      await prisma.buyerProfile.deleteMany({ where: { id: buyerUserId } });
      await prisma.farmerProfile.deleteMany({ where: { id: farmerUserId } });
      await prisma.storageType.deleteMany({ where: { id: storageTypeId } });
      await prisma.cropVariety.deleteMany({ where: { cropId } });
      await prisma.crop.deleteMany({ where: { id: cropId } });
      await prisma.user.deleteMany({
        where: {
          id: { in: [farmerUserId, buyerUserId, ownerUserId, transporterUserId, adminUserId] },
        },
      });
    } catch {
      // Best-effort cleanup
    }
  });

  it("Step 1: Farmer registers Farm, Plot, and harvests Produce Lot", async () => {
    // Create Farm
    const farm = await farmerService.createFarm(farmerUserId, {
      name: "Valley Orchards",
      totalArea: 25,
      areaUnit: "acre",
    });
    expect(farm).toBeDefined();
    expect(farm?.name).toBe("Valley Orchards");
    farmId = farm!.id;

    // Create Plot
    const plot = await farmerService.createPlot(farmerUserId, farmId, {
      name: "North Plot",
      area: 10,
      areaUnit: "acre",
    });
    expect(plot).toBeDefined();
    plotId = plot!.id;

    // Create Produce Lot
    const lot = await farmerService.createProduceLot(farmerUserId, {
      farmId,
      cropId,
      originalQuantityKg: 1000,
    });
    expect(lot).toBeDefined();
    expect(Number(lot!.originalQuantityKg)).toBe(1000);
    expect(lot!.farmerId).toBe(farmerUserId);
    lotId = lot!.id;
  });

  it("Step 2: Storage Owner creates Facility, Chamber, and Pricing Unit", async () => {
    // Create Facility
    const facility = await storageService.createOwnerFacility(ownerUserId, {
      name: "Himachal Cold Chain Hub",
      address: "Highway 22",
      district: "Shimla",
      state: "Himachal Pradesh",
      storageTypeId,
      totalCapacityKg: 5000,
    });
    expect(facility).toBeDefined();
    facilityId = facility!.id;

    // Create Chamber
    const chamber = await storageService.createOwnerChamber(ownerUserId, facilityId, {
      name: "Chamber Alpha",
      capacityKg: 5000,
      temperatureMin: 0,
      temperatureMax: 4,
      humidityMin: 90,
      humidityMax: 95,
    });
    expect(chamber).toBeDefined();
    chamberId = chamber!.id;

    // Create Pricing unit
    const pricing = await storageService.createFacilityPrice(ownerUserId, facilityId, {
      name: "Standard Monthly Rate",
      unit: "PER_KG_PER_MONTH",
      price: 2.0,
      effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
      isActive: true,
    });
    expect(pricing).toBeDefined();
    expect(Number(pricing!.price)).toBe(2.0);
  });

  it("Step 3: Farmer books storage and Storage Owner confirms the booking", async () => {
    // Farmer creates booking for 500 kg
    const booking = await bookingService.createBooking(farmerUserId, {
      facilityId,
      chamberId,
      produceLotId: lotId,
      cropId,
      quantityKg: 500,
      startDate: new Date("2026-10-01T00:00:00.000Z"),
      endDate: new Date("2026-11-01T00:00:00.000Z"),
    });
    expect(booking).toBeDefined();
    expect(booking.status).toBe("PENDING");
    expect(Number(booking.quantityKg)).toBe(500);
    bookingId = booking.id;

    // Storage Owner confirms booking
    const confirmed = await bookingService.updateOwnerBookingStatus(
      ownerUserId,
      bookingId,
      "CONFIRMED",
    );
    expect(confirmed.status).toBe("CONFIRMED");

    // Farmer deposits and stores the lot into the facility
    await farmerService.changeProduceLotStatus(farmerUserId, lotId, { status: "DEPOSITED" });
    const storedLot = await farmerService.changeProduceLotStatus(farmerUserId, lotId, {
      status: "STORED",
    });
    expect(storedLot.status).toBe("STORED");
  });

  it("Step 4: Farmer lists produce on Marketplace, Buyer makes Offer, Farmer accepts", async () => {
    // Farmer lists 300 kg at ₹40/kg
    const draftListing = await marketplaceService.createListing(farmerUserId, {
      produceLotId: lotId,
      quantityKg: 300,
      pricePerKg: 40,
    });
    expect(draftListing).toBeDefined();
    expect(draftListing!.status).toBe("DRAFT");

    // Farmer publishes listing to ACTIVE
    const listing = await marketplaceService.changeStatus(farmerUserId, draftListing!.id, "ACTIVE");
    expect(listing).toBeDefined();
    expect(listing!.status).toBe("ACTIVE");
    expect(Number(listing!.pricePerKg)).toBe(40);
    listingId = listing!.id;

    // Buyer makes offer for 200 kg at ₹35/kg
    const offer = await offerService.createOffer(buyerUserId, {
      listingId,
      quantityKg: 200,
      offeredPricePerKg: 35,
      message: "Ready for immediate procurement",
    });
    expect(offer).toBeDefined();
    expect(offer!.status).toBe("PENDING");
    expect(Number(offer!.quantityKg)).toBe(200);
    expect(Number(offer!.offeredPricePerKg)).toBe(35);
    offerId = offer!.id;

    // Farmer accepts offer
    const acceptedOffer = await offerService.changeSellerOfferStatus(
      farmerUserId,
      offerId,
      "ACCEPTED",
    );
    expect(acceptedOffer).toBeDefined();
    expect(acceptedOffer!.status).toBe("ACCEPTED");
  });

  it("Step 5: Buyer creates Order from Accepted Offer with server-derived pricing", async () => {
    // Order creation: subtotal must be exactly 200 kg * ₹35/kg = ₹7,000.00
    const order = await orderService.createFromOffer(buyerUserId, { offerId });
    expect(order).toBeDefined();
    expect(order!.status).toBe("PENDING");
    expect(Number(order!.subtotal)).toBe(7000);
    expect(Number(order!.totalAmount)).toBe(7000);
    expect(Number(order!.quantityKg)).toBe(200);
    orderId = order!.id;

    // Farmer confirms order
    const confirmedOrder = await orderService.changeFarmerOrderStatus(
      farmerUserId,
      orderId,
      "CONFIRMED",
    );
    expect(confirmedOrder).toBeDefined();
    expect(confirmedOrder!.status).toBe("CONFIRMED");
  });

  it("Step 6: Buyer initiates Payment, Payment settles successfully", async () => {
    // Create payment: amount is server-derived from order total (₹7,000.00)
    const payment = await paymentService.createPayment(buyerUserId, {
      orderId,
      type: "MARKETPLACE_ORDER",
    });
    expect(payment).toBeDefined();
    expect(payment!.status).toBe("PENDING");
    expect(Number(payment!.amount)).toBe(7000);
    paymentId = payment!.id;

    // Transition payment: PENDING -> PROCESSING -> SUCCESS
    await paymentService.updatePaymentStatus(farmerUserId, paymentId, "PROCESSING");
    const settledPayment = await paymentService.updatePaymentStatus(
      farmerUserId,
      paymentId,
      "SUCCESS",
    );
    expect(settledPayment).toBeDefined();
    expect(settledPayment!.status).toBe("SUCCESS");

    // Order status moves to PROCESSING and then COMPLETED
    await orderService.changeFarmerOrderStatus(farmerUserId, orderId, "PROCESSING");
    const completedOrder = await orderService.changeFarmerOrderStatus(
      farmerUserId,
      orderId,
      "COMPLETED",
    );
    expect(completedOrder).toBeDefined();
    expect(completedOrder!.status).toBe("COMPLETED");
  });

  it("Step 7: Transport Booking created for paid order, assigned to Transporter, and delivered", async () => {
    // Buyer creates transport booking for 200 kg
    const transport = await transportService.createTransport(buyerUserId, {
      orderId,
      quantityKg: 200,
      pickupAddress: "Himachal Cold Chain Hub, Chamber Alpha, Shimla",
      deliveryAddress: "Buyer Distribution Center, Delhi Wholesale Mandi",
      price: 1500,
    });
    expect(transport).toBeDefined();
    expect(transport!.status).toBe("PENDING");
    expect(Number(transport!.quantityKg)).toBe(200);
    transportId = transport!.id;

    // Farmer assigns transporter
    const assigned = await transportService.assign(
      farmerUserId,
      transportId,
      transporterProfileId,
      vehicleId,
    );
    expect(assigned).toBeDefined();
    expect(assigned!.status).toBe("ASSIGNED");
    expect(assigned!.transporter?.id).toBe(transporterProfileId);

    // Transporter transitions through the delivery lifecycle
    await transportService.updateStatus(transporterUserId, transportId, "ACCEPTED");
    await transportService.updateStatus(transporterUserId, transportId, "PICKUP_STARTED");
    await transportService.updateStatus(transporterUserId, transportId, "PICKED_UP");
    await transportService.updateStatus(transporterUserId, transportId, "IN_TRANSIT");
    await expect(
      transportService.updateStatus(transporterUserId, transportId, "DELIVERED"),
    ).rejects.toMatchObject({ code: "DELIVERY_PROOF_REQUIRED" });
    await prisma.transportBooking.update({
      where: { id: transportId },
      data: {
        proofOfDeliveryTimestamp: new Date(),
        proofOfDeliveryLatitude: 28.6139,
        proofOfDeliveryLongitude: 77.209,
      },
    });
    const delivered = await transportService.updateStatus(
      transporterUserId,
      transportId,
      "DELIVERED",
    );
    expect(delivered).toBeDefined();
    expect(delivered!.status).toBe("DELIVERED");
  });

  it("Step 8: Event Notifications were recorded for all participating stakeholders", async () => {
    // Check Farmer notifications: booking confirmed, marketplace offer, payment received
    const farmerNotifications = await notificationService.listNotifications(farmerUserId);
    expect(farmerNotifications.notifications.length).toBeGreaterThan(0);
    const farmerTypes = farmerNotifications.notifications.map((n) => n.type);
    expect(farmerTypes).toContain("BOOKING");
    expect(farmerTypes).toContain("MARKETPLACE");

    // Check Buyer notifications: marketplace offer accepted, order confirmed, payment successful, transport delivered
    const buyerNotifications = await notificationService.listNotifications(buyerUserId);
    expect(buyerNotifications.notifications.length).toBeGreaterThan(0);
    const buyerTypes = buyerNotifications.notifications.map((n) => n.type);
    expect(buyerTypes).toContain("MARKETPLACE");
    expect(buyerTypes).toContain("ORDER");
    expect(buyerTypes).toContain("TRANSPORT");

    // Check Storage Owner notifications: booking requested
    const ownerNotifications = await notificationService.listNotifications(ownerUserId);
    expect(ownerNotifications.notifications.length).toBeGreaterThan(0);
    expect(ownerNotifications.notifications.some((n) => n.type === "BOOKING")).toBe(true);

    // Check Transporter notifications: transport assigned
    const transporterNotifications = await notificationService.listNotifications(transporterUserId);
    expect(transporterNotifications.notifications.length).toBeGreaterThan(0);
    expect(transporterNotifications.notifications.some((n) => n.type === "TRANSPORT")).toBe(true);
  });

  it("Step 9: Analytics accurately reflects real transactional activity across all scopes", async () => {
    // 1. Farmer Analytics
    const farmerAnalytics = await analyticsService.getFarmerAnalytics(farmerUserId, "FARMER", {});
    expect(farmerAnalytics.produce.totalLots).toBeGreaterThanOrEqual(1);
    expect(farmerAnalytics.produce.storedKg).toBeGreaterThanOrEqual(500);
    expect(farmerAnalytics.storage.activeBookings).toBeGreaterThanOrEqual(1);
    expect(farmerAnalytics.storage.totalBookedKg).toBeGreaterThanOrEqual(500);
    expect(farmerAnalytics.sales.completedOrders).toBeGreaterThanOrEqual(1);
    expect(farmerAnalytics.sales.grossRevenue).toBe("7000.00");
    expect(farmerAnalytics.sales.totalSoldKg).toBe(200);
    expect(farmerAnalytics.sales.avgPricePerKg).toBe("35.00");

    // 2. Storage Owner Analytics
    const ownerAnalytics = await analyticsService.getStorageOwnerAnalytics(
      ownerUserId,
      "STORAGE_OWNER",
      {
        facilityId,
      },
    );
    expect(ownerAnalytics.facilities.totalCapacityKg).toBe(5000);
    expect(ownerAnalytics.facilities.totalChambers).toBe(1);
    expect(ownerAnalytics.bookings.activeBookings).toBe(1);

    // 3. Platform Analytics (ADMIN only)
    const platformAnalytics = await analyticsService.getPlatformAnalytics("ADMIN", {});
    expect(Number(platformAnalytics.marketplace.platformGmv)).toBeGreaterThanOrEqual(7000);
    expect(platformAnalytics.marketplace.completedOrders).toBeGreaterThanOrEqual(1);
    expect(platformAnalytics.users.totalUsers).toBeGreaterThanOrEqual(5);
  });
});
