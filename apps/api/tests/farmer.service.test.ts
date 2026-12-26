jest.mock("../src/modules/farmers/farmer.repository", () => ({
  farmerRepository: {
    findProfileByUserId: jest.fn(),
    upsertProfile: jest.fn(),
    listFarms: jest.fn(),
    findFarmById: jest.fn(),
    createFarm: jest.fn(),
    updateFarm: jest.fn(),
    deleteFarm: jest.fn(),
    countFarmDependencies: jest.fn(),
    listPlots: jest.fn(),
    findPlotById: jest.fn(),
    createPlot: jest.fn(),
    updatePlot: jest.fn(),
    deletePlot: jest.fn(),
    listCrops: jest.fn(),
    findCrop: jest.fn(),
    listCropVarieties: jest.fn(),
    findVariety: jest.fn(),
    listGrades: jest.fn(),
    findGrade: jest.fn(),
    listProduceLots: jest.fn(),
    findProduceLot: jest.fn(),
    createProduceLot: jest.fn(),
    createLotMovement: jest.fn(),
    findLotBooking: jest.fn(),
    updateProduceLotStatus: jest.fn(),
    updateProduceLot: jest.fn(),
    deleteProduceLot: jest.fn(),
  },
}));

import { farmerRepository } from "../src/modules/farmers/farmer.repository";
import { farmerService } from "../src/modules/farmers/farmer.service";

describe("farmer ownership", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("does not expose another farmer's farm", async () => {
    jest.mocked(farmerRepository.findFarmById).mockResolvedValue(null);

    await expect(farmerService.getFarm("farmer-a", "farm-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
    expect(farmerRepository.findFarmById).toHaveBeenCalledWith("farmer-a", "farm-b");
  });

  it("does not expose another farmer's plot", async () => {
    jest.mocked(farmerRepository.findPlotById).mockResolvedValue(null);

    await expect(farmerService.getPlot("farmer-a", "farm-b", "plot-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
    expect(farmerRepository.findPlotById).toHaveBeenCalledWith("farmer-a", "farm-b", "plot-b");
  });

  it("refuses to create a plot under an unowned farm", async () => {
    jest.mocked(farmerRepository.findFarmById).mockResolvedValue(null);

    await expect(
      farmerService.createPlot("farmer-a", "farm-b", { name: "Plot B" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    expect(farmerRepository.createPlot).not.toHaveBeenCalled();
  });

  it("does not expose a plot from another farm through the ownership chain", async () => {
    jest.mocked(farmerRepository.findPlotById).mockResolvedValue(null);

    await expect(farmerService.getPlot("farmer-a", "farm-a", "plot-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
  });

  it("blocks deleting a farm with dependent plots or lots", async () => {
    jest.mocked(farmerRepository.countFarmDependencies).mockResolvedValue([1, 0]);

    await expect(farmerService.deleteFarm("farmer-a", "farm-a")).rejects.toMatchObject({
      code: "FARM_HAS_DEPENDENCIES",
      statusCode: 409,
    });
    expect(farmerRepository.deleteFarm).not.toHaveBeenCalled();
  });

  it("lists the active crop and grade catalogs", async () => {
    jest.mocked(farmerRepository.listCrops).mockResolvedValue([]);
    jest.mocked(farmerRepository.listGrades).mockResolvedValue([]);

    await expect(farmerService.listCrops()).resolves.toEqual([]);
    await expect(farmerService.listGrades()).resolves.toEqual([]);
  });

  it("returns 404 when another farmer owns a produce lot", async () => {
    jest.mocked(farmerRepository.findProduceLot).mockResolvedValue(null);

    await expect(farmerService.getProduceLot("farmer-a", "lot-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
    expect(farmerRepository.findProduceLot).toHaveBeenCalledWith("farmer-a", "lot-b");
  });

  it("returns 404 for cross-owner lot updates and deletes", async () => {
    jest.mocked(farmerRepository.findProduceLot).mockResolvedValue(null);

    await expect(
      farmerService.updateProduceLot("farmer-a", "lot-b", { originalQuantityKg: 10 }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    await expect(farmerService.deleteProduceLot("farmer-a", "lot-b")).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
  });

  it("rejects a produce lot linked to an unowned farm", async () => {
    jest.mocked(farmerRepository.findCrop).mockResolvedValue({} as never);
    jest.mocked(farmerRepository.findFarmById).mockResolvedValue(null);

    await expect(
      farmerService.createProduceLot("farmer-a", {
        cropId: "crop-a",
        farmId: "farm-b",
        originalQuantityKg: 10,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    expect(farmerRepository.createProduceLot).not.toHaveBeenCalled();
  });

  it("creates a lot through the transaction and records its initial movement", async () => {
    const created = {
      id: "lot-a",
      originalQuantityKg: { toString: () => "25" },
      currentQuantityKg: { toString: () => "25" },
      reservedQuantityKg: { toString: () => "0" },
      soldQuantityKg: { toString: () => "0" },
      estimatedValue: null,
      storageCostAccrued: { toString: () => "0" },
      movements: [],
    } as never;
    jest.mocked(farmerRepository.findCrop).mockResolvedValue({} as never);
    jest.mocked(farmerRepository.createProduceLot).mockResolvedValue(created);
    jest.mocked(farmerRepository.createLotMovement).mockResolvedValue({} as never);

    const result = await farmerService.createProduceLot("farmer-a", {
      cropId: "crop-a",
      originalQuantityKg: 25,
    });

    expect(result).toMatchObject({ id: "lot-a" });
    expect(farmerRepository.createLotMovement).toHaveBeenCalledWith(
      "lot-a",
      { type: "CREATED", quantityKg: 25 },
      expect.anything(),
    );
  });

  it("blocks invalid status transitions", async () => {
    jest.mocked(farmerRepository.findProduceLot).mockResolvedValue({ status: "SOLD" } as never);

    await expect(
      farmerService.changeProduceLotStatus("farmer-a", "lot-a", { status: "CREATED" }),
    ).rejects.toMatchObject({ code: "LOT_STATUS_INVALID", statusCode: 409 });
  });

  it("blocks deletion while an active booking exists", async () => {
    jest.mocked(farmerRepository.findProduceLot).mockResolvedValue({ status: "CREATED" } as never);
    jest.mocked(farmerRepository.findLotBooking).mockResolvedValue({ id: "booking-a" } as never);

    await expect(farmerService.deleteProduceLot("farmer-a", "lot-a")).rejects.toMatchObject({
      code: "LOT_HAS_ACTIVE_BOOKING",
      statusCode: 409,
    });
    expect(farmerRepository.deleteProduceLot).not.toHaveBeenCalled();
  });

  it("blocks deleting a lot linked to an inactive booking", async () => {
    jest.mocked(farmerRepository.findProduceLot).mockResolvedValue({
      status: "CREATED",
      booking: { id: "booking-a", status: "CANCELLED" },
    } as never);
    jest.mocked(farmerRepository.findLotBooking).mockResolvedValue(null);

    await expect(farmerService.deleteProduceLot("farmer-a", "lot-a")).rejects.toMatchObject({
      code: "LOT_HAS_STORAGE_BOOKING",
      statusCode: 409,
    });
    expect(farmerRepository.deleteProduceLot).not.toHaveBeenCalled();
  });
});
