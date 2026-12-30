jest.mock("../src/config/redis", () => ({
  redisConfig: { isConfigured: false, client: null },
}));

import { loginAttemptTracker } from "../src/modules/auth/login-attempts.service";

describe("login attempt expiry", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("expires failed attempts after fifteen minutes from the first failure", async () => {
    const key = `login-attempt-expiry-${Date.now()}`;
    await loginAttemptTracker.recordFailure(key);
    jest.advanceTimersByTime(60_000);
    await loginAttemptTracker.recordFailure(key);

    expect(await loginAttemptTracker.failedCount(key)).toBe(2);
    jest.advanceTimersByTime(13 * 60_000 + 59_999);
    expect(await loginAttemptTracker.failedCount(key)).toBe(2);
    jest.advanceTimersByTime(1);
    expect(await loginAttemptTracker.failedCount(key)).toBe(0);
  });
});
