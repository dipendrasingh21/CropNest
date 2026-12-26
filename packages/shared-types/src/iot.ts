export type AlertSeverity = "INFO" | "WARNING" | "CRITICAL";
export type AlertStatus = "OPEN" | "ACKNOWLEDGED" | "RESOLVED";

export interface SensorDeviceDto {
  id: string;
  facilityId: string;
  facilityName?: string;
  chamberId: string | null;
  chamberName?: string;
  deviceId: string;
  name: string;
  deviceType: string;
  isActive: boolean;
  lastSeenAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RegisterDeviceRequest {
  facilityId: string;
  chamberId?: string;
  deviceId: string;
  name: string;
  deviceType: string;
}

export interface UpdateDeviceRequest {
  name?: string;
  isActive?: boolean;
  chamberId?: string | null;
}

export interface IngestTelemetryRequest {
  deviceId: string;
  temperature?: number;
  humidity?: number;
  co2?: number;
  oxygen?: number;
  doorOpen?: boolean;
  powerOn?: boolean;
  recordedAt?: string;
}

export interface SensorReadingDto {
  id: string;
  deviceId: string;
  temperature: number | null;
  humidity: number | null;
  co2: number | null;
  oxygen: number | null;
  doorOpen: boolean | null;
  powerOn: boolean | null;
  recordedAt: Date;
}

export interface ThresholdBoundsDto {
  temperatureMin: number | null;
  temperatureMax: number | null;
  humidityMin: number | null;
  humidityMax: number | null;
}

export type ClimateConditionStatus = "OPTIMAL" | "WARNING" | "CRITICAL" | "OFFLINE";

export interface LatestTelemetryDto {
  device: SensorDeviceDto;
  latestReading: SensorReadingDto | null;
  thresholds: ThresholdBoundsDto;
  conditionStatus: ClimateConditionStatus;
  activeAlertsCount: number;
}

export interface StorageAlertDto {
  id: string;
  deviceId: string;
  deviceName?: string;
  facilityId?: string;
  facilityName?: string;
  chamberId?: string | null;
  chamberName?: string;
  severity: AlertSeverity;
  status: AlertStatus;
  title: string;
  message: string;
  triggeredValue: number | null;
  thresholdValue: number | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateAlertStatusRequest {
  status: "ACKNOWLEDGED" | "RESOLVED";
}

export interface TelemetryHistoryResponseDto {
  deviceId: string;
  items: SensorReadingDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AlertListResponseDto {
  items: StorageAlertDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DeviceListResponseDto {
  items: SensorDeviceDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DeviceQueryParams {
  facilityId?: string;
  chamberId?: string;
  page?: number;
  pageSize?: number;
}

export interface TelemetryQueryParams {
  page?: number;
  pageSize?: number;
  startDate?: string;
  endDate?: string;
}

export interface AlertQueryParams {
  facilityId?: string;
  deviceId?: string;
  status?: AlertStatus;
  severity?: AlertSeverity;
  page?: number;
  pageSize?: number;
}

export interface GlobalTelemetryQueryParams {
  facilityId?: string;
  chamberId?: string;
  deviceId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
  metric?: "temperature" | "humidity" | "co2" | "oxygen";
}

export interface LatestTelemetryQueryParams {
  deviceId?: string;
  facilityId?: string;
  chamberId?: string;
}
