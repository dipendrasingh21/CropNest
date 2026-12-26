import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AssignTransportRequest, CreateTransportRequest } from "@scs/shared-types";
import {
  assignTransporter,
  createTransport,
  getFarmerTransport,
  getFarmerTransports,
  getMyTransport,
  getMyTransports,
  getTransporterTransport,
  getTransporterTransports,
  updateTransportStatus,
} from "../services/api/transport";
export const transportQueryKeys = {
  mine: ["transport", "mine"] as const,
  detail: (id: string) => ["transport", id] as const,
  farmer: ["transport", "farmer"] as const,
  farmerDetail: (id: string) => ["transport", "farmer", id] as const,
  transporter: ["transport", "transporter"] as const,
  transporterDetail: (id: string) => ["transport", "transporter", id] as const,
};
export function useMyTransportsQuery() {
  return useQuery({
    queryKey: transportQueryKeys.mine,
    queryFn: getMyTransports,
    meta: { requiresAuth: true },
  });
}
export function useMyTransportQuery(id: string) {
  return useQuery({
    queryKey: transportQueryKeys.detail(id),
    queryFn: () => getMyTransport(id),
    enabled: Boolean(id),
    meta: { requiresAuth: true },
  });
}
export function useFarmerTransportsQuery() {
  return useQuery({
    queryKey: transportQueryKeys.farmer,
    queryFn: getFarmerTransports,
    meta: { requiresAuth: true },
  });
}
export function useFarmerTransportQuery(id: string) {
  return useQuery({
    queryKey: transportQueryKeys.farmerDetail(id),
    queryFn: () => getFarmerTransport(id),
    enabled: Boolean(id),
    meta: { requiresAuth: true },
  });
}
export function useTransporterTransportsQuery() {
  return useQuery({
    queryKey: transportQueryKeys.transporter,
    queryFn: getTransporterTransports,
    meta: { requiresAuth: true },
  });
}
export function useTransporterTransportQuery(id: string) {
  return useQuery({
    queryKey: transportQueryKeys.transporterDetail(id),
    queryFn: () => getTransporterTransport(id),
    enabled: Boolean(id),
    meta: { requiresAuth: true },
  });
}
export function useCreateTransportMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTransportRequest) => createTransport(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transportQueryKeys.mine });
    },
    meta: { requiresAuth: true },
  });
}
export function useAssignTransporterMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ transportId, input }: { transportId: string; input: AssignTransportRequest }) =>
      assignTransporter(transportId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transportQueryKeys.farmer });
    },
    meta: { requiresAuth: true },
  });
}
export function useUpdateTransportStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      transportId,
      status,
    }: {
      transportId: string;
      status:
        "ACCEPTED" | "PICKUP_STARTED" | "PICKED_UP" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED";
    }) => updateTransportStatus(transportId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transportQueryKeys.transporter });
    },
    meta: { requiresAuth: true },
  });
}
