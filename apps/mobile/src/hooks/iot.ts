import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AlertQueryParams,
  DeviceQueryParams,
  TelemetryQueryParams,
  UpdateAlertStatusRequest,
} from "@scs/shared-types";
import {
  fetchAlerts,
  fetchDeviceById,
  fetchDevices,
  fetchLatestTelemetry,
  fetchTelemetryHistory,
  updateAlertStatus,
} from "../services/api/iot";

export const iotQueryKeys = {
  all: ["iot"] as const,
  devices: (params?: DeviceQueryParams) => ["iot", "devices", params] as const,
  deviceDetail: (id: string) => ["iot", "device", id] as const,
  latestTelemetry: (deviceId: string) => ["iot", "latest", deviceId] as const,
  telemetryHistory: (deviceId: string, params?: TelemetryQueryParams) =>
    ["iot", "history", deviceId, params] as const,
  alerts: (params?: AlertQueryParams) => ["iot", "alerts", params] as const,
};

export function useDevicesQuery(params?: DeviceQueryParams) {
  return useQuery({
    queryKey: iotQueryKeys.devices(params),
    queryFn: () => fetchDevices(params),
    meta: { requiresAuth: true },
  });
}

export function useDeviceDetailQuery(id: string) {
  return useQuery({
    queryKey: iotQueryKeys.deviceDetail(id),
    queryFn: () => fetchDeviceById(id),
    enabled: Boolean(id),
    meta: { requiresAuth: true },
  });
}

export function useLatestTelemetryQuery(deviceId: string) {
  return useQuery({
    queryKey: iotQueryKeys.latestTelemetry(deviceId),
    queryFn: () => fetchLatestTelemetry(deviceId),
    enabled: Boolean(deviceId),
    meta: { requiresAuth: true },
    refetchInterval: 15000, // Periodic refresh for live monitoring
  });
}

export function useTelemetryHistoryQuery(deviceId: string, params?: TelemetryQueryParams) {
  return useQuery({
    queryKey: iotQueryKeys.telemetryHistory(deviceId, params),
    queryFn: () => fetchTelemetryHistory(deviceId, params),
    enabled: Boolean(deviceId),
    meta: { requiresAuth: true },
  });
}

export function useAlertsQuery(params?: AlertQueryParams) {
  return useQuery({
    queryKey: iotQueryKeys.alerts(params),
    queryFn: () => fetchAlerts(params),
    meta: { requiresAuth: true },
  });
}

export function useUpdateAlertStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ alertId, input }: { alertId: string; input: UpdateAlertStatusRequest }) =>
      updateAlertStatus(alertId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: iotQueryKeys.alerts() });
      void queryClient.invalidateQueries({ queryKey: iotQueryKeys.all });
    },
  });
}
