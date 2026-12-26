import { Prisma } from "@prisma/client";
import type {
  CreateStorageChamberRequest,
  CreateStorageFacilityRequest,
  CreateStoragePriceRequest,
  StorageFacilityFilters,
  UpdateStorageChamberRequest,
  UpdateStorageFacilityRequest,
  UpdateStoragePriceRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { storageRepository } from "./storage.repository";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function decimalValue(value: Prisma.Decimal | number | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" || typeof value === "number") return String(value);
  return value.toString();
}

function publicFacilityListMap(
  facility: Awaited<ReturnType<typeof storageRepository.listFacilities>>["items"][number],
) {
  const { ownerId: _ownerId, phone: _phone, ...publicFacility } = facility;
  return {
    ...publicFacility,
    totalCapacityKg: decimalValue(facility.totalCapacityKg),
    availableCapacityKg: decimalValue(facility.availableCapacityKg),
    minimumBookingKg: decimalValue(facility.minimumBookingKg),
    maximumBookingKg: decimalValue(facility.maximumBookingKg),
    latitude: decimalValue(facility.latitude),
    longitude: decimalValue(facility.longitude),
    rating: facility.rating ? decimalValue(facility.rating) : null,
    storageType: facility.storageType,
  };
}

function facilityMap(facility: Awaited<ReturnType<typeof storageRepository.getPublicFacility>>) {
  if (!facility) return null;
  return {
    ...facility,
    totalCapacityKg: decimalValue(facility.totalCapacityKg),
    availableCapacityKg: decimalValue(facility.availableCapacityKg),
    minimumBookingKg: decimalValue(facility.minimumBookingKg),
    maximumBookingKg: decimalValue(facility.maximumBookingKg),
    temperatureMin: decimalValue(facility.temperatureMin),
    temperatureMax: decimalValue(facility.temperatureMax),
    humidityMin: decimalValue(facility.humidityMin),
    humidityMax: decimalValue(facility.humidityMax),
    latitude: decimalValue(facility.latitude),
    longitude: decimalValue(facility.longitude),
    rating: facility.rating ? decimalValue(facility.rating) : null,
    storageType: facility.storageType
      ? {
          ...facility.storageType,
          cropCompatibility: facility.storageType.cropCompatibility.map((item) => ({
            ...item,
            minTemperature: decimalValue(item.minTemperature),
            maxTemperature: decimalValue(item.maxTemperature),
            minHumidity: decimalValue(item.minHumidity),
            maxHumidity: decimalValue(item.maxHumidity),
            crop: item.crop,
          })),
        }
      : null,
    chambers: facility.chambers.map((chamber) => ({
      ...chamber,
      capacityKg: decimalValue(chamber.capacityKg),
      occupiedKg: decimalValue(chamber.occupiedKg),
      temperatureMin: decimalValue(chamber.temperatureMin),
      temperatureMax: decimalValue(chamber.temperatureMax),
      humidityMin: decimalValue(chamber.humidityMin),
      humidityMax: decimalValue(chamber.humidityMax),
    })),
    features: facility.features.map((item) => ({
      ...item,
      feature: item.feature,
    })),
    prices: facility.prices.map((price) => ({
      ...price,
      price: decimalValue(price.price),
      minimumQuantityKg: decimalValue(price.minimumQuantityKg),
    })),
  };
}

function chamberMap(
  chamber: Awaited<ReturnType<typeof storageRepository.findChamberByFacility>> | null,
) {
  if (!chamber) return null;
  return {
    ...chamber,
    capacityKg: decimalValue(chamber.capacityKg),
    occupiedKg: decimalValue(chamber.occupiedKg),
    temperatureMin: decimalValue(chamber.temperatureMin),
    temperatureMax: decimalValue(chamber.temperatureMax),
    humidityMin: decimalValue(chamber.humidityMin),
    humidityMax: decimalValue(chamber.humidityMax),
  };
}

function priceMap(price: Awaited<ReturnType<typeof storageRepository.findPriceById>>) {
  if (!price) return null;
  return {
    ...price,
    price: decimalValue(price.price),
    minimumQuantityKg: decimalValue(price.minimumQuantityKg),
  };
}

export const storageService = {
  async listPublicFacilities(filters: StorageFacilityFilters = {}) {
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
    const where: Prisma.StorageFacilityWhereInput = {
      status: filters.status ?? "ACTIVE",
      ...(filters.state ? { state: { equals: filters.state, mode: "insensitive" } } : {}),
      ...(filters.district ? { district: { equals: filters.district, mode: "insensitive" } } : {}),
      ...(filters.pincode ? { pincode: filters.pincode } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.storageType ? { storageType: { slug: filters.storageType } } : {}),
      ...(filters.cropId
        ? { storageType: { is: { cropCompatibility: { some: { cropId: filters.cropId } } } } }
        : {}),
      ...(filters.minimumCapacity
        ? { totalCapacityKg: { gte: new Prisma.Decimal(filters.minimumCapacity.toString()) } }
        : {}),
    };

    const result = await storageRepository.listFacilities(where, page, pageSize);
    return {
      items: result.items.map((facility) => publicFacilityListMap(facility)),
      page,
      pageSize,
      total: result.total,
    };
  },

  async getPublicFacility(facilityId: string) {
    const facility = facilityMap(await storageRepository.getPublicFacility(facilityId));
    if (!facility) throw notFound("Storage facility");
    const { ownerId: _ownerId, phone: _phone, ...publicFacility } = facility;
    return publicFacility;
  },

  async listStorageFeatures() {
    return storageRepository.listFeatures();
  },

  async listPublicFacilityChambers(facilityId: string) {
    const facility = await storageRepository.findFacilityById(facilityId);
    if (!facility) throw notFound("Storage facility");
    return facility.chambers.map((chamber) => chamberMap(chamber)).filter(Boolean);
  },

  async listPublicFacilityFeatures(facilityId: string) {
    const facility = await storageRepository.findFacilityById(facilityId);
    if (!facility) throw notFound("Storage facility");
    return facility.features.map((item) => ({ ...item, feature: item.feature }));
  },

  async listPublicFacilityCompatibility(facilityId: string) {
    const facility = await storageRepository.findFacilityById(facilityId);
    if (!facility) throw notFound("Storage facility");
    return facility.storageType.cropCompatibility.map((item) => ({
      ...item,
      minTemperature: decimalValue(item.minTemperature),
      maxTemperature: decimalValue(item.maxTemperature),
      minHumidity: decimalValue(item.minHumidity),
      maxHumidity: decimalValue(item.maxHumidity),
      crop: item.crop,
    }));
  },

  async listPublicFacilityPricing(facilityId: string) {
    const facility = await storageRepository.findFacilityById(facilityId);
    if (!facility) throw notFound("Storage facility");
    return facility.prices.map((price) => ({
      ...price,
      price: decimalValue(price.price),
      minimumQuantityKg: decimalValue(price.minimumQuantityKg),
    }));
  },

  async listOwnerFacilities(userId: string) {
    return storageRepository.listOwnerFacilities(userId);
  },

  async getOwnerFacility(userId: string, facilityId: string) {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    return facilityMap(facility);
  },

  async createOwnerFacility(userId: string, data: CreateStorageFacilityRequest) {
    const owner = await storageRepository.findOwnerByUserId(userId);
    if (!owner) throw notFound("Storage owner");
    const storageType = await storageRepository.findStorageType(data.storageTypeId);
    if (!storageType) throw notFound("Storage type");
    const facility = await storageRepository.createFacility(owner.id, data);
    return facilityMap(facility);
  },

  async updateOwnerFacility(
    userId: string,
    facilityId: string,
    data: UpdateStorageFacilityRequest,
  ) {
    const owner = await storageRepository.findOwnerByUserId(userId);
    if (!owner) throw notFound("Storage owner");
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    if (data.storageTypeId) {
      const storageType = await storageRepository.findStorageType(data.storageTypeId);
      if (!storageType) throw notFound("Storage type");
    }
    const result = await storageRepository.updateFacility(owner.id, facilityId, data);
    if (result.count === 0) throw notFound("Storage facility");
    return this.getOwnerFacility(userId, facilityId);
  },

  async listOwnerFacilityChambers(userId: string, facilityId: string) {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    return (await storageRepository.listFacilityChambers(facilityId)).map((chamber) =>
      chamberMap(chamber),
    );
  },

  async getOwnerChamber(userId: string, facilityId: string, chamberId: string) {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    const chamber = chamberMap(
      await storageRepository.findChamberByFacility(facilityId, chamberId),
    );
    if (!chamber) throw notFound("Storage chamber");
    return chamber;
  },

  async createOwnerChamber(userId: string, facilityId: string, data: CreateStorageChamberRequest) {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    const chamber = await storageRepository.createChamber(facilityId, data);
    return chamberMap(chamber);
  },

  async updateOwnerChamber(
    userId: string,
    facilityId: string,
    chamberId: string,
    data: UpdateStorageChamberRequest,
  ) {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    const found = await storageRepository.findChamberByFacility(facilityId, chamberId);
    if (!found) throw notFound("Storage chamber");
    const result = await storageRepository.updateChamber(facilityId, chamberId, data);
    if (result.count === 0) throw notFound("Storage chamber");
    return this.getOwnerChamber(userId, facilityId, chamberId);
  },

  async deleteOwnerChamber(userId: string, facilityId: string, chamberId: string): Promise<void> {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    const chamber = await storageRepository.findChamberByFacility(facilityId, chamberId);
    if (!chamber) throw notFound("Storage chamber");
    const result = await storageRepository.deleteChamber(facilityId, chamberId);
    if (result.count === 0) throw notFound("Storage chamber");
  },

  async setFacilityFeatures(userId: string, facilityId: string, featureIds: string[]) {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    const validFeatures = await storageRepository.uniqueFeatureIds(featureIds);
    if (validFeatures.length !== new Set(featureIds).size) {
      throw new AppError("One or more feature ids are invalid", {
        code: "INVALID_FEATURE_IDS",
        statusCode: 422,
      });
    }
    const created = await storageRepository.setFacilityFeatures(facilityId, featureIds);
    return created.map((item) => ({ ...item, feature: item.feature }));
  },

  async setCropCompatibility(userId: string, facilityId: string, cropIds: string[]) {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    const uniqueCropIds = [...new Set(cropIds)];
    const crops = await prisma.crop.findMany({
      where: { id: { in: uniqueCropIds }, isActive: true },
    });
    if (crops.length !== uniqueCropIds.length) {
      throw new AppError("One or more crop ids are invalid", {
        code: "INVALID_CROP_IDS",
        statusCode: 422,
      });
    }
    const created = await storageRepository.setCropCompatibility(
      facility.storageTypeId,
      uniqueCropIds,
    );
    return created.map((item) => ({
      ...item,
      minTemperature: decimalValue(item.minTemperature),
      maxTemperature: decimalValue(item.maxTemperature),
      minHumidity: decimalValue(item.minHumidity),
      maxHumidity: decimalValue(item.maxHumidity),
      crop: item.crop,
    }));
  },

  async listFacilityPricing(userId: string, facilityId: string) {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    return (await storageRepository.listPricing(facilityId)).map((price) => priceMap(price));
  },

  async createFacilityPrice(userId: string, facilityId: string, data: CreateStoragePriceRequest) {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    const item = await storageRepository.createPrice(facilityId, data);
    return priceMap(item);
  },

  async updateFacilityPrice(
    userId: string,
    facilityId: string,
    priceId: string,
    data: UpdateStoragePriceRequest,
  ) {
    const facility = await storageRepository.findOwnerFacility(userId, facilityId);
    if (!facility) throw notFound("Storage facility");
    const existing = await storageRepository.findPriceById(facilityId, priceId);
    if (!existing) throw notFound("Storage price");
    const result = await storageRepository.updatePrice(facilityId, priceId, data);
    if (result.count === 0) throw notFound("Storage price");
    return priceMap(await storageRepository.findPriceById(facilityId, priceId));
  },
};
