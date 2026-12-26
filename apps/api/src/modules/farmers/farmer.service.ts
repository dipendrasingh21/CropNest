import type {
  CreateFarmPlotRequest,
  CreateFarmRequest,
  CreateProduceLotRequest,
  UpdateProduceLotRequest,
  UpdateFarmPlotRequest,
  UpdateFarmRequest,
  UpdateFarmerProfileRequest,
  UpdateProduceLotStatusRequest,
} from "@scs/shared-types";
import { LotStatus, Prisma } from "@prisma/client";
import { AppError } from "../../common/errors";
import { farmerRepository } from "./farmer.repository";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function decimalValue(value: { toString(): string } | null): string | null {
  return value?.toString() ?? null;
}

function mapProfile(
  profile: NonNullable<Awaited<ReturnType<typeof farmerRepository.findProfileByUserId>>>,
) {
  return {
    ...profile,
    totalLandArea: decimalValue(profile.totalLandArea),
  };
}

function mapFarm(farm: Awaited<ReturnType<typeof farmerRepository.findFarmById>>) {
  if (!farm) {
    return null;
  }

  return {
    ...farm,
    latitude: decimalValue(farm.latitude),
    longitude: decimalValue(farm.longitude),
    totalArea: decimalValue(farm.totalArea),
  };
}

function mapPlot(plot: Awaited<ReturnType<typeof farmerRepository.findPlotById>>) {
  if (!plot) {
    return null;
  }

  return { ...plot, area: decimalValue(plot.area) };
}

function mapLot(lot: Awaited<ReturnType<typeof farmerRepository.findProduceLot>>) {
  if (!lot) return null;
  return {
    ...lot,
    originalQuantityKg: lot.originalQuantityKg.toString(),
    currentQuantityKg: lot.currentQuantityKg.toString(),
    reservedQuantityKg: lot.reservedQuantityKg.toString(),
    soldQuantityKg: lot.soldQuantityKg.toString(),
    estimatedValue: decimalValue(lot.estimatedValue),
    storageCostAccrued: lot.storageCostAccrued.toString(),
    movements: lot.movements?.map((movement) => ({
      ...movement,
      quantityKg: decimalValue(movement.quantityKg),
    })),
  };
}

async function validateLotReferences(userId: string, data: CreateProduceLotRequest): Promise<void> {
  const crop = await farmerRepository.findCrop(data.cropId);
  if (!crop) throw notFound("Crop");
  if (data.varietyId) {
    const variety = await farmerRepository.findVariety(data.varietyId);
    if (!variety || variety.cropId !== data.cropId) throw notFound("Crop variety");
  }
  if (data.gradeId && !(await farmerRepository.findGrade(data.gradeId))) throw notFound("Grade");
  if (data.farmId && !(await farmerRepository.findFarmById(userId, data.farmId))) {
    throw notFound("Farm");
  }
}

function lotNumber(): string {
  return `LOT-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export const farmerService = {
  async listCrops() {
    return farmerRepository.listCrops();
  },

  async getCrop(cropId: string) {
    const crop = await farmerRepository.findCrop(cropId);
    if (!crop) throw notFound("Crop");
    return crop;
  },

  async listCropVarieties(cropId: string) {
    await this.getCrop(cropId);
    return farmerRepository.listCropVarieties(cropId);
  },

  async listGrades() {
    return farmerRepository.listGrades();
  },

  async getProfile(userId: string) {
    const profile = await farmerRepository.findProfileByUserId(userId);

    if (!profile) {
      throw notFound("Farmer profile");
    }

    return mapProfile(profile);
  },

  async updateProfile(userId: string, data: UpdateFarmerProfileRequest) {
    return mapProfile(await farmerRepository.upsertProfile(userId, data));
  },

  async listFarms(userId: string) {
    const farms = await farmerRepository.listFarms(userId);
    return farms.map((farm) => ({
      ...farm,
      latitude: decimalValue(farm.latitude),
      longitude: decimalValue(farm.longitude),
      totalArea: decimalValue(farm.totalArea),
    }));
  },

  async getFarm(userId: string, farmId: string) {
    const farm = mapFarm(await farmerRepository.findFarmById(userId, farmId));
    if (!farm) throw notFound("Farm");
    return farm;
  },

  async createFarm(userId: string, data: CreateFarmRequest) {
    return mapFarm(await farmerRepository.createFarm(userId, data));
  },

  async updateFarm(userId: string, farmId: string, data: UpdateFarmRequest) {
    const result = await farmerRepository.updateFarm(userId, farmId, data);
    if (result.count === 0) throw notFound("Farm");
    return this.getFarm(userId, farmId);
  },

  async deleteFarm(userId: string, farmId: string): Promise<void> {
    const [plotCount, lotCount] = await farmerRepository.countFarmDependencies(userId, farmId);
    if (plotCount > 0 || lotCount > 0) {
      throw new AppError("Farm has dependent plots or produce lots", {
        code: "FARM_HAS_DEPENDENCIES",
        statusCode: 409,
      });
    }
    const result = await farmerRepository.deleteFarm(userId, farmId);
    if (result.count === 0) throw notFound("Farm");
  },

  async listPlots(userId: string, farmId: string) {
    await this.getFarm(userId, farmId);
    const plots = await farmerRepository.listPlots(userId, farmId);
    return plots.map((plot) => ({ ...plot, area: decimalValue(plot.area) }));
  },

  async getPlot(userId: string, farmId: string, plotId: string) {
    const plot = mapPlot(await farmerRepository.findPlotById(userId, farmId, plotId));
    if (!plot) throw notFound("Farm plot");
    return plot;
  },

  async createPlot(userId: string, farmId: string, data: CreateFarmPlotRequest) {
    await this.getFarm(userId, farmId);
    return mapPlot(await farmerRepository.createPlot(farmId, data));
  },

  async updatePlot(userId: string, farmId: string, plotId: string, data: UpdateFarmPlotRequest) {
    const result = await farmerRepository.updatePlot(userId, farmId, plotId, data);
    if (result.count === 0) throw notFound("Farm plot");
    return this.getPlot(userId, farmId, plotId);
  },

  async deletePlot(userId: string, farmId: string, plotId: string): Promise<void> {
    const result = await farmerRepository.deletePlot(userId, farmId, plotId);
    if (result.count === 0) throw notFound("Farm plot");
  },

  async listProduceLots(userId: string, page = 1, pageSize = 20) {
    const [lots, total] = await farmerRepository.listProduceLots(userId, page, pageSize);
    return { items: lots.map((lot) => mapLot(lot)), page, pageSize, total };
  },

  async getProduceLot(userId: string, lotId: string) {
    const lot = mapLot(await farmerRepository.findProduceLot(userId, lotId));
    if (!lot) throw notFound("Produce lot");
    return lot;
  },

  async createProduceLot(userId: string, data: CreateProduceLotRequest) {
    await validateLotReferences(userId, data);
    const { prisma } = await import("../../lib/prisma");
    const lot = await prisma.$transaction(async (tx) => {
      const created = await farmerRepository.createProduceLot(
        userId,
        { ...data, lotNumber: lotNumber() },
        tx,
      );
      await farmerRepository.createLotMovement(
        created.id,
        { type: "CREATED", quantityKg: data.originalQuantityKg },
        tx,
      );
      return created;
    });
    return mapLot(lot);
  },

  async updateProduceLot(userId: string, lotId: string, data: UpdateProduceLotRequest) {
    const existing = await farmerRepository.findProduceLot(userId, lotId);
    if (!existing) throw notFound("Produce lot");
    if (existing.status !== "CREATED") {
      throw new AppError("Only created lots can be edited", {
        code: "LOT_NOT_EDITABLE",
        statusCode: 409,
      });
    }
    const merged: CreateProduceLotRequest = {
      cropId: data.cropId ?? existing.cropId,
      varietyId: data.varietyId === undefined ? (existing.varietyId ?? undefined) : data.varietyId,
      gradeId: data.gradeId === undefined ? (existing.gradeId ?? undefined) : data.gradeId,
      farmId: data.farmId === undefined ? (existing.farmId ?? undefined) : data.farmId,
      originalQuantityKg: data.originalQuantityKg ?? Number(existing.originalQuantityKg.toString()),
      harvestDate:
        data.harvestDate === undefined ? (existing.harvestDate ?? undefined) : data.harvestDate,
      estimatedValue:
        data.estimatedValue === undefined
          ? existing.estimatedValue === null
            ? undefined
            : Number(existing.estimatedValue.toString())
          : data.estimatedValue,
    };
    await validateLotReferences(userId, merged);
    const result = await farmerRepository.updateProduceLot(userId, lotId, merged);
    if (result.count === 0) throw notFound("Produce lot");
    return this.getProduceLot(userId, lotId);
  },

  async deleteProduceLot(userId: string, lotId: string): Promise<void> {
    const existing = await farmerRepository.findProduceLot(userId, lotId);
    if (!existing) throw notFound("Produce lot");
    if (existing.status !== "CREATED") {
      throw new AppError("Only created lots can be deleted", {
        code: "LOT_NOT_DELETABLE",
        statusCode: 409,
      });
    }
    if (await farmerRepository.findLotBooking(lotId)) {
      throw new AppError("Produce lot has an active storage booking", {
        code: "LOT_HAS_ACTIVE_BOOKING",
        statusCode: 409,
      });
    }
    if (existing.booking) {
      throw new AppError("Produce lot is linked to a storage booking", {
        code: "LOT_HAS_STORAGE_BOOKING",
        statusCode: 409,
      });
    }
    const result = await farmerRepository.deleteProduceLot(userId, lotId);
    if (result.count === 0) {
      throw new AppError("Produce lot was linked or changed before it could be deleted", {
        code: "LOT_NOT_DELETABLE",
        statusCode: 409,
      });
    }
  },

  async changeProduceLotStatus(userId: string, lotId: string, data: UpdateProduceLotStatusRequest) {
    const existing = await farmerRepository.findProduceLot(userId, lotId);
    if (!existing) throw notFound("Produce lot");
    const transitions: Record<string, string[]> = {
      CREATED: ["BOOKED", "DEPOSITED", "DISPOSED"],
      BOOKED: ["DEPOSITED", "CREATED", "DISPOSED"],
      DEPOSITED: ["STORED", "DISPOSED"],
      STORED: ["DISPATCHED", "EXPIRED", "DISPOSED"],
      DISPATCHED: ["COMPLETED"],
    };
    if (!(transitions[existing.status] ?? []).includes(data.status)) {
      throw new AppError("Invalid produce lot status transition", {
        code: "LOT_STATUS_INVALID",
        statusCode: 409,
      });
    }
    if (data.status === "DISPOSED" && (await farmerRepository.findLotBooking(lotId))) {
      throw new AppError("Produce lot has an active storage booking", {
        code: "LOT_HAS_ACTIVE_BOOKING",
        statusCode: 409,
      });
    }
    const status = data.status as LotStatus;
    const { prisma } = await import("../../lib/prisma");
    await prisma.$transaction(
      async (tx) => {
        const result = await farmerRepository.updateProduceLotStatus(userId, lotId, status, tx);
        if (result.count === 0) throw notFound("Produce lot");
        await farmerRepository.createLotMovement(
          lotId,
          {
            type:
              status === "STORED"
                ? "MOVED_IN"
                : status === "DISPATCHED"
                  ? "DISPATCHED"
                  : "ADJUSTMENT",
            quantityKg: data.quantityKg,
            notes: data.notes,
          },
          tx,
        );
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );
    return this.getProduceLot(userId, lotId);
  },
};
