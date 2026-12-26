import type { QueryClient } from "@tanstack/react-query";
import type { AxiosResponse } from "axios";
import type {
  LoginRequest,
  LoginResponseDto,
  LogoutResponseDto,
  PublicUserDto,
  RefreshResponseDto,
  RefreshTokenRequest,
  RegisterRequest,
} from "@scs/shared-types";
import { apiClient, refreshAccessToken, type RequestOptions } from "../api";
import type { ApiErrorLike, ApiResponse } from "../api/types";
import { useAuthStore } from "../stores/auth.store";

export async function establishSession(loginResponse: LoginResponseDto): Promise<void> {
  await useAuthStore.getState().setSession({
    accessToken: loginResponse.accessToken,
    refreshToken: loginResponse.refreshToken,
    user: loginResponse.user,
  });
}

export async function login(input: LoginRequest): Promise<LoginResponseDto> {
  const response = await apiClient.post<
    ApiResponse<LoginResponseDto>,
    AxiosResponse<ApiResponse<LoginResponseDto>>,
    LoginRequest
  >("/auth/login", input);

  if (!response.data.success) {
    throw new Error("Login response was not successful");
  }

  await establishSession(response.data.data);
  return response.data.data;
}

export async function register(input: RegisterRequest): Promise<PublicUserDto> {
  const response = await apiClient.post<
    ApiResponse<PublicUserDto>,
    AxiosResponse<ApiResponse<PublicUserDto>>,
    RegisterRequest
  >("/auth/register", input);

  if (!response.data.success) {
    throw new Error("Registration response was not successful");
  }

  return response.data.data;
}

export interface AuthenticatedUserContext {
  userId: string;
  role: PublicUserDto["role"];
}

export async function getMe(): Promise<AuthenticatedUserContext> {
  const response = await apiClient.get<ApiResponse<AuthenticatedUserContext>>("/auth/me");

  if (!response.data.success) {
    throw new Error("Session verification was not successful");
  }

  return response.data.data;
}

export function getAuthErrorMessage(error: unknown): string {
  const apiError =
    typeof error === "object" && error !== null ? (error as Partial<ApiErrorLike>) : {};

  if (apiError.type === "network" || apiError.status === 0) {
    return "Unable to connect to the server. Check your connection and try again.";
  }

  if (apiError.code === "INVALID_CREDENTIALS" || apiError.status === 401) {
    return "The email or password is incorrect.";
  }

  if (apiError.status === 409) {
    return "This email or phone number is already registered.";
  }

  if (apiError.status === 400 || apiError.status === 422) {
    return "Please check your details and try again.";
  }

  if (apiError.status === 403) {
    return "This account is not allowed to sign in.";
  }

  if (apiError.status === 429) {
    return "Too many attempts. Please wait and try again.";
  }

  return "Something went wrong. Please try again.";
}

export async function refreshSession(): Promise<RefreshResponseDto> {
  try {
    const accessToken = await refreshAccessToken();
    const refreshToken = useAuthStore.getState().refreshToken;

    if (!refreshToken) {
      throw new Error("Refresh session unavailable");
    }

    return { accessToken, refreshToken, tokenType: "Bearer" };
  } catch (error) {
    useAuthStore.getState().clearSession();
    throw error;
  }
}

export async function logout(queryClient?: QueryClient): Promise<void> {
  const refreshToken = useAuthStore.getState().refreshToken;

  try {
    if (refreshToken) {
      await apiClient.post<
        ApiResponse<LogoutResponseDto>,
        ApiResponse<LogoutResponseDto>,
        RefreshTokenRequest
      >("/auth/logout", { refreshToken }, { skipAuth: true, skipRefresh: true } as RequestOptions);
    }
  } finally {
    useAuthStore.getState().clearSession();
    clearAuthenticatedQueries(queryClient);
  }
}

function clearAuthenticatedQueries(queryClient?: QueryClient): void {
  if (!queryClient) {
    return;
  }

  void queryClient.removeQueries({
    predicate: (query) => query.meta?.requiresAuth === true,
  });
}
