import type {
  StorageAvailabilityResponse,
  CreateStorageBookingRequest,
  BookingSummaryDto,
  BookingDetailDto,
  BookingListQuery,
  StoragePricingEstimate,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) {
    throw new Error("Booking request was not successful");
  }
  return response.data.data;
}

export function getStorageAvailability(
  facilityId: string,
  params: {
    chamberId?: string;
    startAt: string | Date;
    endAt: string | Date;
    quantity: number;
  },
): Promise<StorageAvailabilityResponse> {
  return unwrap(
    apiClient.get<ApiResponse<StorageAvailabilityResponse>>(
      `/storage/facilities/${facilityId}/availability`,
      { params },
    ),
  );
}

export function getStoragePricingEstimate(
  facilityId: string,
  params: {
    chamberId?: string;
    startAt: string | Date;
    endAt: string | Date;
    quantity: number;
  },
): Promise<StoragePricingEstimate> {
  return unwrap(
    apiClient.get<ApiResponse<StoragePricingEstimate>>(
      `/storage/facilities/${facilityId}/pricing/estimate`,
      { params },
    ),
  );
}

export interface BookingListResult {
  items: BookingSummaryDto[];
  page: number;
  pageSize: number;
  total: number;
}

export function getMyBookings(params?: BookingListQuery): Promise<BookingListResult> {
  return unwrap(apiClient.get<ApiResponse<BookingListResult>>("/storage/bookings", { params }));
}

export function getBookingDetail(bookingId: string): Promise<BookingDetailDto> {
  return unwrap(apiClient.get<ApiResponse<BookingDetailDto>>(`/storage/bookings/${bookingId}`));
}

export function createBooking(
  body: CreateStorageBookingRequest,
): Promise<BookingSummaryDto & { id: string; bookingNumber: string }> {
  return unwrap(
    apiClient.post<ApiResponse<BookingSummaryDto & { id: string; bookingNumber: string }>>(
      "/storage/bookings",
      body,
    ),
  );
}

export function cancelBooking(bookingId: string): Promise<BookingSummaryDto> {
  return unwrap(
    apiClient.post<ApiResponse<BookingSummaryDto>>(`/storage/bookings/${bookingId}/cancel`),
  );
}
