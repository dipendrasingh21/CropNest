import jwt, { type SignOptions } from "jsonwebtoken";
import type { JwtAccessPayload, UserRole, VerifiedJwtAccessPayload } from "@scs/shared-types";
import { env } from "../../config/env";

const USER_ROLES: readonly UserRole[] = [
  "FARMER",
  "BUYER",
  "STORAGE_OWNER",
  "TRANSPORTER",
  "FPO",
  "ADMIN",
  "SUPER_ADMIN",
  "OPERATIONS_MANAGER",
  "LOGISTICS_LEAD",
  "FINANCE_ANALYST",
  "VERIFICATION_OFFICER",
  "COLD_CHAIN_MONITOR",
  "SUPPORT_ADMIN",
];

export function signAccessToken(
  input: Pick<JwtAccessPayload, "sub" | "role"> & Partial<Pick<JwtAccessPayload, "scopeKey">>,
): string {
  return jwt.sign(
    { sub: input.sub, role: input.role, scopeKey: input.scopeKey, type: "access" },
    env.jwtSecret,
    {
      algorithm: "HS256",
      expiresIn: env.jwtAccessExpiresIn as SignOptions["expiresIn"],
    },
  );
}

export function verifyAccessToken(token: string): VerifiedJwtAccessPayload {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });

    if (typeof decoded === "string" || !isAccessTokenPayload(decoded)) {
      throw new Error("Invalid access token");
    }

    return decoded;
  } catch {
    throw new Error("Invalid access token");
  }
}

function isAccessTokenPayload(value: jwt.JwtPayload): value is VerifiedJwtAccessPayload {
  return (
    typeof value.sub === "string" &&
    typeof value.role === "string" &&
    USER_ROLES.includes(value.role as UserRole) &&
    value.type === "access" &&
    typeof value.iat === "number" &&
    typeof value.exp === "number"
  );
}
