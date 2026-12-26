export interface PlatformSettingDto {
  id?: string;
  key: string;
  value: unknown;
  category?: string;
  dataType: "string" | "number" | "boolean" | "json";
  isPublic: boolean;
  updatedAt?: Date | string;
}

export type MarketPriceSource = "LOCAL_DATASTORE" | "AGMARKNET" | "ENAM";

export interface MarketPriceConfigDto {
  source: MarketPriceSource;
  baseUrl?: string | null;
  customProviderUrl?: string | null;
  enabled: boolean;
  refreshIntervalMin: number;
  lastSyncAt?: Date | string | null;
  lastSyncStatus?: "SUCCESS" | "FAILED" | "PENDING" | "NEVER";
}

export type MarketPriceSyncJobStatus = "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELLED";

export interface MarketPriceSyncJobDto {
  id: string;
  source: MarketPriceSource;
  status: MarketPriceSyncJobStatus;
  createdAt: Date | string;
  startedAt: Date | string | null;
  completedAt: Date | string | null;
  lastHeartbeatAt: Date | string | null;
  pageSize: number;
  maxPages: number;
  nextOffset: number;
  pagesFetched: number;
  recordsReceived: number;
  recordsValidated: number;
  recordsPersisted: number;
  recordsInserted: number;
  recordsUpdated: number;
  recordsRejected: number;
  recordsUnmatched: number;
  newCropsCreated: number;
  newVarietiesCreated: number;
  newMandisAdded: number;
  totalRecords: number | null;
  stateCoverage: string[];
  districtCoverage: string[];
  retryCount: number;
  errorCode: string | null;
  errorMessage: string | null;
  rejectedRecordCount: number;
}

export interface MarketPriceSyncRejectedRecordDto {
  id: string;
  jobId: string;
  offset: number;
  recordIndex: number;
  errorCode: string;
  summary: string;
  record: unknown;
  createdAt: Date | string;
}

export interface StorageHubConfigDto {
  defaultDiscoveryMode: "GEO" | "DISTRICT" | "STATE" | "MANUAL";
  defaultHubSelectionRule: "CLOSEST" | "CHEAPEST" | "BEST_RATED" | "HIGHEST_CAPACITY";
  requireVerifiedFacilities: boolean;
  defaultOperationalStatus: string;
}

export interface PlatformConfigPreviewDto {
  changed: Array<{
    key: string;
    before: unknown;
    after: unknown;
  }>;
  unchanged: string[];
}

export interface ResetSettingsDto {
  confirmed: boolean;
}

export interface SystemHealthSubsystemDto {
  name: "API" | "DATABASE" | "REDIS" | "NOTIFICATION" | "ANALYTICS" | "MARKET_PRICE" | "IOT";
  status: "OPERATIONAL" | "DEGRADED" | "UNAVAILABLE" | "NOT_CONFIGURED";
  message?: string;
  checkedAt: Date | string;
}

export interface SystemHealthDto {
  overall: "OPERATIONAL" | "DEGRADED" | "UNAVAILABLE";
  subsystems: SystemHealthSubsystemDto[];
  checkedAt: Date | string;
}
