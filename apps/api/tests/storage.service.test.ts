jest.mock("../src/modules/storage/storage.repository", () => ({
  storageRepository: {
    findOwnerByUserId: jest.fn(),
    findOwnerFacility: jest.fn(),
    findFacilityById: jest.fn(),
    listFacilities: jest.fn(),
    listOwnerFacilities: jest.fn(),
    listFacilityChambers: jest.fn(),
    listFacilityFeatures: jest.fn(),
    getFacilityCompatibility: jest.fn(),
    listPricing: jest.fn(),
    createFacility: jest.fn(),
    updateFacility: jest.fn(),
    createChamber: jest.fn(),
    updateChamber: jest.fn(),
    findChamberByFacility: jest.fn(),
    setFacilityFeatures: jest.fn(),
    setCropCompatibility: jest.fn(),
    uniqueFeatureIds: jest.fn(),
    createPrice: jest.fn(),
    updatePrice: jest.fn(),
    findPriceById: jest.fn(),
  },
}));

import { storageService } from "../src/modules/storage/storage.service";
import { storageRepository } from "../src/modules/storage/storage.repository";

describe("storage ownership", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns 404 for cross-owner facility access", async () => {
    jest.mocked(storageRepository.findOwnerFacility).mockResolvedValue(null);

    await expect(storageService.getOwnerFacility("owner-a", "facility-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
  });

  it("returns 404 for cross-owner chamber access", async () => {
    jest.mocked(storageRepository.findOwnerFacility).mockResolvedValue(null);

    await expect(
      storageService.getOwnerChamber("owner-a", "facility-b", "chamber-z"),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
  });

  it("rejects feature assignment for other owners", async () => {
    jest.mocked(storageRepository.findOwnerFacility).mockResolvedValue(null);

    await expect(
      storageService.setFacilityFeatures("owner-a", "facility-b", ["feature-1"]),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("returns public facility list for farmer discovery", async () => {
    jest.mocked(storageRepository.listFacilities).mockResolvedValue({ items: [], total: 0 });

    await expect(storageService.listPublicFacilities({})).resolves.toMatchObject({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
    expect(storageRepository.listFacilities).toHaveBeenCalledWith(
      expect.objectContaining({ status: "ACTIVE" }),
      1,
      20,
    );
  });
});
