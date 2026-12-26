import path from "node:path";

import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { prisma } from "../src/lib/prisma";
import { storageService } from "../src/modules/storage/storage.service";

describe("REAL DATABASE STORAGE DISCOVERY", () => {
  it("filters active facilities and returns public detail relationships", async () => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const ownerUserId = `storage-discovery-owner-${suffix}`;
    const ownerId = `storage-discovery-profile-${suffix}`;
    const storageTypeId = `storage-discovery-type-${suffix}`;
    const cropId = `storage-discovery-crop-${suffix}`;
    const facilityId = `storage-discovery-facility-${suffix}`;
    const chamberId = `storage-discovery-chamber-${suffix}`;
    const priceId = `storage-discovery-price-${suffix}`;
    const featureId = `storage-discovery-feature-${suffix}`;

    try {
      await prisma.user.create({
        data: { id: ownerUserId, name: "Discovery Owner", role: "STORAGE_OWNER" },
      });
      await prisma.storageOwner.create({ data: { id: ownerId, userId: ownerUserId } });
      await prisma.storageType.create({
        data: { id: storageTypeId, name: "Discovery Cold", slug: storageTypeId },
      });
      await prisma.crop.create({ data: { id: cropId, name: "Discovery Crop", slug: cropId } });
      await prisma.storageCropCompatibility.create({ data: { storageTypeId, cropId } });
      await prisma.storageFeature.create({
        data: { id: featureId, name: "Discovery Feature", slug: featureId },
      });
      await prisma.storageFacility.create({
        data: {
          id: facilityId,
          ownerId,
          storageTypeId,
          name: "Discovery Facility",
          address: "Public Address",
          district: "Public District",
          state: "Public State",
          phone: "private-phone",
          totalCapacityKg: 100,
          availableCapacityKg: 100,
        },
      });
      await prisma.storageFacilityFeature.create({ data: { facilityId, featureId } });
      await prisma.storageChamber.create({
        data: { id: chamberId, facilityId, name: "Public Chamber", capacityKg: 100 },
      });
      await prisma.storagePrice.create({
        data: { id: priceId, facilityId, unit: "PER_KG_PER_DAY", price: 1 },
      });

      const list = await storageService.listPublicFacilities({ page: 1, pageSize: 10, cropId });
      expect(list.items).toHaveLength(1);
      expect(list.items[0]).not.toHaveProperty("ownerId");
      expect(list.items[0]).not.toHaveProperty("phone");

      const detail = await storageService.getPublicFacility(facilityId);
      expect(detail).not.toHaveProperty("ownerId");
      expect(detail).not.toHaveProperty("phone");
      expect(detail?.chambers[0]?.id).toBe(chamberId);
      expect(detail?.storageType?.cropCompatibility[0]?.crop.id).toBe(cropId);
      expect(detail?.prices[0]?.id).toBe(priceId);
    } finally {
      await prisma.storagePrice.deleteMany({ where: { id: priceId } });
      await prisma.storageChamber.deleteMany({ where: { id: chamberId } });
      await prisma.storageFacilityFeature.deleteMany({ where: { facilityId } });
      await prisma.storageFacility.deleteMany({ where: { id: facilityId } });
      await prisma.storageCropCompatibility.deleteMany({ where: { storageTypeId } });
      await prisma.storageFeature.deleteMany({ where: { id: featureId } });
      await prisma.crop.deleteMany({ where: { id: cropId } });
      await prisma.storageType.deleteMany({ where: { id: storageTypeId } });
      await prisma.storageOwner.deleteMany({ where: { id: ownerId } });
      await prisma.user.deleteMany({ where: { id: ownerUserId } });
    }
  });
});
