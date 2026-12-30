import path from "node:path";
import { type AddressInfo } from "node:net";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { app } from "../src/app";
import { signAccessToken } from "../src/common/utils/jwt";
import { geoapifyService } from "../src/modules/transport/geoapify.service";

jest.setTimeout(30000);

type JsonResponse = {
  success: boolean;
  data?: any;
  error?: { code?: string; message?: string };
};

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const farmerId = `smart-rate-farmer-${suffix}`;
const otherFarmerId = `smart-rate-other-${suffix}`;
const buyerId = `smart-rate-buyer-${suffix}`;
const ownerUserId = `smart-rate-owner-${suffix}`;
const ownerId = `smart-rate-owner-profile-${suffix}`;
let cropId = "";
let storageTypeId = "";
let farmId = "";
let lotId = "";
let facilityId = "";
let rateCardId = "";
let server: ReturnType<typeof app.listen>;

async function postAnalysis(
  payload: Record<string, unknown>,
  token?: string,
): Promise<{ status: number; body: JsonResponse }> {
  const address = server.address() as AddressInfo;
  const response = await fetch(
    `http://127.0.0.1:${address.port}/api/v1/farmer/smart-rate/analyze`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    },
  );
  return { status: response.status, body: (await response.json()) as JsonResponse };
}

async function discoverStorageFacilities(cropId: string): Promise<JsonResponse> {
  const address = server.address() as AddressInfo;
  const response = await fetch(
    `http://127.0.0.1:${address.port}/api/v1/storage/facilities?cropId=${encodeURIComponent(cropId)}&page=1&pageSize=20`,
  );
  return (await response.json()) as JsonResponse;
}

beforeAll(async () => {
  server = app.listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  jest.spyOn(geoapifyService, "getCoordinates").mockResolvedValue({ lat: 19.076, lng: 72.8777 });
  jest.spyOn(geoapifyService, "getDistance").mockResolvedValue(45);

  const crop = await prisma.crop.create({
    data: { name: `E2E Potato ${suffix}`, slug: `e2e-potato-${suffix}` },
  });
  cropId = crop.id;
  const storageType = await prisma.storageType.create({
    data: { name: `E2E Cold Store ${suffix}`, slug: `e2e-cold-store-${suffix}` },
  });
  storageTypeId = storageType.id;

  await prisma.user.createMany({
    data: [
      { id: farmerId, name: "Smart Rate Farmer", role: "FARMER" },
      { id: otherFarmerId, name: "Other Farmer", role: "FARMER" },
      { id: buyerId, name: "Smart Rate Buyer", role: "BUYER" },
      { id: ownerUserId, name: "Smart Rate Storage Owner", role: "STORAGE_OWNER" },
    ],
  });
  await prisma.userRoleAssignment.createMany({
    data: [
      { userId: farmerId, role: "FARMER", isPrimary: true },
      { userId: otherFarmerId, role: "FARMER", isPrimary: true },
      { userId: buyerId, role: "BUYER", isPrimary: true },
      { userId: ownerUserId, role: "STORAGE_OWNER", isPrimary: true },
    ],
  });
  await prisma.storageOwner.create({ data: { id: ownerId, userId: ownerUserId } });
  await prisma.storageCropCompatibility.create({ data: { storageTypeId, cropId } });
  const farm = await prisma.farm.create({
    data: {
      farmerId,
      name: "E2E Farm",
      village: "Nashik",
      district: "Nashik",
      state: "Maharashtra",
      pincode: "422001",
    },
  });
  farmId = farm.id;
  const lot = await prisma.produceLot.create({
    data: {
      lotNumber: `E2E-${suffix}`,
      farmerId,
      cropId,
      farmId,
      originalQuantityKg: "25.500",
      currentQuantityKg: "25.500",
    },
  });
  lotId = lot.id;

  const facility = await prisma.storageFacility.create({
    data: {
      ownerId,
      storageTypeId,
      name: `E2E Nashik Store ${suffix}`,
      address: "Pune, Maharashtra, India",
      district: "Pune",
      state: "Maharashtra",
      status: "ACTIVE",
      verificationStatus: "VERIFIED",
      totalCapacityKg: "5000.000",
      availableCapacityKg: "4500.000",
    },
  });
  facilityId = facility.id;
  await prisma.storagePrice.create({
    data: {
      facilityId,
      unit: "PER_KG_PER_DAY",
      price: "0.10",
      effectiveFrom: new Date(Date.now() - 86_400_000),
      isActive: true,
    },
  });
  const card = await prisma.transportRateCard.create({
    data: {
      vehicleType: "Truck",
      baseFare: "50.00",
      ratePerKm: "2.00",
      perKgRate: "0.10",
      minCharge: "100.00",
      effectiveFrom: new Date(Date.now() - 86_400_000),
      isActive: true,
    },
  });
  rateCardId = card.id;

  await prisma.marketPrice.createMany({
    data: [1, 2, 3, 4, 5, 6].map((daysAgo, index) => ({
      cropId,
      varietyId: null,
      marketName: "Nashik E2E Market",
      district: "Nashik",
      state: "Maharashtra",
      modalPrice: new Prisma.Decimal(String(1200 + index * 10)),
      priceDate: new Date(Date.now() - daysAgo * 86_400_000),
      source: "AGMARKNET",
      isGovernmentData: true,
    })),
  });
});

afterAll(async () => {
  if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
  jest.restoreAllMocks();
  await prisma.marketPrice.deleteMany({ where: { cropId } });
  await prisma.transportRateCard.deleteMany({ where: { id: rateCardId } });
  if (facilityId) {
    await prisma.storagePrice.deleteMany({ where: { facilityId } });
    await prisma.storageFacility.deleteMany({ where: { id: facilityId } });
  }
  if (lotId) await prisma.produceLot.deleteMany({ where: { id: lotId } });
  if (farmId) await prisma.farm.deleteMany({ where: { id: farmId } });
  if (storageTypeId) {
    await prisma.storageCropCompatibility.deleteMany({ where: { storageTypeId } });
    await prisma.storageType.deleteMany({ where: { id: storageTypeId } });
  }
  if (cropId) await prisma.crop.deleteMany({ where: { id: cropId } });
  await prisma.storageOwner.deleteMany({ where: { id: ownerId } });
  await prisma.user.deleteMany({
    where: { id: { in: [farmerId, otherFarmerId, buyerId, ownerUserId] } },
  });
});

describe("Smart Rate HTTP E2E with real PostgreSQL and deterministic routing", () => {
  it("runs owned produce through market, storage, transport, forecast, and decision", async () => {
    const token = signAccessToken({ sub: farmerId, role: "FARMER" });
    const discovery = await discoverStorageFacilities(cropId);
    expect(discovery.success).toBe(true);
    const discoveredFacilities = discovery.data.items as Array<{ id: string; name: string }>;
    const selectedFacility = discoveredFacilities.find((item) => item.id === facilityId);
    expect(selectedFacility).toBeDefined();

    const response = await postAnalysis(
      { lotId, durationDays: 3, storageFacilityId: selectedFacility!.id },
      token,
    );

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.lotId).toBe(lotId);
    expect(response.body.data.sellNow).toMatchObject({
      status: "AVAILABLE",
      marketPricePerQuintal: expect.any(String),
      marketPricePerKg: expect.any(String),
      currentGrossValue: expect.any(String),
      currentNetRealization: expect.any(String),
    });
    expect(response.body.data.storeOption).toMatchObject({
      status: "ESTIMATED",
      futurePriceRangePerKg: { low: expect.any(String), high: expect.any(String) },
      futureNetRealizationRange: { low: expect.any(String), high: expect.any(String) },
      storageCost: { status: "AVAILABLE", value: expect.any(String) },
      transportCost: {
        status: "AVAILABLE",
        value: expect.any(String),
        distanceKm: expect.any(String),
      },
      selectedFacility: {
        id: facilityId,
        name: expect.stringContaining("E2E Nashik Store"),
        cropCompatibility: "COMPATIBLE",
      },
      capacityAvailability: {
        status: "AVAILABLE",
        availableCapacityKg: expect.any(String),
      },
    });
    expect(response.body.data.storeOption.priceForecast.status).toBe("ESTIMATED");
    expect(response.body.data.storeOption.expectedLoss.assumption).toContain(
      "not a scientific guarantee",
    );
    const { sellNow, storeOption } = response.body.data;
    expect(sellNow.marketPricePerKg).toMatch(/^\d+\.\d{5}$/);
    expect(sellNow.currentGrossValue).toMatch(/^\d+\.\d{2}$/);
    expect(sellNow.currentNetRealization).toMatch(/^\d+\.\d{2}$/);
    expect(storeOption.storageCost.value).toMatch(/^\d+\.\d{2}$/);
    expect(storeOption.transportCost.value).toMatch(/^\d+\.\d{2}$/);
    expect(Number(storeOption.transportCost.distanceKm)).toBeGreaterThan(0);
    expect(Number(storeOption.futurePriceRangePerKg.low)).toBeLessThanOrEqual(
      Number(storeOption.futurePriceRangePerKg.high),
    );
    expect(Number(storeOption.futureNetRealizationRange.low)).toBeLessThanOrEqual(
      Number(storeOption.futureNetRealizationRange.high),
    );
    expect(Number(storeOption.storageCost.value)).toBeGreaterThanOrEqual(0);
    expect(Number(storeOption.transportCost.value)).toBeGreaterThanOrEqual(0);
    expect(Number(storeOption.expectedLoss.lossFraction)).toBeGreaterThanOrEqual(0);
    expect(Number(storeOption.expectedLoss.lossFraction)).toBeLessThanOrEqual(1);
    expect(response.body.data.decision.recommendation).toMatch(
      /^(SELL_NOW|STORE_MAY_BE_BETTER|TOO_CLOSE_TO_CALL|INSUFFICIENT_DATA)$/,
    );
    expect(response.body.data.decision.reasoning.length).toBeGreaterThan(0);
    expect(JSON.stringify(response.body.data)).not.toContain("private-phone");
  });

  it("rejects unauthenticated, wrong-role, foreign-lot, and malformed-ID requests", async () => {
    const payload = { lotId, durationDays: 3, storageFacilityId: facilityId };
    const noToken = await postAnalysis(payload);
    expect(noToken.status).toBe(401);

    const buyerToken = signAccessToken({ sub: buyerId, role: "BUYER" });
    const wrongRole = await postAnalysis(payload, buyerToken);
    expect(wrongRole.status).toBe(403);

    const otherFarmerToken = signAccessToken({ sub: otherFarmerId, role: "FARMER" });
    const foreignLot = await postAnalysis(payload, otherFarmerToken);
    expect(foreignLot.status).toBe(404);
    expect(JSON.stringify(foreignLot.body)).not.toContain("E2E Nashik Store");

    const farmerToken = signAccessToken({ sub: farmerId, role: "FARMER" });
    const malformed = await postAnalysis({ lotId: "not-a-cuid", durationDays: 3 }, farmerToken);
    expect([400, 422]).toContain(malformed.status);
  });
});
