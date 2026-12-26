import type { PublicUserDto, UserRole } from "./user";

export interface RegisterRequest {
  name: string;
  email?: string;
  phone?: string;
  password: string;
  confirmPassword: string;
}

export interface LoginRequest {
  email?: string;
  phone?: string;
  password: string;
}

export interface LoginResponseDto {
  user: PublicUserDto;
  accessToken: string;
  tokenType: "Bearer";
  refreshToken: string;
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
