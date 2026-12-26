import crypto from "crypto";
import { env } from "../../config/env";

const DURATION_PATTERN = /^(\d+(?:\.\d+)?)\s*(ms|s|m|h|d|w|y)$/;
const DURATION_IN_MILLISECONDS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
  y: 365.25 * 24 * 60 * 60 * 1000,
};

export function createRefreshToken(): string {
  return crypto.randomBytes(48).toString("base64url");
}

export function getRefreshTokenExpiresAt(from = new Date()): Date {
  const match = DURATION_PATTERN.exec(env.jwtRefreshExpiresIn);
  const amount = Number(match?.[1]);
  const unit = match?.[2];
  const multiplier = unit ? DURATION_IN_MILLISECONDS[unit] : undefined;

  if (!Number.isFinite(amount) || !multiplier) {
    throw new Error("Invalid refresh token duration");
  }

  return new Date(from.getTime() + amount * multiplier);
}
