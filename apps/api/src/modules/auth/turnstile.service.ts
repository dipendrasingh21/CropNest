import { AppError } from "../../common/errors/app-error";
import { env } from "../../config/env";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const VERIFICATION_TIMEOUT_MS = 5000;

function unavailableError(): AppError {
  return new AppError("CAPTCHA verification is temporarily unavailable", {
    code: "CAPTCHA_VERIFICATION_UNAVAILABLE",
    statusCode: 503,
  });
}

export async function verifyTurnstileToken(token: string, remoteIp?: string): Promise<boolean> {
  const secret = env.turnstileSecretKey;
  if (!secret) throw unavailableError();

  const formData = new URLSearchParams({ secret, response: token });
  if (remoteIp) formData.set("remoteip", remoteIp);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), VERIFICATION_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData,
      signal: controller.signal,
    });
  } catch {
    throw unavailableError();
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) throw unavailableError();

  let result: { success?: unknown };
  try {
    result = (await response.json()) as { success?: unknown };
  } catch {
    throw unavailableError();
  }
  return result.success === true;
}
