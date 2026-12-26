import { Prisma } from "@prisma/client";
import type {
  CreateStorageChamberRequest,
  CreateStorageFacilityRequest,
  CreateStoragePriceRequest,
  UpdateStorageChamberRequest,
  UpdateStorageFacilityRequest,
  UpdateStoragePriceRequest,
} from "@scs/shared-types";
import { prisma } from "../../lib/prisma";

const facilityInclude = {
  storageType: true,
  chambers: true,
  features: { include: { feature: true } },
  prices: { where: { isActive: true }, orderBy: { effectiveFrom: "asc" as const } },
} satisfies Prisma.StorageFacilityInclude;

const facilityDetailInclude = {
  storageType: {
    include: {
      cropCompatibility: {
        include: { crop: true },
        orderBy: { crop: { name: "asc" } },
      },
    },
  },
  chambers: { orderBy: { createdAt: "asc" } },
  features: { include: { feature: true }, orderBy: { feature: { name: "asc" } } },
  prices: { where: { isActive: true }, orderBy: { effectiveFrom: "asc" } },
} satisfies Prisma.StorageFacilityInclude;

export const storageRepository = {
  async findOwnerByUserId(userId: string) {
    return prisma.storageOwner.findUnique({ where: { userId } });
  },

  async listStorageTypes() {
    return prisma.storageType.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
  },

  async findStorageType(storageTypeId: string) {
    return prisma.storageType.findUnique({ where: { id: storageTypeId, isActive: true } });
  },

  async listFeatures() {
    return prisma.storageFeature.findMany({ orderBy: { name: "asc" } });
  },

  async uniqueFeatureIds(featureIds: string[]) {
    return prisma.storageFeature.findMany({ where: { id: { in: featureIds } } });
  },

  async findFacilityById(facilityId: string) {
    return prisma.storageFacility.findUnique({
      where: { id: facilityId },
      include: facilityDetailInclude,
    });
  },

  async findOwnerFacility(userId: string, facilityId: string) {
    return prisma.storageFacility.findFirst({
      where: { id: facilityId, owner: { userId } },
      include: facilityDetailInclude,
    });
  },

  async listOwnerFacilities(userId: string) {
    return prisma.storageFacility.findMany({
      where: { owner: { userId } },
      include: facilityInclude,
      orderBy: { createdAt: "desc" },
    });
  },

  async createFacility(ownerId: string, data: CreateStorageFacilityRequest) {
    return prisma.storageFacility.create({
      data: {
        ownerId,
        ...data,
      },
      include: facilityDetailInclude,
    });
  },

  async updateFacility(ownerId: string, facilityId: string, data: UpdateStorageFacilityRequest) {
    return prisma.storageFacility.updateMany({
      where: { id: facilityId, ownerId },
      data,
    });
  },

  async listFacilities(where: Prisma.StorageFacilityWhereInput = {}, page = 1, pageSize = 20) {
    const [items, total] = await Promise.all([
      prisma.storageFacility.findMany({
        where,
        include: facilityInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.storageFacility.count({ where }),
    ]);
    return { items, total };
  },

  async getPublicFacility(facilityId: string) {
    return prisma.storageFacility.findUnique({
      where: { id: facilityId },
      include: facilityDetailInclude,
    });
  },

  async listFacilityChambers(facilityId: string) {
    return prisma.storageChamber.findMany({
      where: { facilityId },
      orderBy: { createdAt: "asc" },
    });
  },

  async findChamberByFacility(facilityId: string, chamberId: string) {
    return prisma.storageChamber.findFirst({
      where: {
        id: chamberId,
        facilityId,
      },
    });
  },

  async createChamber(facilityId: string, data: CreateStorageChamberRequest) {
    return prisma.storageChamber.create({ data: { facilityId, ...data } });
  },

  async updateChamber(facilityId: string, chamberId: string, data: UpdateStorageChamberRequest) {
    return prisma.storageChamber.updateMany({ where: { id: chamberId, facilityId }, data });
  },

  async deleteChamber(facilityId: string, chamberId: string) {
    return prisma.storageChamber.deleteMany({ where: { id: chamberId, facilityId } });
  },

  async setFacilityFeatures(facilityId: string, featureIds: string[]) {
    return prisma.$transaction(async (tx) => {
      await tx.storageFacilityFeature.deleteMany({ where: { facilityId } });
      if (featureIds.length === 0) {
        return tx.storageFacilityFeature.findMany({
          where: { facilityId },
          include: { feature: true },
        });
      }
      await tx.storageFacilityFeature.createMany({
        data: featureIds.map((featureId) => ({ facilityId, featureId })),
      });
      return tx.storageFacilityFeature.findMany({
        where: { facilityId },
        include: { feature: true },
      });
    });
  },

  async setCropCompatibility(storageTypeId: string, cropIds: string[]) {
    return prisma.$transaction(async (tx) => {
      await tx.storageCropCompatibility.deleteMany({ where: { storageTypeId } });
      if (cropIds.length === 0) {
        return tx.storageCropCompatibility.findMany({
          where: { storageTypeId },
          include: { crop: true },
        });
      }
      await tx.storageCropCompatibility.createMany({
        data: cropIds.map((cropId) => ({ storageTypeId, cropId })),
      });
      return tx.storageCropCompatibility.findMany({
        where: { storageTypeId },
        include: { crop: true },
      });
    });
  },

  async getFacilityCompatibility(facilityId: string) {
    return prisma.storageCropCompatibility.findMany({
      where: { storageType: { facilities: { some: { id: facilityId } } } },
      include: { crop: true },
      orderBy: { crop: { name: "asc" } },
    });
  },

  async listPricing(facilityId: string) {
    return prisma.storagePrice.findMany({
      where: { facilityId },
      orderBy: { effectiveFrom: "asc" },
    });
  },

  async createPrice(facilityId: string, data: CreateStoragePriceRequest) {
    return prisma.storagePrice.create({ data: { facilityId, ...data } });
  },

  async updatePrice(facilityId: string, priceId: string, data: UpdateStoragePriceRequest) {
    return prisma.storagePrice.updateMany({ where: { id: priceId, facilityId }, data });
  },
  async findPriceById(facilityId: string, priceId: string) {
    return prisma.storagePrice.findFirst({ where: { id: priceId, facilityId } });
  },

  async listFacilityFeatures(facilityId: string) {
    return prisma.storageFacilityFeature.findMany({
      where: { facilityId },
      include: { feature: true },
      orderBy: { feature: { name: "asc" } },
    });
  },
};
