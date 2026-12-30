import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { AppError } from "../../common/errors";
import { env } from "../../config/env";
import { prisma } from "../../lib/prisma";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_MS = 30_000;

function encryptionKey(): Buffer {
  const configured = env.mfaEncryptionKey;
  if (!configured || configured.length < 32) {
    throw new AppError("MFA_ENCRYPTION_KEY must be configured with at least 32 characters", {
      code: "MFA_NOT_CONFIGURED",
      statusCode: 503,
    });
  }
  return createHash("sha256").update(configured).digest();
}

function base32Encode(value: Buffer): string {
  let bits = 0;
  let accumulator = 0;
  let result = "";
  for (const byte of value) {
    accumulator = (accumulator << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      result += BASE32.charAt((accumulator >>> (bits - 5)) & 31);
      bits -= 5;
    }
  }
  if (bits > 0) {
    result += BASE32[(accumulator << (5 - bits)) & 31];
  }
  return result;
}

function base32Decode(value: string): Buffer {
  let bits = 0;
  let accumulator = 0;
  const bytes: number[] = [];
  for (const character of value.replace(/=+$/g, "").toUpperCase()) {
    const index = BASE32.indexOf(character);
    if (index < 0) {
      throw new AppError("Stored MFA secret is invalid", {
        code: "MFA_SECRET_INVALID",
        statusCode: 500,
      });
    }
    accumulator = (accumulator << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((accumulator >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

function encryptSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv.toString("hex"), cipher.getAuthTag().toString("hex"), ciphertext.toString("hex")].join(
    ".",
  );
}

function decryptSecret(encrypted: string): string {
  const [ivHex, tagHex, ciphertextHex] = encrypted.split(".");
  if (!ivHex || !tagHex || !ciphertextHex) {
    throw new AppError("Stored MFA secret is invalid", {
      code: "MFA_SECRET_INVALID",
      statusCode: 500,
    });
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, "hex")),
    decipher.final(),
  ]).toString("utf8");
}

function totp(secret: string, timestamp: number): string {
  const counter = BigInt(Math.floor(timestamp / STEP_MS));
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigUInt64BE(counter);
  const digest = createHmac("sha1", base32Decode(secret)).update(counterBuffer).digest();
  const offset = digest.readUInt8(digest.length - 1) & 15;
  const value = (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return value.toString().padStart(6, "0");
}

function isValidCode(secret: string, suppliedCode: string, now = Date.now()): boolean {
  if (!/^\d{6}$/.test(suppliedCode)) {
    return false;
  }
  const provided = Buffer.from(suppliedCode);
  return [-1, 0, 1].some((window) => {
    const expected = Buffer.from(totp(secret, now + window * STEP_MS));
    return timingSafeEqual(provided, expected);
  });
}

async function findSecret(userId: string) {
  const record = await prisma.userMFA.findUnique({ where: { userId } });
  if (!record || !record.isEnabled || !record.verifiedAt) {
    throw new AppError("Administrator MFA is required", {
      code: "MFA_REQUIRED",
      statusCode: 403,
    });
  }
  return decryptSecret(record.secret);
}

export const mfaService = {
  async beginSetup(userId: string, email?: string | null) {
    const existing = await prisma.userMFA.findUnique({ where: { userId } });
    if (existing?.isEnabled) {
      throw new AppError("MFA is already enabled", {
        code: "MFA_ALREADY_ENABLED",
        statusCode: 409,
      });
    }
    const secret = base32Encode(randomBytes(20));
    await prisma.userMFA.upsert({
      where: { userId },
      create: {
        userId,
        secret: encryptSecret(secret),
        backupCodes: [],
        isEnabled: false,
      },
      update: {
        secret: encryptSecret(secret),
        backupCodes: [],
        isEnabled: false,
        verifiedAt: null,
      },
    });
    const label = encodeURIComponent(email || userId);
    const issuer = encodeURIComponent("CropNest");
    const uri = `otpauth://totp/${issuer}:${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
    return { secret, otpauthUri: uri };
  },

  async confirmSetup(userId: string, code: string) {
    const record = await prisma.userMFA.findUnique({ where: { userId } });
    if (!record || record.isEnabled || !isValidCode(decryptSecret(record.secret), code)) {
      throw new AppError("MFA code is invalid or setup was not started", {
        code: "MFA_CODE_INVALID",
        statusCode: 400,
      });
    }
    const verifiedAt = new Date();
    await prisma.userMFA.update({
      where: { userId },
      data: { isEnabled: true, verifiedAt },
    });
    return { enabled: true, verifiedAt };
  },

  async verifyAction(userId: string, code: string): Promise<void> {
    const secret = await findSecret(userId);
    if (!isValidCode(secret, code)) {
      throw new AppError("MFA code is invalid", { code: "MFA_CODE_INVALID", statusCode: 403 });
    }
  },
};
