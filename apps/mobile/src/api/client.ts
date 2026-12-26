import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import type { RefreshResponseDto, RefreshTokenRequest } from "@scs/shared-types";
import { API_BASE_URL } from "../config";
import {
  getAccessToken as getStoreAccessToken,
  getRefreshToken,
  useAuthStore,
} from "../stores/auth.store";
import type { ApiErrorLike, ApiResponse } from "./types";

const DEFAULT_TIMEOUT_MS = 15000;

export interface RequestOptions extends AxiosRequestConfig {
  skipAuth?: boolean;
  skipRefresh?: boolean;
}

export type ApiRequestResult<T> = Promise<T>;

type MobileRequestConfig = InternalAxiosRequestConfig & {
  authAttached?: boolean;
  skipAuth?: boolean;
  skipRefresh?: boolean;
  authRetry?: boolean;
};

let refreshInFlight: Promise<string> | null = null;

export function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: API_BASE_URL,
    timeout: DEFAULT_TIMEOUT_MS,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  });

  client.interceptors.request.use((config) => {
    const requestConfig = { ...config } as MobileRequestConfig;

    if (!requestConfig.headers) {
      requestConfig.headers = new AxiosHeaders();
    }

    if (!requestConfig.headers.get("Authorization") && !requestConfig.skipAuth) {
      const accessToken = getAccessToken();

      if (accessToken) {
        requestConfig.headers.set("Authorization", `Bearer ${accessToken}`);
        requestConfig.authAttached = true;
      }
    } else if (requestConfig.headers.get("Authorization")) {
      requestConfig.authAttached = true;
    }

    return requestConfig;
  });

  client.interceptors.response.use(
    (response: AxiosResponse) => response,
    async (error: AxiosError) => {
      const requestConfig = error.config as MobileRequestConfig | undefined;

      if (
        error.response?.status === 401 &&
        requestConfig?.authAttached &&
        !requestConfig.authRetry &&
        !requestConfig.skipRefresh
      ) {
        try {
          const accessToken = await refreshAccessToken();
          requestConfig.authRetry = true;
          requestConfig.headers = AxiosHeaders.from(requestConfig.headers);
          requestConfig.headers.set("Authorization", `Bearer ${accessToken}`);
          return client.request(requestConfig);
        } catch (refreshError) {
          if (refreshError instanceof AxiosError) {
            if (refreshError.response?.status === 401 || refreshError.response?.status === 403) {
              useAuthStore.getState().clearSession();
            }
            return Promise.reject(normalizeApiError(refreshError));
          }
          return Promise.reject(refreshError);
        }
      }

      const normalized = normalizeApiError(error);
      return Promise.reject(normalized);
    },
  );

  return client;
}

export function getAccessToken(): string | null {
  return accessTokenProvider?.() ?? null;
}

export function setAccessTokenProvider(provider: () => string | null): void {
  accessTokenProvider = provider;
}

let accessTokenProvider: (() => string | null) | null = null;

setAccessTokenProvider(getStoreAccessToken);

export async function refreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = requestRefresh().finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
}

async function requestRefresh(): Promise<string> {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    throw new Error("No refresh session available");
  }

  const response = await axios.post<
    ApiResponse<RefreshResponseDto>,
    AxiosResponse<ApiResponse<RefreshResponseDto>>,
    RefreshTokenRequest
  >(
    `${API_BASE_URL}/auth/refresh`,
    { refreshToken },
    {
      headers: { Accept: "application/json", "Content-Type": "application/json" },
    },
  );

  if (!response.data.success) {
    throw new Error("Refresh failed");
  }

  const user = useAuthStore.getState().user;

  if (!user) {
    throw new Error("Refresh session user unavailable");
  }

  await useAuthStore.getState().setSession({
    accessToken: response.data.data.accessToken,
    refreshToken: response.data.data.refreshToken,
    user,
  });
  return response.data.data.accessToken;
}

function normalizeApiError(error: AxiosError): ApiErrorLike {
  if (!error.response) {
    return {
      type: "network",
      message: "Network error. Please try again.",
      status: 0,
    };
  }

  const status = error.response.status;
  const payload = error.response.data as Partial<ApiResponse<unknown>> | undefined;
  const errorBody =
    typeof payload === "object" &&
    payload &&
    "error" in payload &&
    payload.error &&
    typeof payload.error === "object"
      ? (payload.error as { code?: string; message?: string; details?: unknown })
      : undefined;

  if (status === 400) {
    return {
      type: "validation",
      code: errorBody?.code,
      message: errorBody?.message ?? "Request validation failed.",
      status,
      details: errorBody?.details,
    };
  }

  if (status === 401) {
    return {
      type: "authentication",
      code: errorBody?.code,
      message: errorBody?.message ?? "Authentication required.",
      status,
      details: errorBody?.details,
    };
  }

  if (status === 403) {
    return {
      type: "authorization",
      code: errorBody?.code,
      message: errorBody?.message ?? "You are not allowed to perform this action.",
      status,
      details: errorBody?.details,
    };
  }

  if (status >= 500) {
    return {
      type: "server",
      code: errorBody?.code,
      message: errorBody?.message ?? "Server error. Please try again later.",
      status,
      details: errorBody?.details,
    };
  }

  return {
    type: "unknown",
    code: errorBody?.code,
    message: errorBody?.message ?? "Unexpected error.",
    status,
    details: errorBody?.details,
  };
}

export const apiClient = createApiClient();
