import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

console.log("Agmarknet Key Loaded:", Boolean(process.env.AGMARKNET_API_KEY));

const environmentSchema = z
  .object({
    DATABASE_URL: z
      .string()
      .trim()
      .min(1, "must be provided")
      .refine((value) => {
        try {
          const url = new URL(value);

          return (
            (url.protocol === "postgresql:" || url.protocol === "postgres:") &&
            url.hostname.length > 0
          );
        } catch {
          return false;
        }
      }, "must be a PostgreSQL connection URL"),
    NODE_ENV: z.enum(["development", "test", "production"], {
      errorMap: () => ({ message: "must be development, test, or production" }),
    }),
    PORT: z.coerce.number().int().min(1).max(65535),
    JWT_SECRET: z.string().trim().min(32, "must be at least 32 characters long"),
    JWT_REFRESH_SECRET: z.string().trim().min(32, "must be at least 32 characters long"),
    JWT_ACCESS_EXPIRES_IN: z
      .string()
      .trim()
      .min(1, "must be provided")
      .regex(/^(?:[1-9]\d*)(?:\.\d+)?\s*(?:ms|s|m|h|d|w|y)$/, "must be a valid duration"),
    JWT_REFRESH_EXPIRES_IN: z
      .string()
      .trim()
      .min(1, "must be provided")
      .regex(/^(?:[1-9]\d*)(?:\.\d+)?\s*(?:ms|s|m|h|d|w|y)$/, "must be a valid duration"),
    CORS_ORIGIN: z.string().optional(),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
    RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(1000),
    AUTH_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(20),
    TRUST_PROXY: z.coerce.number().int().positive().optional(),
    MFA_ENCRYPTION_KEY: z.string().trim().min(32).optional(),
    BLACKLIST_HASH_KEY: z.string().trim().min(32).optional(),
    TURNSTILE_SECRET_KEY: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
      z.string().trim().min(1).optional(),
    ),
    ESCROW_LEDGER_MODE: z.enum(["disabled", "internal"]).default("disabled"),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === "production") {
      if (!value.MFA_ENCRYPTION_KEY) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["MFA_ENCRYPTION_KEY"],
          message: "is required in production",
        });
      }
      if (!value.BLACKLIST_HASH_KEY) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["BLACKLIST_HASH_KEY"],
          message: "is required in production",
        });
      }
      if (!value.TURNSTILE_SECRET_KEY) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["TURNSTILE_SECRET_KEY"],
          message: "is required in production",
        });
      }
    }
  });

export function getAllowedOrigins(
  nodeEnv: "development" | "test" | "production",
  corsOrigin: string | undefined,
): string[] {
  const configuredOrigins =
    corsOrigin
      ?.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean) ?? [];

  if (configuredOrigins.includes("*")) {
    throw new Error("Environment validation failed: CORS_ORIGIN must not contain '*'");
  }

  if (nodeEnv === "production" && configuredOrigins.length === 0) {
    throw new Error("Environment validation failed: CORS_ORIGIN must be provided in production");
  }

  return configuredOrigins.length > 0
    ? [...new Set(configuredOrigins)]
    : ["http://localhost:5173", "http://localhost:5174"];
}

export type Environment = {
  databaseUrl: string;
  nodeEnv: "development" | "test" | "production";
  port: number;
  jwtSecret: string;
  jwtRefreshSecret: string;
  jwtAccessExpiresIn: string;
  jwtRefreshExpiresIn: string;
  allowedOrigins: string[];
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  authRateLimitMaxRequests: number;
  trustProxy?: number;
  mfaEncryptionKey?: string;
  blacklistHashKey?: string;
  turnstileSecretKey?: string;
  escrowLedgerMode: "disabled" | "internal";
};

function loadEnvironment(): Environment {
  const result = environmentSchema.safeParse(process.env);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "environment"}: ${issue.message}`)
      .join("; ");

    throw new Error(`Environment validation failed: ${details}`);
  }

  const allowedOrigins = getAllowedOrigins(result.data.NODE_ENV, result.data.CORS_ORIGIN);

  return {
    databaseUrl: result.data.DATABASE_URL,
    nodeEnv: result.data.NODE_ENV,
    port: result.data.PORT,
    jwtSecret: result.data.JWT_SECRET,
    jwtRefreshSecret: result.data.JWT_REFRESH_SECRET,
    jwtAccessExpiresIn: result.data.JWT_ACCESS_EXPIRES_IN,
    jwtRefreshExpiresIn: result.data.JWT_REFRESH_EXPIRES_IN,
    allowedOrigins,
    rateLimitWindowMs: result.data.RATE_LIMIT_WINDOW_MS,
    rateLimitMaxRequests: result.data.RATE_LIMIT_MAX_REQUESTS,
    authRateLimitMaxRequests: result.data.AUTH_RATE_LIMIT_MAX_REQUESTS,
    trustProxy: result.data.TRUST_PROXY,
    mfaEncryptionKey: result.data.MFA_ENCRYPTION_KEY,
    blacklistHashKey: result.data.BLACKLIST_HASH_KEY,
    turnstileSecretKey: result.data.TURNSTILE_SECRET_KEY,
    escrowLedgerMode: result.data.ESCROW_LEDGER_MODE,
  };
}

export const env = loadEnvironment();
