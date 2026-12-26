export type BookingStatus =
  "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED" | "ACTIVE" | "COMPLETED" | "EXPIRED";

export interface StorageAvailabilityRequest {
  facilityId: string;
  chamberId?: string;
  startAt: string | Date;
  endAt: string | Date;
  quantityKg: number;
}

export interface StorageAvailabilityResponse {
  facilityId: string;
  chamberId: string | null;
  requestedQuantityKg: string;
  totalCapacityKg: string;
  reservedQuantityKg: string;
  availableQuantityKg: string;
  requestedStart: string;
  requestedEnd: string;
  availabilityStatus: "AVAILABLE" | "UNAVAILABLE";
}

export interface StoragePricingEstimate {
  facilityId: string;
  chamberId: string | null;
  pricingUnit: string;
  unitPrice: string;
  requestedQuantityKg: string;
  durationDays: number;
  estimatedTotal: string;
}

export interface CreateStorageBookingRequest {
  facilityId: string;
  chamberId?: string;
  produceLotId: string;
  cropId: string;
  varietyId?: string;
  quantityKg: number;
  startDate: string | Date;
  endDate: string | Date;
  notes?: string;
}

export interface BookingSummaryDto {
  id: string;
  bookingNumber: string;
  farmerId: string;
  facilityId: string;
  chamberId: string | null;
  produceLotId: string | null;
  cropId: string;
  varietyId: string | null;
  quantityKg: string;
  startDate: Date;
  expectedEndDate: Date;
  status: BookingStatus;
  storageCost: string;
  totalCost: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BookingDetailDto extends BookingSummaryDto {
  facility: {
    id: string;
    name: string;
    address: string;
    district: string;
    state: string;
  };
  chamber: {
    id: string;
    name: string;
  } | null;
  produceLot: {
    id: string;
    lotNumber: string;
    cropId: string;
    currentQuantityKg: string;
  } | null;
  pricing: StoragePricingEstimate | null;
}

export interface BookingListQuery {
  status?: BookingStatus;
  facilityId?: string;
  produceLotId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}

export interface UpdateBookingStatusRequest {
  status: BookingStatus;
}

export interface CancelBookingRequest {
  reason?: string;
}
