import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  UpdateStorageFacilityRequest,
  CreateStorageChamberRequest,
  UpdateStorageChamberRequest,
  CreateStoragePriceRequest,
  UpdateStoragePriceRequest,
  UpdateBookingStatusRequest,
} from "@scs/shared-types";
import {
  getStorageFacility,
  getStorageFacilities,
  getStorageFacilityChambers,
  getStorageFacilityCrops,
  getStorageFacilityFeatures,
  getStorageFacilityPricing,
  getStorageFeatures,
  getOwnerFacilities,
  getOwnerFacility,
  createOwnerFacility,
  updateOwnerFacility,
  getOwnerFacilityChambers,
  getOwnerFacilityChamber,
  createOwnerFacilityChamber,
  updateOwnerFacilityChamber,
  deleteOwnerFacilityChamber,
  setOwnerFacilityFeatures,
  setOwnerFacilityCropCompatibility,
  getOwnerFacilityPricing,
  createOwnerFacilityPrice,
  updateOwnerFacilityPrice,
  getOwnerBookings,
  getOwnerBooking,
  updateOwnerBookingStatus,
} from "../services/api/storage";

export const storageQueryKeys = {
  facilities: ["storage", "facilities"] as const,
  facility: (facilityId: string) => ["storage", "facilities", facilityId] as const,
  features: ["storage", "features"] as const,
  facilityFeatures: (facilityId: string) =>
    ["storage", "facilities", facilityId, "features"] as const,
  facilityChambers: (facilityId: string) =>
    ["storage", "facilities", facilityId, "chambers"] as const,
  facilityCrops: (facilityId: string) => ["storage", "facilities", facilityId, "crops"] as const,
  facilityPricing: (facilityId: string) =>
    ["storage", "facilities", facilityId, "pricing"] as const,
  ownerFacilities: ["storage", "owner", "facilities"] as const,
  ownerFacility: (facilityId: string) => ["storage", "owner", "facilities", facilityId] as const,
  ownerFacilityChambers: (facilityId: string) =>
    ["storage", "owner", "facilities", facilityId, "chambers"] as const,
  ownerFacilityChamber: (facilityId: string, chamberId: string) =>
    ["storage", "owner", "facilities", facilityId, "chambers", chamberId] as const,
  ownerFacilityPricing: (facilityId: string) =>
    ["storage", "owner", "facilities", facilityId, "pricing"] as const,
  ownerBookings: ["storage", "owner", "bookings"] as const,
  ownerBooking: (bookingId: string) => ["storage", "owner", "bookings", bookingId] as const,
};

export function useStorageFacilitiesQuery(params?: {
  state?: string;
  district?: string;
  storageType?: string;
  status?: string;
  cropId?: string;
  minimumCapacity?: number;
  page?: number;
  pageSize?: number;
}) {
  return useQuery({
    queryKey: [...storageQueryKeys.facilities, params ?? {}],
    queryFn: () => getStorageFacilities(params),
    meta: { requiresAuth: false },
  });
}

export function useStorageFacilityQuery(facilityId: string) {
  return useQuery({
    queryKey: storageQueryKeys.facility(facilityId),
    queryFn: () => getStorageFacility(facilityId),
    enabled: Boolean(facilityId),
    meta: { requiresAuth: false },
  });
}

export function useStorageFeaturesQuery() {
  return useQuery({
    queryKey: storageQueryKeys.features,
    queryFn: getStorageFeatures,
    meta: { requiresAuth: false },
  });
}

export function useStorageFacilityChambersQuery(facilityId: string) {
  return useQuery({
    queryKey: storageQueryKeys.facilityChambers(facilityId),
    queryFn: () => getStorageFacilityChambers(facilityId),
    enabled: Boolean(facilityId),
    meta: { requiresAuth: false },
  });
}

export function useStorageFacilityFeaturesQuery(facilityId: string) {
  return useQuery({
    queryKey: storageQueryKeys.facilityFeatures(facilityId),
    queryFn: () => getStorageFacilityFeatures(facilityId),
    enabled: Boolean(facilityId),
    meta: { requiresAuth: false },
  });
}

export function useStorageFacilityCropsQuery(facilityId: string) {
  return useQuery({
    queryKey: storageQueryKeys.facilityCrops(facilityId),
    queryFn: () => getStorageFacilityCrops(facilityId),
    enabled: Boolean(facilityId),
    meta: { requiresAuth: false },
  });
}

export function useStorageFacilityPricingQuery(facilityId: string) {
  return useQuery({
    queryKey: storageQueryKeys.facilityPricing(facilityId),
    queryFn: () => getStorageFacilityPricing(facilityId),
    enabled: Boolean(facilityId),
    meta: { requiresAuth: false },
  });
}

// Owner-specific queries
export function useOwnerFacilitiesQuery() {
  return useQuery({
    queryKey: storageQueryKeys.ownerFacilities,
    queryFn: getOwnerFacilities,
    meta: { requiresAuth: true },
  });
}

export function useOwnerFacilityQuery(facilityId: string) {
  return useQuery({
    queryKey: storageQueryKeys.ownerFacility(facilityId),
    queryFn: () => getOwnerFacility(facilityId),
    enabled: Boolean(facilityId),
    meta: { requiresAuth: true },
  });
}

export function useOwnerFacilityChambersQuery(facilityId: string) {
  return useQuery({
    queryKey: storageQueryKeys.ownerFacilityChambers(facilityId),
    queryFn: () => getOwnerFacilityChambers(facilityId),
    enabled: Boolean(facilityId),
    meta: { requiresAuth: true },
  });
}

export function useOwnerFacilityChamberQuery(facilityId: string, chamberId: string) {
  return useQuery({
    queryKey: storageQueryKeys.ownerFacilityChamber(facilityId, chamberId),
    queryFn: () => getOwnerFacilityChamber(facilityId, chamberId),
    enabled: Boolean(facilityId) && Boolean(chamberId),
    meta: { requiresAuth: true },
  });
}

export function useOwnerFacilityPricingQuery(facilityId: string) {
  return useQuery({
    queryKey: storageQueryKeys.ownerFacilityPricing(facilityId),
    queryFn: () => getOwnerFacilityPricing(facilityId),
    enabled: Boolean(facilityId),
    meta: { requiresAuth: true },
  });
}

export function useOwnerBookingsQuery(params?: {
  status?: string;
  facilityId?: string;
  page?: number;
  pageSize?: number;
}) {
  return useQuery({
    queryKey: [...storageQueryKeys.ownerBookings, params ?? {}],
    queryFn: () => getOwnerBookings(params),
    meta: { requiresAuth: true },
  });
}

export function useOwnerBookingQuery(bookingId: string) {
  return useQuery({
    queryKey: storageQueryKeys.ownerBooking(bookingId),
    queryFn: () => getOwnerBooking(bookingId),
    enabled: Boolean(bookingId),
    meta: { requiresAuth: true },
  });
}

// Owner-specific mutations
export function useCreateOwnerFacilityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createOwnerFacility,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: storageQueryKeys.ownerFacilities });
    },
  });
}

export function useUpdateOwnerFacilityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      facilityId,
      data,
    }: {
      facilityId: string;
      data: UpdateStorageFacilityRequest;
    }) => updateOwnerFacility(facilityId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: storageQueryKeys.ownerFacilities });
      queryClient.invalidateQueries({
        queryKey: storageQueryKeys.ownerFacility(variables.facilityId),
      });
    },
  });
}

export function useCreateOwnerFacilityChamberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ facilityId, data }: { facilityId: string; data: CreateStorageChamberRequest }) =>
      createOwnerFacilityChamber(facilityId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: storageQueryKeys.ownerFacilityChambers(variables.facilityId),
      });
    },
  });
}

export function useUpdateOwnerFacilityChamberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      facilityId,
      chamberId,
      data,
    }: {
      facilityId: string;
      chamberId: string;
      data: UpdateStorageChamberRequest;
    }) => updateOwnerFacilityChamber(facilityId, chamberId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: storageQueryKeys.ownerFacilityChambers(variables.facilityId),
      });
      queryClient.invalidateQueries({
        queryKey: storageQueryKeys.ownerFacilityChamber(variables.facilityId, variables.chamberId),
      });
    },
  });
}

export function useDeleteOwnerFacilityChamberMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ facilityId, chamberId }: { facilityId: string; chamberId: string }) =>
      deleteOwnerFacilityChamber(facilityId, chamberId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: storageQueryKeys.ownerFacilityChambers(variables.facilityId),
      });
    },
  });
}

export function useSetOwnerFacilityFeaturesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ facilityId, featureIds }: { facilityId: string; featureIds: string[] }) =>
      setOwnerFacilityFeatures(facilityId, featureIds),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: storageQueryKeys.ownerFacility(variables.facilityId),
      });
    },
  });
}

export function useSetOwnerFacilityCropCompatibilityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ facilityId, cropIds }: { facilityId: string; cropIds: string[] }) =>
      setOwnerFacilityCropCompatibility(facilityId, cropIds),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: storageQueryKeys.ownerFacility(variables.facilityId),
      });
    },
  });
}

export function useCreateOwnerFacilityPriceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ facilityId, data }: { facilityId: string; data: CreateStoragePriceRequest }) =>
      createOwnerFacilityPrice(facilityId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: storageQueryKeys.ownerFacilityPricing(variables.facilityId),
      });
    },
  });
}

export function useUpdateOwnerFacilityPriceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      facilityId,
      priceId,
      data,
    }: {
      facilityId: string;
      priceId: string;
      data: UpdateStoragePriceRequest;
    }) => updateOwnerFacilityPrice(facilityId, priceId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: storageQueryKeys.ownerFacilityPricing(variables.facilityId),
      });
    },
  });
}

export function useUpdateOwnerBookingStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId, data }: { bookingId: string; data: UpdateBookingStatusRequest }) =>
      updateOwnerBookingStatus(bookingId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: storageQueryKeys.ownerBookings });
      queryClient.invalidateQueries({
        queryKey: storageQueryKeys.ownerBooking(variables.bookingId),
      });
    },
  });
}
