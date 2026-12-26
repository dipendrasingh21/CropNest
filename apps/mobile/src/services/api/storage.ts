import type {
  StorageFacilityDto,
  StoragePriceDto,
  StorageFeatureDto,
  StorageChamberDto,
  StorageCropCompatibilityDto,
  StorageFacilityListResponse,
  CreateStorageFacilityRequest,
  UpdateStorageFacilityRequest,
  CreateStorageChamberRequest,
  UpdateStorageChamberRequest,
  CreateStoragePriceRequest,
  UpdateStoragePriceRequest,
  BookingSummaryDto,
  BookingDetailDto,
  UpdateBookingStatusRequest,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) {
    throw new Error("Storage request was not successful");
  }
  return response.data.data;
}

export function getStorageFacilities(params?: {
  state?: string;
  district?: string;
  storageType?: string;
  status?: string;
  cropId?: string;
  minimumCapacity?: number;
}): Promise<StorageFacilityListResponse> {
  return unwrap(
    apiClient.get<ApiResponse<StorageFacilityListResponse>>("/storage/facilities", { params }),
  );
}

export function getStorageFacility(facilityId: string): Promise<StorageFacilityDto> {
  return unwrap(
    apiClient.get<ApiResponse<StorageFacilityDto>>(`/storage/facilities/${facilityId}`),
  );
}

export function getStorageFeatures(): Promise<StorageFeatureDto[]> {
  return unwrap(apiClient.get<ApiResponse<StorageFeatureDto[]>>("/storage/features"));
}

export function getStorageFacilityChambers(facilityId: string): Promise<StorageChamberDto[]> {
  return unwrap(
    apiClient.get<ApiResponse<StorageChamberDto[]>>(`/storage/facilities/${facilityId}/chambers`),
  );
}

export function getStorageFacilityFeatures(
  facilityId: string,
): Promise<{ feature: StorageFeatureDto }[]> {
  return unwrap(
    apiClient.get<ApiResponse<{ feature: StorageFeatureDto }[]>>(
      `/storage/facilities/${facilityId}/features`,
    ),
  );
}

export function getStorageFacilityCrops(
  facilityId: string,
): Promise<StorageCropCompatibilityDto[]> {
  return unwrap(
    apiClient.get<ApiResponse<StorageCropCompatibilityDto[]>>(
      `/storage/facilities/${facilityId}/crops`,
    ),
  );
}

export function getStorageFacilityPricing(facilityId: string): Promise<StoragePriceDto[]> {
  return unwrap(
    apiClient.get<ApiResponse<StoragePriceDto[]>>(`/storage/facilities/${facilityId}/pricing`),
  );
}

// Owner-specific endpoints
export function getOwnerFacilities(): Promise<StorageFacilityDto[]> {
  return unwrap(
    apiClient.get<ApiResponse<StorageFacilityDto[]>>("/storage-owner/facilities"),
  );
}

export function getOwnerFacility(facilityId: string): Promise<StorageFacilityDto> {
  return unwrap(
    apiClient.get<ApiResponse<StorageFacilityDto>>(`/storage-owner/facilities/${facilityId}`),
  );
}

export function createOwnerFacility(
  data: CreateStorageFacilityRequest,
): Promise<StorageFacilityDto> {
  return unwrap(
    apiClient.post<ApiResponse<StorageFacilityDto>>("/storage-owner/facilities", data),
  );
}

export function updateOwnerFacility(
  facilityId: string,
  data: UpdateStorageFacilityRequest,
): Promise<StorageFacilityDto> {
  return unwrap(
    apiClient.patch<ApiResponse<StorageFacilityDto>>(
      `/storage-owner/facilities/${facilityId}`,
      data,
    ),
  );
}

export function getOwnerFacilityChambers(facilityId: string): Promise<StorageChamberDto[]> {
  return unwrap(
    apiClient.get<ApiResponse<StorageChamberDto[]>>(
      `/storage-owner/facilities/${facilityId}/chambers`,
    ),
  );
}

export function getOwnerFacilityChamber(
  facilityId: string,
  chamberId: string,
): Promise<StorageChamberDto> {
  return unwrap(
    apiClient.get<ApiResponse<StorageChamberDto>>(
      `/storage-owner/facilities/${facilityId}/chambers/${chamberId}`,
    ),
  );
}

export function createOwnerFacilityChamber(
  facilityId: string,
  data: CreateStorageChamberRequest,
): Promise<StorageChamberDto> {
  return unwrap(
    apiClient.post<ApiResponse<StorageChamberDto>>(
      `/storage-owner/facilities/${facilityId}/chambers`,
      data,
    ),
  );
}

export function updateOwnerFacilityChamber(
  facilityId: string,
  chamberId: string,
  data: UpdateStorageChamberRequest,
): Promise<StorageChamberDto> {
  return unwrap(
    apiClient.patch<ApiResponse<StorageChamberDto>>(
      `/storage-owner/facilities/${facilityId}/chambers/${chamberId}`,
      data,
    ),
  );
}

export function deleteOwnerFacilityChamber(
  facilityId: string,
  chamberId: string,
): Promise<{ deleted: boolean }> {
  return unwrap(
    apiClient.delete<ApiResponse<{ deleted: boolean }>>(
      `/storage-owner/facilities/${facilityId}/chambers/${chamberId}`,
    ),
  );
}

export function setOwnerFacilityFeatures(
  facilityId: string,
  featureIds: string[],
): Promise<{ feature: StorageFeatureDto }[]> {
  return unwrap(
    apiClient.put<ApiResponse<{ feature: StorageFeatureDto }[]>>(
      `/storage-owner/facilities/${facilityId}/features`,
      { featureIds },
    ),
  );
}

export function setOwnerFacilityCropCompatibility(
  facilityId: string,
  cropIds: string[],
): Promise<StorageCropCompatibilityDto[]> {
  return unwrap(
    apiClient.put<ApiResponse<StorageCropCompatibilityDto[]>>(
      `/storage-owner/facilities/${facilityId}/crop-compatibility`,
      { cropIds },
    ),
  );
}

export function getOwnerFacilityPricing(facilityId: string): Promise<StoragePriceDto[]> {
  return unwrap(
    apiClient.get<ApiResponse<StoragePriceDto[]>>(
      `/storage-owner/facilities/${facilityId}/pricing`,
    ),
  );
}

export function createOwnerFacilityPrice(
  facilityId: string,
  data: CreateStoragePriceRequest,
): Promise<StoragePriceDto> {
  return unwrap(
    apiClient.post<ApiResponse<StoragePriceDto>>(
      `/storage-owner/facilities/${facilityId}/pricing`,
      data,
    ),
  );
}

export function updateOwnerFacilityPrice(
  facilityId: string,
  priceId: string,
  data: UpdateStoragePriceRequest,
): Promise<StoragePriceDto> {
  return unwrap(
    apiClient.patch<ApiResponse<StoragePriceDto>>(
      `/storage-owner/facilities/${facilityId}/pricing/${priceId}`,
      data,
    ),
  );
}

export function getOwnerBookings(params?: {
  status?: string;
  facilityId?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: BookingSummaryDto[]; page: number; pageSize: number; total: number }> {
  return unwrap(
    apiClient.get<ApiResponse<{ items: BookingSummaryDto[]; page: number; pageSize: number; total: number }>>(
      "/storage-owner/bookings",
      { params },
    ),
  );
}

export function getOwnerBooking(bookingId: string): Promise<BookingDetailDto> {
  return unwrap(
    apiClient.get<ApiResponse<BookingDetailDto>>(`/storage-owner/bookings/${bookingId}`),
  );
}

export function updateOwnerBookingStatus(
  bookingId: string,
  data: UpdateBookingStatusRequest,
): Promise<BookingDetailDto> {
  return unwrap(
    apiClient.patch<ApiResponse<BookingDetailDto>>(
      `/storage-owner/bookings/${bookingId}`,
      data,
    ),
  );
}
