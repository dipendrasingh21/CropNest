export type AuditLogAction =
  | "USER_BANNED"
  | "USER_RESTORED"
  | "USER_ROLE_CHANGED"
  | "PASSWORD_CHANGED"
  | "SESSIONS_REVOKED"
  | "FEE_CHANGED"
  | "SETTINGS_CHANGED"
  | "MARKET_PRICE_CONFIG_CHANGED"
  | "STORAGE_HUB_CONFIG_CHANGED"
  | "NOTIFICATION_PREFS_CHANGED"
  | "CACHE_CLEARED"
  | "SETTINGS_RESET"
  | "MARKET_PRICE_SYNC_TRIGGERED"
  | "PROFILE_UPDATED";

export interface AuditLogDto {
  id: string;
  userId?: string | null;
  actorEmail?: string | null;
  actorName?: string | null;
  action: AuditLogAction | string;
  entity: string;
  entityId?: string | null;
  oldData?: unknown;
  newData?: unknown;
  reason?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: Date | string;
}

export interface AuditLogListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  action?: AuditLogAction | string;
  actorId?: string;
  from?: Date | string;
  to?: Date | string;
}

export interface AuditLogListResponse {
  items: AuditLogDto[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}
