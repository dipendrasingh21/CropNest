import { apiClient } from "../../../api";
import { createFarm, getFarms } from "../farmer";

jest.mock("../../../api", () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

describe("farmer API service", () => {
  beforeEach(() => jest.clearAllMocks());

  it("gets the authenticated farmer's farm collection", async () => {
    jest.mocked(apiClient.get).mockResolvedValue({ data: { success: true, data: [] } });

    await expect(getFarms()).resolves.toEqual([]);
    expect(apiClient.get).toHaveBeenCalledWith("/farmer/farms");
  });

  it("creates farms through the typed farmer endpoint", async () => {
    const farm = { id: "farm-1", name: "Sunrise Farm" };
    jest.mocked(apiClient.post).mockResolvedValue({ data: { success: true, data: farm } });

    await expect(createFarm({ name: farm.name })).resolves.toEqual(farm);
    expect(apiClient.post).toHaveBeenCalledWith("/farmer/farms", { name: farm.name });
  });
});
