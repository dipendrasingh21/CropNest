import { env } from "../src/config/env";
import { verifyTurnstileToken } from "../src/modules/auth/turnstile.service";

describe("Cloudflare Turnstile verification", () => {
  const originalSecret = env.turnstileSecretKey;
  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    env.turnstileSecretKey = "test-turnstile-secret";
    fetchSpy = jest.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    env.turnstileSecretKey = originalSecret;
  });

  it("posts the secret, token, and client IP to Cloudflare and returns success", async () => {
    fetchSpy.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    } as Response);

    await expect(verifyTurnstileToken("challenge-token", "192.0.2.15")).resolves.toBe(true);

    const [url, options] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    const body = options.body as URLSearchParams;
    expect(body.get("secret")).toBe("test-turnstile-secret");
    expect(body.get("response")).toBe("challenge-token");
    expect(body.get("remoteip")).toBe("192.0.2.15");
  });

  it("rejects unsuccessful Turnstile responses", async () => {
    fetchSpy.mockResolvedValue({
      ok: true,
      json: async () => ({ success: false }),
    } as Response);

    await expect(verifyTurnstileToken("invalid-token")).resolves.toBe(false);
  });

  it("fails closed when the secret is missing or Cloudflare is unavailable", async () => {
    env.turnstileSecretKey = undefined;
    await expect(verifyTurnstileToken("challenge-token")).rejects.toMatchObject({
      code: "CAPTCHA_VERIFICATION_UNAVAILABLE",
      statusCode: 503,
    });
    expect(fetchSpy).not.toHaveBeenCalled();

    env.turnstileSecretKey = "test-turnstile-secret";
    fetchSpy.mockRejectedValue(new Error("network unavailable"));
    await expect(verifyTurnstileToken("challenge-token")).rejects.toMatchObject({
      code: "CAPTCHA_VERIFICATION_UNAVAILABLE",
      statusCode: 503,
    });
  });
});
