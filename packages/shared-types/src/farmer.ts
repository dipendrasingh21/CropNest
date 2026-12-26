import type { PublicUserDto } from "./user";

export interface FarmerProfileDto {
  id: string;
  userId: string;
  farmerCode: string | null;
  village: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  totalLandArea: string | null;
  landUnit: string | null;
  preferredLanguage: string | null;
  createdAt: Date;
  updatedAt: Date;
  user: Pick<PublicUserDto, "id" | "name" | "email" | "phone" | "role">;
}

export interface UpdateFarmerProfileRequest {
  village?: string;
  district?: string;
  state?: string;
  pincode?: string;
  totalLandArea?: number;
  landUnit?: string;
  preferredLanguage?: string;
}

export interface FarmDto {
  id: string;
  name: string;
  village: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  latitude: string | null;
  longitude: string | null;
  totalArea: string | null;
  areaUnit: string | null;
  createdAt: Date;
  updatedAt: Date;
  plots?: FarmPlotDto[];
}

export interface CreateFarmRequest {
  name: string;
  village?: string;
  district?: string;
  state?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  totalArea?: number;
  areaUnit?: string;
}

export type UpdateFarmRequest = Partial<CreateFarmRequest>;

export interface FarmPlotDto {
  id: string;
  farmId: string;
  name: string | null;
  area: string | null;
  areaUnit: string | null;
  soilType: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateFarmPlotRequest {
  name?: string;
  area?: number;
  areaUnit?: string;
  soilType?: string;
}

export type UpdateFarmPlotRequest = Partial<CreateFarmPlotRequest>;

export interface CropDto {
  id: string;
  name: string;
  nameHindi: string | null;
  slug: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CropVarietyDto {
  id: string;
  cropId: string;
  name: string;
  nameHindi: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface GradeDto {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProduceLotDto {
  id: string;
  lotNumber: string;
  farmerId: string;
  cropId: string;
  varietyId: string | null;
  gradeId: string | null;
  farmId: string | null;
  originalQuantityKg: string;
  currentQuantityKg: string;
  reservedQuantityKg: string;
  soldQuantityKg: string;
  harvestDate: Date | null;
  storageDate: Date | null;
  expectedExitDate: Date | null;
  status: string;
  estimatedValue: string | null;
  storageCostAccrued: string;
  createdAt: Date;
  updatedAt: Date;
  crop?: Pick<CropDto, "id" | "name" | "slug">;
  variety?: Pick<CropVarietyDto, "id" | "name"> | null;
  grade?: Pick<GradeDto, "id" | "name"> | null;
  farm?: Pick<FarmDto, "id" | "name"> | null;
  movements?: LotMovementDto[];
  booking?: { id: string; bookingNumber: string; status: string } | null;
}

export interface LotMovementDto {
  id: string;
  lotId: string;
  type: string;
  quantityKg: string | null;
  fromFacilityId: string | null;
  toFacilityId: string | null;
  referenceId: string | null;
  notes: string | null;
  createdAt: Date;
}

export interface ProduceLotListResponse {
  items: ProduceLotDto[];
  page: number;
  pageSize: number;
  total: number;
}

export interface UpdateProduceLotStatusRequest {
  status: string;
  quantityKg?: number;
  notes?: string;
}

export interface CreateProduceLotRequest {
  cropId: string;
  varietyId?: string;
  gradeId?: string;
  farmId?: string;
  originalQuantityKg: number;
  harvestDate?: Date;
  estimatedValue?: number;
}

export type UpdateProduceLotRequest = Partial<CreateProduceLotRequest>;
