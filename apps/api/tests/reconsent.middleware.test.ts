import { mandatoryReconsentMiddleware } from "../src/middleware/mandatory-reconsent.middleware";
import { privacyService } from "../src/modules/privacy/privacy.service";
import { verifyAccessToken } from "../src/common/utils/jwt";

jest.mock("../src/modules/privacy/privacy.service", () => ({
  privacyService: { requiredConsents: jest.fn() },
}));
jest.mock("../src/common/utils/jwt", () => ({
  verifyAccessToken: jest.fn(() => ({ sub: "user-1" })),
}));

describe("mandatory policy re-consent", () => {
  beforeEach(() => jest.clearAllMocks());

  it("blocks protected requests with HTTP 451 until current terms are accepted", async () => {
    (privacyService.requiredConsents as jest.Mock).mockResolvedValue([
      { type: "PRIVACY_POLICY", version: "v3", contentUrl: "https://example.test/privacy" },
    ]);
    const request: any = {
      path: "/api/v1/orders",
      get: () => "Bearer valid-token",
    };
    const next = jest.fn();
    await mandatoryReconsentMiddleware(request, {} as any, next);
    expect(verifyAccessToken).toHaveBeenCalledWith("valid-token");
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "RECONSENT_REQUIRED",
        statusCode: 451,
      }),
    );
  });

  it("allows protected requests after the latest consents are recorded", async () => {
    (privacyService.requiredConsents as jest.Mock).mockResolvedValue([]);
    const next = jest.fn();
    await mandatoryReconsentMiddleware(
      {
        path: "/api/v1/orders",
        get: () => "Bearer valid-token",
      } as any,
      {} as any,
      next,
    );
    expect(next).toHaveBeenCalledWith();
  });
});
