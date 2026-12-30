import axios, { AxiosError, AxiosHeaders, type AxiosRequestConfig } from "axios";
import type {
  AuthMeResponseDto,
  LoginResponseDto,
  LogoutResponseDto,
  PublicUserDto,
  MarketPriceConfigDto,
  MarketPriceCoverageDto,
  MarketPriceSyncJobDto,
  MarketPriceSyncRejectedRecordDto,
  StorageHubConfigDto,
  PlatformConfigPreviewDto,
  ResetSettingsDto,
  SystemHealthDto,
  CommissionUpdateRequest,
  CommissionDto,
  NotificationPreferenceDto,
  NotificationPreferenceUpdateDto,
  UpdateAdminProfileRequest,
  ChangePasswordRequest,
  RevokeSessionsRequest,
  UserAdminDetailDto,
  UserBanRequest,
  UserRestoreRequest,
  UserAppealReviewRequest,
  UserRoleChangeRequest,
  AuditLogListParams,
  UserQueryParams,
  UserListResponse,
  RefreshResponseDto,
  RefreshTokenRequest,
  MarketPriceQueryParams,
  UpdateAlertStatusRequest,
} from "@scs/shared-types";
import {
  clearStoredSession,
  readStoredSession,
  rotateStoredTokens,
  writeStoredSession,
} from "@/utils/session";

export type ApiClientError = Error & {
  status?: number;
  code?: string;
  details?: unknown;
};

type WebAdminRequestConfig = AxiosRequestConfig & {
  authAttached?: boolean;
  authRetry?: boolean;
  authToken?: string;
};

const API_BASE_URL = import.meta.env.VITE_API_URL as string | undefined;
const refreshRequests = new Map<string, Promise<RefreshResponseDto>>();

if (!API_BASE_URL) {
  throw new Error(
    "VITE_API_URL is not configured. Please set this environment variable. " +
      "For development, use: VITE_API_URL=http://localhost:3000/api/v1",
  );
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const session = readStoredSession();
  const headers = config.headers ? AxiosHeaders.from(config.headers) : new AxiosHeaders();
  const requestConfig = config as WebAdminRequestConfig;

  const isPublicAuthRoute = config.url === "/auth/login" || config.url === "/auth/register";
  if (session && !isPublicAuthRoute && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${session.accessToken}`);
    requestConfig.authAttached = true;
    requestConfig.authToken = session.accessToken;
  }

  config.headers = headers;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ success?: boolean; error?: { code?: string; message?: string } }>) => {
    const status = error.response?.status;
    const requestConfig = error.config as WebAdminRequestConfig | undefined;

    if (status === 401 && requestConfig?.authAttached && requestConfig.authRetry) {
      const currentSession = readStoredSession();
      if (currentSession?.accessToken === requestConfig.authToken) {
        handleUnauthorizedSession();
      }
      return Promise.reject(normalizeError(error));
    }

    if (
      status === 401 &&
      requestConfig?.authAttached &&
      !requestConfig.authRetry &&
      requestConfig.authToken
    ) {
      const session = readStoredSession();
      if (!session || session.accessToken !== requestConfig.authToken) {
        return Promise.reject(normalizeError(error));
      }

      try {
        const refreshed = await refreshAdminSession(session.refreshToken);
        const currentSession = readStoredSession();
        if (!currentSession || currentSession.refreshToken !== refreshed.refreshToken) {
          return Promise.reject(normalizeError(error));
        }

        requestConfig.authRetry = true;
        requestConfig.authToken = refreshed.accessToken;
        const headers = new AxiosHeaders();
        Object.entries(requestConfig.headers ?? {}).forEach(([name, value]) => {
          if (value !== undefined) headers.set(name, value);
        });
        headers.set("Authorization", `Bearer ${refreshed.accessToken}`);
        requestConfig.headers = headers;
        return apiClient.request(requestConfig);
      } catch (refreshError) {
        if (
          refreshError instanceof AxiosError &&
          (refreshError.response?.status === 401 || refreshError.response?.status === 403)
        ) {
          const currentSession = readStoredSession();
          if (currentSession?.refreshToken === session.refreshToken) {
            handleUnauthorizedSession();
          }
        }

        return Promise.reject(
          refreshError instanceof AxiosError ? normalizeError(refreshError) : refreshError,
        );
      }
    }

    return Promise.reject(normalizeError(error));
  },
);

async function refreshAdminSession(refreshToken: string): Promise<RefreshResponseDto> {
  const existingRequest = refreshRequests.get(refreshToken);
  if (existingRequest) return existingRequest;

  const request = axios
    .post<{ data: RefreshResponseDto }>(
      `${API_BASE_URL}/auth/refresh`,
      { refreshToken } satisfies RefreshTokenRequest,
      {
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
      },
    )
    .then(({ data }) => {
      const currentSession = readStoredSession();
      if (!currentSession || currentSession.refreshToken !== refreshToken) {
        throw new Error("The admin session changed while its token was refreshing.");
      }

      const refreshed = data.data;
      rotateStoredTokens(refreshed.accessToken, refreshed.refreshToken);
      return refreshed;
    })
    .finally(() => {
      if (refreshRequests.get(refreshToken) === request) {
        refreshRequests.delete(refreshToken);
      }
    });

  refreshRequests.set(refreshToken, request);
  return request;
}

export function handleUnauthorizedSession(): void {
  clearStoredSession();
  if (typeof window === "undefined" || window.location.pathname === "/login") return;
  window.dispatchEvent(new Event("cropnest:auth-expired"));
}

function normalizeError(
  error: AxiosError<{ success?: boolean; error?: { code?: string; message?: string } }>,
): ApiClientError {
  const responseStatus = error.response?.status;
  const payload = error.response?.data;
  const message = payload?.error?.message ?? error.message ?? "Request failed.";

  const normalized = new Error(message) as ApiClientError;
  normalized.status = responseStatus;
  normalized.code = payload?.error?.code;
  normalized.details = payload?.error;
  return normalized;
}

async function requestApi<T>(
  method: "get" | "post" | "put" | "delete" | "patch",
  url: string,
  data?: unknown,
  params?: Record<string, string | number | undefined>,
  headers?: AxiosRequestConfig["headers"],
): Promise<T> {
  const response = await apiClient.request<{ data: T }>({
    method,
    url,
    data,
    params,
    headers,
  });

  return response.data.data as T;
}

export async function loginAdmin(credentials: {
  identifier: string;
  password: string;
  captchaToken?: string;
}): Promise<LoginResponseDto> {
  const trimmed = credentials.identifier.trim();

  if (!trimmed) {
    throw Object.assign(new Error("Email, phone, username, or login ID is required."), {
      status: 400,
      code: "VALIDATION_ERROR",
    });
  }

  return requestApi<LoginResponseDto>("post", "/auth/login", {
    identifier: trimmed,
    password: credentials.password,
    ...(credentials.captchaToken ? { captchaToken: credentials.captchaToken } : {}),
  });
}

export async function logoutAdmin(refreshToken: string): Promise<LogoutResponseDto> {
  const response = await axios.post<{ data: LogoutResponseDto }>(
    `${API_BASE_URL}/auth/logout`,
    { refreshToken } satisfies RefreshTokenRequest,
    {
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    },
  );

  return response.data.data;
}

export async function fetchCurrentUser(): Promise<PublicUserDto | null> {
  const session = readStoredSession();
  if (!session) return null;

  try {
    const me = await requestApi<AuthMeResponseDto>("get", "/auth/me");
    if (me.userId !== session.user.id) {
      clearStoredSession();
      return null;
    }

    const user = {
      ...session.user,
      id: me.userId,
      role: me.role,
    };
    writeStoredSession({ ...session, user });
    return user;
  } catch {
    return null;
  }
}

export async function fetchPlatformAnalytics<T>(): Promise<T> {
  return requestApi<T>("get", "/analytics/platform");
}

export async function fetchUsers<T>(): Promise<T> {
  return requestApi<T>("get", "/users");
}

export async function fetchStorageFacilities<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/storage/facilities", undefined, params);
}

export async function fetchStorageFacility<T>(facilityId: string): Promise<T> {
  return requestApi<T>("get", `/storage/facilities/${facilityId}`);
}

export async function fetchAdminFacilities<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/admin/facilities", undefined, params);
}

export async function fetchAdminFacility<T>(facilityId: string): Promise<T> {
  return requestApi<T>("get", `/admin/facilities/${facilityId}`);
}

export async function updateAdminFacility<T>(facilityId: string, body: unknown): Promise<T> {
  return requestApi<T>("patch", `/admin/facilities/${facilityId}`, body);
}

export async function fetchDisputes<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/disputes", undefined, params);
}

export async function fetchDisputeDetail<T>(disputeId: string): Promise<T> {
  return requestApi<T>("get", `/disputes/${disputeId}`);
}

export async function updateDisputeStatus<T>(
  disputeId: string,
  payload: { status: string; resolution?: string },
): Promise<T> {
  return requestApi<T>("patch", `/disputes/${disputeId}/status`, payload);
}

export async function fetchDevices<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/iot/devices", undefined, params);
}

export async function fetchAlerts<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/iot/alerts", undefined, params);
}

export async function updateAlertStatus<T>(
  alertId: string,
  payload: UpdateAlertStatusRequest,
): Promise<T> {
  return requestApi<T>("patch", `/iot/alerts/${alertId}/status`, payload);
}

export async function fetchTelemetry<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/iot/telemetry", undefined, params);
}

export async function fetchMarketPrices<T>(params?: MarketPriceQueryParams): Promise<T> {
  return requestApi<T>("get", "/market-prices", undefined, { ...params });
}

export async function createMarketPrice<T>(body: unknown): Promise<T> {
  return requestApi<T>("post", "/market-prices", body);
}

export async function updateMarketPrice<T>(id: string, body: unknown): Promise<T> {
  return requestApi<T>("patch", `/market-prices/${id}`, body);
}

export async function deleteMarketPrice<T>(id: string): Promise<T> {
  return requestApi<T>("delete", `/market-prices/${id}`);
}

export async function fetchLatestMarketPrice<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/market-prices/latest", undefined, params);
}

export async function fetchNotifications<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/notifications", undefined, params);
}

export async function fetchUnreadCount<T>(): Promise<T> {
  return requestApi<T>("get", "/notifications/unread/count");
}

export async function markNotificationRead<T>(notificationId: string): Promise<T> {
  return requestApi<T>("patch", `/notifications/${notificationId}/read`);
}

export async function markAllNotificationsRead<T>(): Promise<T> {
  return requestApi<T>("patch", "/notifications/read-all");
}

export async function fetchAdminOrders<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/admin/orders", undefined, params);
}

export async function fetchAdminOrder<T>(orderId: string): Promise<T> {
  return requestApi<T>("get", `/admin/orders/${orderId}`);
}

export async function updateAdminOrderStatus<T>(
  orderId: string,
  payload: { status: string },
): Promise<T> {
  return requestApi<T>("patch", `/admin/orders/${orderId}/status`, payload);
}

export async function resolveAdminOrderReport<T>(
  orderId: string,
  payload: { decision: "ACCEPT" | "REJECT"; notes: string },
): Promise<T> {
  return requestApi<T>("post", `/admin/orders/${orderId}/report/resolve`, payload);
}

export async function fetchAdminPayments<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/admin/payments", undefined, params);
}

export async function fetchAdminPayment<T>(paymentId: string): Promise<T> {
  return requestApi<T>("get", `/admin/payments/${paymentId}`);
}

export async function updateAdminPaymentStatus<T>(
  paymentId: string,
  payload: { status: string; auditReason: string; mfaCode: string },
): Promise<T> {
  const { status, auditReason, mfaCode } = payload;
  return requestApi<T>("patch", `/admin/payments/${paymentId}/status`, { status }, undefined, {
    "x-audit-reason": auditReason,
    "x-mfa-code": mfaCode,
  });
}

export async function fetchAdminFpoPayouts<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/admin/fpo/payouts", undefined, params);
}

export async function reviewAdminFpoPayout<T>(
  payoutId: string,
  payload: { status: "APPROVED" | "REJECTED"; reviewNote: string },
): Promise<T> {
  return requestApi<T>("patch", `/admin/fpo/payouts/${payoutId}/review`, payload);
}

export async function recordAdminFpoPayout<T>(
  payoutId: string,
  payload: { paymentReference: string },
): Promise<T> {
  return requestApi<T>("patch", `/admin/fpo/payouts/${payoutId}/paid`, payload);
}

export async function fetchAdminFpoOrganizations<T>(): Promise<T> {
  return requestApi<T>("get", "/admin/fpo/organizations");
}

export async function createAdminFpoOrganization<T>(payload: {
  name: string;
  managerUserId: string;
  registrationNumber?: string;
}): Promise<T> {
  return requestApi<T>("post", "/admin/fpo/organizations", payload);
}

export async function updateAdminFpoVerification<T>(
  fpoId: string,
  payload: { verificationStatus: "PENDING" | "VERIFIED" | "REJECTED" },
): Promise<T> {
  return requestApi<T>("patch", `/admin/fpo/organizations/${fpoId}/verification`, payload);
}

export async function fetchAdminTransports<T>(
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  return requestApi<T>("get", "/admin/transports", undefined, params);
}

export async function fetchAdminTransport<T>(transportId: string): Promise<T> {
  return requestApi<T>("get", `/admin/transports/${transportId}`);
}

export async function updateAdminTransportStatus<T>(
  transportId: string,
  payload: { status: string },
): Promise<T> {
  return requestApi<T>("patch", `/admin/transports/${transportId}/status`, payload);
}

export async function getAdminProfile(): Promise<PublicUserDto> {
  return requestApi<PublicUserDto>("get", "/admin/settings/profile");
}

export async function updateAdminProfile(body: UpdateAdminProfileRequest): Promise<PublicUserDto> {
  return requestApi<PublicUserDto>("patch", "/admin/settings/profile", body);
}

export async function changeAdminPassword(
  body: ChangePasswordRequest,
): Promise<{ updated: boolean }> {
  return requestApi<{ updated: boolean }>("post", "/admin/settings/change-password", body);
}

export async function revokeAllAdminSessions(
  body: RevokeSessionsRequest,
): Promise<{ revoked: number; requireLogout: boolean }> {
  return requestApi<{ revoked: number; requireLogout: boolean }>(
    "post",
    "/admin/settings/revoke-sessions",
    body,
  );
}

export async function getMarketPriceConfig(): Promise<MarketPriceConfigDto> {
  return requestApi<MarketPriceConfigDto>("get", "/admin/settings/market-price");
}

export async function getMarketPriceCoverage(): Promise<MarketPriceCoverageDto> {
  return requestApi<MarketPriceCoverageDto>("get", "/admin/settings/market-price/coverage");
}

export async function updateMarketPriceConfig(
  body: Partial<MarketPriceConfigDto>,
): Promise<MarketPriceConfigDto> {
  return requestApi<MarketPriceConfigDto>("put", "/admin/settings/market-price", body);
}

export async function syncMarketPricesNow(): Promise<{
  performed: boolean;
  message: string;
  job?: MarketPriceSyncJobDto;
}> {
  return requestApi("post", "/admin/settings/market-price/sync");
}

export async function getActiveMarketPriceSyncJob(): Promise<MarketPriceSyncJobDto | null> {
  return requestApi("get", "/admin/settings/market-price/sync/active");
}

export async function getMarketPriceSyncJobs<
  T = {
    items: MarketPriceSyncJobDto[];
    total: number;
    page: number;
    pageSize: number;
  },
>(page = 1, pageSize = 20): Promise<T> {
  return requestApi<T>("get", "/admin/settings/market-price/sync/jobs", undefined, {
    page,
    pageSize,
  });
}

export async function getMarketPriceSyncRejectedRecords<
  T = {
    items: MarketPriceSyncRejectedRecordDto[];
    total: number;
    page: number;
    pageSize: number;
  },
>(jobId: string, page = 1, pageSize = 50): Promise<T> {
  return requestApi<T>(
    "get",
    `/admin/settings/market-price/sync/jobs/${encodeURIComponent(jobId)}/rejected`,
    undefined,
    { page, pageSize },
  );
}

export async function retryMarketPriceSyncJob(jobId: string): Promise<MarketPriceSyncJobDto> {
  return requestApi(
    "post",
    `/admin/settings/market-price/sync/jobs/${encodeURIComponent(jobId)}/retry`,
  );
}

export async function cancelMarketPriceSyncJob(jobId: string): Promise<MarketPriceSyncJobDto> {
  return requestApi(
    "post",
    `/admin/settings/market-price/sync/jobs/${encodeURIComponent(jobId)}/cancel`,
  );
}

export async function getStorageHubConfig(): Promise<StorageHubConfigDto> {
  return requestApi<StorageHubConfigDto>("get", "/admin/settings/storage-hub");
}

export async function updateStorageHubConfig(
  body: Partial<StorageHubConfigDto>,
): Promise<StorageHubConfigDto> {
  return requestApi<StorageHubConfigDto>("put", "/admin/settings/storage-hub", body);
}

export async function getCommissionConfig(): Promise<CommissionDto[]> {
  return requestApi<CommissionDto[]>("get", "/admin/settings/commissions");
}

export async function updateCommissionConfig(
  body: CommissionUpdateRequest[],
): Promise<CommissionDto[]> {
  return requestApi<CommissionDto[]>("put", "/admin/settings/commissions", body);
}

export async function getNotificationPreferences(): Promise<NotificationPreferenceDto[]> {
  return requestApi<NotificationPreferenceDto[]>("get", "/admin/settings/notification-preferences");
}

export async function updateNotificationPreferences(
  body: NotificationPreferenceUpdateDto[],
): Promise<NotificationPreferenceDto[]> {
  return requestApi<NotificationPreferenceDto[]>(
    "put",
    "/admin/settings/notification-preferences",
    body,
  );
}

export async function getSystemHealth(): Promise<SystemHealthDto> {
  return requestApi<SystemHealthDto>("get", "/admin/system/health");
}

export async function clearAppCacheAdmin(): Promise<{
  performed: boolean;
  reason?: string;
  keysCleared?: number;
}> {
  return requestApi<{ performed: boolean; reason?: string; keysCleared?: number }>(
    "post",
    "/admin/system/cache/clear",
  );
}

export async function resetSettingsPreview(): Promise<PlatformConfigPreviewDto> {
  return requestApi<PlatformConfigPreviewDto>("get", "/admin/settings/reset/preview");
}

export async function resetSettingsConfirm(
  body: ResetSettingsDto,
): Promise<{ reset: boolean; changed: number; deleted: number; commissionsReset: number }> {
  return requestApi<{ reset: boolean; changed: number; deleted: number; commissionsReset: number }>(
    "post",
    "/admin/settings/reset/confirm",
    body,
  );
}

export async function fetchUsersFiltered(
  params: Partial<UserQueryParams & { page: number; pageSize: number }>,
): Promise<UserListResponse> {
  return requestApi<UserListResponse>("get", "/admin/users", undefined, params as any);
}

export async function verifySuperAdminPassword(password: string): Promise<{ verified: boolean }> {
  return requestApi<{ verified: boolean }>("post", "/admin/auth/verify-password", { password });
}

export async function createAdminUser(input: {
  name: string;
  email: string;
  password: string;
  role: "ADMIN";
  superAdminPassword: string;
}): Promise<PublicUserDto> {
  return requestApi<PublicUserDto>("post", "/admin/users/create-admin", input);
}

export async function fetchUserDetailAdmin(userId: string): Promise<UserAdminDetailDto> {
  return requestApi<UserAdminDetailDto>("get", `/admin/users/${userId}`);
}

export async function updateManagedUserAdmin(
  userId: string,
  input: { name?: string; email?: string | null; phone?: string | null },
): Promise<PublicUserDto> {
  return requestApi<PublicUserDto>("patch", `/admin/users/${userId}`, input);
}

export async function revokeManagedAdminSessions(
  userId: string,
): Promise<{ revoked: number; requireLogout: boolean }> {
  return requestApi<{ revoked: number; requireLogout: boolean }>(
    "post",
    "/admin/settings/revoke-sessions",
    {
      targetUserId: userId,
    } satisfies RevokeSessionsRequest,
  );
}

export async function banUserAdmin(userId: string, body: UserBanRequest): Promise<PublicUserDto> {
  return requestApi<PublicUserDto>("post", `/admin/users/${userId}/ban`, body);
}

export async function blockUserAdmin(userId: string, reason: string): Promise<PublicUserDto> {
  return requestApi<PublicUserDto>("post", `/admin/users/${userId}/block`, { reason });
}

export async function restoreUserAdmin(
  userId: string,
  body: UserRestoreRequest,
): Promise<PublicUserDto> {
  return requestApi<PublicUserDto>("post", `/admin/users/${userId}/restore`, body);
}

export async function reviewUserAppealAdmin(
  userId: string,
  body: UserAppealReviewRequest,
): Promise<PublicUserDto> {
  return requestApi<PublicUserDto>("patch", `/admin/users/${userId}/appeal`, body);
}

export async function changeUserRoleAdmin(
  userId: string,
  body: UserRoleChangeRequest,
): Promise<PublicUserDto> {
  return requestApi<PublicUserDto>("patch", `/admin/users/${userId}/role`, body);
}

export async function fetchAuditLogs(
  params: Partial<AuditLogListParams & { page: number; pageSize: number }>,
): Promise<{
  items: import("@scs/shared-types").AuditLogDto[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}> {
  return requestApi<{
    items: import("@scs/shared-types").AuditLogDto[];
    total: number;
    page: number;
    pageSize: number;
    hasMore: boolean;
  }>("get", "/admin/audit-logs", undefined, params as any);
}

export { apiClient };
