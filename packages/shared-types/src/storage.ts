export interface StorageTypeDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  cropCompatibility?: StorageCropCompatibilityDto[];
}

export interface StorageFacilityDto {
  id: string;
  ownerId: string;
  name: string;
  description: string | null;
  address: string;
  village: string | null;
  district: string;
  state: string;
  pincode: string | null;
  latitude: string | null;
  longitude: string | null;
  phone: string | null;
  verificationStatus: string;
  status: string;
  totalCapacityKg: string;
  availableCapacityKg: string;
  minimumBookingKg: string | null;
  maximumBookingKg: string | null;
  temperatureMin: string | null;
  temperatureMax: string | null;
  humidityMin: string | null;
  humidityMax: string | null;
  powerBackup: boolean;
  solarPower: boolean;
  insurance: boolean;
  loadingFacility: boolean;
  unloadingFacility: boolean;
  preCooling: boolean;
  grading: boolean;
  packing: boolean;
  rating: string | null;
  reviewCount: number;
  createdAt: Date;
  updatedAt: Date;
  storageTypeId: string;
  storageType: StorageTypeDto | null;
  chambers: StorageChamberDto[];
  features: StorageFacilityFeatureDto[];
  prices: StoragePriceDto[];
}

export interface StorageFacilityListResponse {
  items: StorageFacilityDto[];
  page: number;
  pageSize: number;
  total: number;
}

export interface StorageChamberDto {
  id: string;
  facilityId: string;
  name: string;
  capacityKg: string;
  occupiedKg: string;
  temperatureMin: string | null;
  temperatureMax: string | null;
  humidityMin: string | null;
  humidityMax: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StorageFeatureDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: Date;
}

export interface StorageFacilityFeatureDto {
  id: string;
  facilityId: string;
  featureId: string;
  feature: StorageFeatureDto;
}

export interface StorageCropCompatibilityDto {
  id: string;
  storageTypeId: string;
  cropId: string;
  minTemperature: string | null;
  maxTemperature: string | null;
  minHumidity: string | null;
  maxHumidity: string | null;
  notes: string | null;
  crop: {
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
  };
}

export interface StoragePriceDto {
  id: string;
  facilityId: string;
  name: string | null;
  unit: string;
  price: string;
  minimumQuantityKg: string | null;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateStorageFacilityRequest {
  name: string;
  description?: string;
  address: string;
  village?: string;
  district: string;
  state: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  verificationStatus?: "PENDING" | "VERIFIED" | "REJECTED";
  status?: "ACTIVE" | "INACTIVE" | "MAINTENANCE" | "SUSPENDED";
  totalCapacityKg: number;
  availableCapacityKg?: number;
  minimumBookingKg?: number;
  maximumBookingKg?: number;
  temperatureMin?: number;
  temperatureMax?: number;
  humidityMin?: number;
  humidityMax?: number;
  powerBackup?: boolean;
  solarPower?: boolean;
  insurance?: boolean;
  loadingFacility?: boolean;
  unloadingFacility?: boolean;
  preCooling?: boolean;
  grading?: boolean;
  packing?: boolean;
  storageTypeId: string;
}

export type UpdateStorageFacilityRequest = Partial<CreateStorageFacilityRequest>;

export interface CreateStorageChamberRequest {
  name: string;
  capacityKg: number;
  occupiedKg?: number;
  temperatureMin?: number;
  temperatureMax?: number;
  humidityMin?: number;
  humidityMax?: number;
  status?: "AVAILABLE" | "PARTIALLY_OCCUPIED" | "FULL" | "MAINTENANCE" | "INACTIVE";
}

export type UpdateStorageChamberRequest = Partial<CreateStorageChamberRequest>;

export interface StorageFacilityFilters {
  state?: string;
  district?: string;
  city?: string;
  pincode?: string;
  storageType?: string;
  status?: "ACTIVE" | "INACTIVE" | "MAINTENANCE" | "SUSPENDED";
  cropId?: string;
  minimumCapacity?: number;
  page?: number;
  pageSize?: number;
}

export interface FeatureAssignmentRequest {
  featureIds: string[];
}

export interface CropCompatibilityRequest {
  cropIds: string[];
}

export interface CreateStoragePriceRequest {
  name?: string;
  unit:
    | "PER_KG_PER_DAY"
    | "PER_KG_PER_MONTH"
    | "PER_TON_PER_DAY"
    | "PER_TON_PER_MONTH"
    | "FIXED"
    | "CUSTOM";
  price: number;
  minimumQuantityKg?: number;
  effectiveFrom?: Date;
  effectiveTo?: Date;
  isActive?: boolean;
}

export type UpdateStoragePriceRequest = Partial<CreateStoragePriceRequest>;
