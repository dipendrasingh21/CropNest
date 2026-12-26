import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelBooking,
  createBooking,
  getBookingDetail,
  getMyBookings,
  getStorageAvailability,
  getStoragePricingEstimate,
} from "../services/api/bookings";
import type { BookingListQuery, BookingSummaryDto } from "@scs/shared-types";

export const bookingQueryKeys = {
  availability: (
    facilityId: string,
    params: {
      chamberId?: string;
      startAt: string | Date;
      endAt: string | Date;
      quantity: number;
    },
  ) => ["bookings", "availability", facilityId, params] as const,
  pricing: (
    facilityId: string,
    params: {
      chamberId?: string;
      startAt: string | Date;
      endAt: string | Date;
      quantity: number;
    },
  ) => ["bookings", "pricing", facilityId, params] as const,
  bookings: (filters?: BookingListQuery) => ["bookings", "list", filters] as const,
  booking: (bookingId: string) => ["bookings", "detail", bookingId] as const,
};

type AvailabilityParams = {
  chamberId?: string;
  startAt: string | Date;
  endAt: string | Date;
  quantity: number;
};

export function useStorageAvailability(facilityId: string, params: AvailabilityParams) {
  return useQuery({
    queryKey: bookingQueryKeys.availability(facilityId, params),
    queryFn: () => getStorageAvailability(facilityId, params),
    enabled:
      Boolean(facilityId) &&
      Boolean(params.startAt) &&
      Boolean(params.endAt) &&
      params.quantity > 0,
    meta: { requiresAuth: false },
  });
}

export function useStoragePricingEstimate(facilityId: string, params: AvailabilityParams) {
  return useQuery({
    queryKey: bookingQueryKeys.pricing(facilityId, params),
    queryFn: () => getStoragePricingEstimate(facilityId, params),
    enabled:
      Boolean(facilityId) &&
      Boolean(params.startAt) &&
      Boolean(params.endAt) &&
      params.quantity > 0,
    meta: { requiresAuth: false },
  });
}

export function useMyBookingsQuery(filters?: BookingListQuery) {
  return useQuery({
    queryKey: bookingQueryKeys.bookings(filters),
    queryFn: () => getMyBookings(filters),
    meta: { requiresAuth: true },
  });
}

export function useBookingDetailQuery(bookingId: string) {
  return useQuery({
    queryKey: bookingQueryKeys.booking(bookingId),
    queryFn: () => getBookingDetail(bookingId),
    enabled: Boolean(bookingId),
    meta: { requiresAuth: true },
  });
}

export function useCreateBookingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBooking,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: bookingQueryKeys.bookings() });
    },
  });
}

export function useCancelBookingMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bookingId: string) => cancelBooking(bookingId),
    onSuccess: (booking: BookingSummaryDto, bookingId: string) => {
      queryClient.setQueryData(bookingQueryKeys.booking(bookingId), booking);
      void queryClient.invalidateQueries({ queryKey: bookingQueryKeys.bookings() });
    },
  });
}
