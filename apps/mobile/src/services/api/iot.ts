import type {
  AlertListResponseDto,
  AlertQueryParams,
  DeviceListResponseDto,
  DeviceQueryParams,
  LatestTelemetryDto,
  SensorDeviceDto,
  StorageAlertDto,
  TelemetryHistoryResponseDto,
  TelemetryQueryParams,
  UpdateAlertStatusRequest,
} from "@scs/shared-types";
import { apiClient } from "../../api";
import type { ApiResponse } from "../../api/types";

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await request;
  if (!response.data.success) throw new Error("IoT request was not successful");
  return response.data.data;
}

export function fetchDevices(params?: DeviceQueryParams): Promise<DeviceListResponseDto> {
  return unwrap(apiClient.get<ApiResponse<DeviceListResponseDto>>("/iot/devices", { params }));
}

export function fetchDeviceById(id: string): Promise<SensorDeviceDto> {
  return unwrap(apiClient.get<ApiResponse<SensorDeviceDto>>(`/iot/devices/${id}`));
}

export function fetchLatestTelemetry(deviceId: string): Promise<LatestTelemetryDto> {
  return unwrap(apiClient.get<ApiResponse<LatestTelemetryDto>>(`/iot/devices/${deviceId}/latest`));
}

export function fetchTelemetryHistory(
  deviceId: string,
  params?: TelemetryQueryParams,
): Promise<TelemetryHistoryResponseDto> {
  return unwrap(
    apiClient.get<ApiResponse<TelemetryHistoryResponseDto>>(`/iot/devices/${deviceId}/telemetry`, {
      params,
    }),
  );
}

export function fetchAlerts(params?: AlertQueryParams): Promise<AlertListResponseDto> {
  return unwrap(apiClient.get<ApiResponse<AlertListResponseDto>>("/iot/alerts", { params }));
}

export function updateAlertStatus(
  alertId: string,
  input: UpdateAlertStatusRequest,
): Promise<StorageAlertDto> {
  return unwrap(
    apiClient.patch<ApiResponse<StorageAlertDto>>(`/iot/alerts/${alertId}/status`, input),
  );
}
