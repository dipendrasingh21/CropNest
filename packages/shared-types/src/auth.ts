import type { PublicUserDto, UserRole } from "./user";

export type AuthPermission =
  | "FULL_CONTROL"
  | "USER_MANAGEMENT"
  | "DATA_REQUEST_MANAGEMENT"
  | "COMMISSION_CONFIG"
  | "ROLE_ASSIGNMENT"
  | "DISPUTE_MANAGEMENT"
  | "ORDER_HANDOFF"
  | "TRANSPORT_MANAGEMENT"
  | "ESCROW_MANAGEMENT"
  | "PAYOUT_APPROVAL"
  | "MARKET_PRICE_SYNC"
  | "VERIFICATION_REVIEW"
  | "IOT_MONITORING"
  | "TICKET_MANAGEMENT"
  | "AUDIT_LOG_VIEW"
  | "CONFIGURATION";

export interface RegisterRequest {
  name: string;
  email?: string;
  phone?: string;
  username?: string;
  password: string;
  confirmPassword: string;
}

export interface LoginRequest {
  identifier?: string;
  email?: string;
  phone?: string;
  password: string;
  captchaToken?: string;
}

export interface LoginResponseDto {
  user: PublicUserDto;
  role: UserRole;
  permissions: AuthPermission[];
  accessToken: string;
  tokenType: "Bearer";
  refreshToken: string;
}

export interface AuthMeResponseDto {
  userId: string;
  role: UserRole;
  permissions: AuthPermission[];
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshResponseDto {
  accessToken: string;
  tokenType: "Bearer";
  refreshToken: string;
}

export interface LogoutResponseDto {
  loggedOut: true;
}

export interface TokenPairDto {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
}

export interface JwtAccessPayload {
  sub: string;
  role: UserRole;
  scopeKey?: string;
  type: "access";
  iat?: number;
  exp?: number;
  jti?: string;
}

export type VerifiedJwtAccessPayload = JwtAccessPayload & {
  iat: number;
  exp: number;
};

export interface JwtRefreshPayload {
  sub: string;
  role: UserRole;
  scopeKey?: string;
  type: "refresh";
  iat?: number;
  exp?: number;
  jti?: string;
}

export interface AuthSessionDto {
  user: PublicUserDto;
  tokens: TokenPairDto;
}
