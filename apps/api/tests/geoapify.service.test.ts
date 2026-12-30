import { GeoapifyService } from "../src/modules/transport/geoapify.service";

describe("GeoapifyService", () => {
  const service = new GeoapifyService();
  const originalApiKey = process.env.GEOAPIFY_API_KEY;
  let fetchMock: jest.SpyInstance;

  beforeEach(() => {
    process.env.GEOAPIFY_API_KEY = "test-geoapify-key";
    fetchMock = jest.spyOn(globalThis, "fetch");
  });

  afterEach(() => {
    fetchMock.mockRestore();
    if (originalApiKey === undefined) delete process.env.GEOAPIFY_API_KEY;
    else process.env.GEOAPIFY_API_KEY = originalApiKey;
  });

  it("converts an address to coordinates and sends the configured API key", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ results: [{ lat: 12.9716, lon: 77.5946 }] }),
    } as Response);

    await expect(service.getCoordinates("Bengaluru, India")).resolves.toEqual({
      lat: 12.9716,
      lng: 77.5946,
    });
    const requestUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(requestUrl.searchParams.get("text")).toBe("Bengaluru, India");
    expect(requestUrl.searchParams.get("apiKey")).toBe("test-geoapify-key");
  });

  it("converts Geoapify road distance from meters to kilometers", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ features: [{ properties: { distance: 12500 } }] }),
    } as Response);

    await expect(service.getDistance({ lat: 12, lng: 77 }, { lat: 13, lng: 78 })).resolves.toBe(
      12.5,
    );
    const requestUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(requestUrl.searchParams.get("waypoints")).toBe("12,77|13,78");
    expect(requestUrl.searchParams.get("mode")).toBe("drive");
    expect(requestUrl.searchParams.get("apiKey")).toBe("test-geoapify-key");
  });

  it("returns a graceful not-found error for an address with no geocoding result", async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ results: [] }) } as Response);

    await expect(service.getCoordinates("Unknown Place")).rejects.toMatchObject({
      code: "ADDRESS_NOT_FOUND",
      statusCode: 422,
    });
  });

  it("fails clearly when the API key is not configured", async () => {
    delete process.env.GEOAPIFY_API_KEY;

    await expect(service.getCoordinates("Bengaluru")).rejects.toMatchObject({
      code: "GEOAPIFY_NOT_CONFIGURED",
      statusCode: 503,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
