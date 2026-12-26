import type { LotStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import type {
  CreateFarmPlotRequest,
  CreateFarmRequest,
  CreateProduceLotRequest,
  UpdateFarmPlotRequest,
  UpdateFarmRequest,
  UpdateFarmerProfileRequest,
} from "@scs/shared-types";

const profileUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
} satisfies Prisma.UserSelect;

type PrismaDb = typeof prisma | Prisma.TransactionClient;

const lotInclude = {
  crop: { select: { id: true, name: true, slug: true } },
  variety: { select: { id: true, name: true } },
  grade: { select: { id: true, name: true } },
  farm: { select: { id: true, name: true } },
  booking: { select: { id: true, bookingNumber: true, status: true } },
  movements: { orderBy: { createdAt: "desc" as const } },
} satisfies Prisma.ProduceLotInclude;

export const farmerRepository = {
  listCrops() {
    return prisma.crop.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
  },

  findCrop(cropId: string) {
    return prisma.crop.findFirst({ where: { id: cropId, isActive: true } });
  },

  listCropVarieties(cropId: string) {
    return prisma.cropVariety.findMany({
      where: { cropId, isActive: true },
      orderBy: { name: "asc" },
    });
  },

  findVariety(varietyId: string) {
    return prisma.cropVariety.findFirst({ where: { id: varietyId, isActive: true } });
  },

  listGrades() {
    return prisma.grade.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
  },

  findGrade(gradeId: string) {
    return prisma.grade.findFirst({ where: { id: gradeId, isActive: true } });
  },

  findProfileByUserId(userId: string) {
    return prisma.farmerProfile.findUnique({
      where: { userId },
      include: { user: { select: profileUserSelect } },
    });
  },

  upsertProfile(userId: string, data: UpdateFarmerProfileRequest) {
    return prisma.farmerProfile.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
      include: { user: { select: profileUserSelect } },
    });
  },

  listFarms(userId: string) {
    return prisma.farm.findMany({ where: { farmerId: userId }, orderBy: { createdAt: "desc" } });
  },

  findFarmById(userId: string, farmId: string) {
    return prisma.farm.findFirst({
      where: { id: farmId, farmerId: userId },
      include: { plots: { orderBy: { createdAt: "desc" } } },
    });
  },

  createFarm(userId: string, data: CreateFarmRequest) {
    return prisma.farm.create({
      data: { farmerId: userId, ...data },
      include: { plots: { orderBy: { createdAt: "desc" } } },
    });
  },

  updateFarm(userId: string, farmId: string, data: UpdateFarmRequest) {
    return prisma.farm.updateMany({ where: { id: farmId, farmerId: userId }, data });
  },

  deleteFarm(userId: string, farmId: string) {
    return prisma.farm.deleteMany({ where: { id: farmId, farmerId: userId } });
  },

  countFarmDependencies(userId: string, farmId: string) {
    return Promise.all([
      prisma.farmPlot.count({ where: { farmId, farm: { farmerId: userId } } }),
      prisma.produceLot.count({ where: { farmId, farmerId: userId } }),
    ]);
  },

  listPlots(userId: string, farmId: string) {
    return prisma.farmPlot.findMany({
      where: { farmId, farm: { farmerId: userId } },
      orderBy: { createdAt: "desc" },
    });
  },

  findPlotById(userId: string, farmId: string, plotId: string) {
    return prisma.farmPlot.findFirst({
      where: { id: plotId, farmId, farm: { farmerId: userId } },
    });
  },

  createPlot(farmId: string, data: CreateFarmPlotRequest) {
    return prisma.farmPlot.create({
      data: { farmId, ...data },
    });
  },

  updatePlot(userId: string, farmId: string, plotId: string, data: UpdateFarmPlotRequest) {
    return prisma.farmPlot.updateMany({
      where: { id: plotId, farmId, farm: { farmerId: userId } },
      data,
    });
  },

  deletePlot(userId: string, farmId: string, plotId: string) {
    return prisma.farmPlot.deleteMany({
      where: { id: plotId, farmId, farm: { farmerId: userId } },
    });
  },

  listProduceLots(userId: string, page = 1, pageSize = 20) {
    const where = { farmerId: userId } satisfies Prisma.ProduceLotWhereInput;
    return Promise.all([
      prisma.produceLot.findMany({
        where,
        include: lotInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.produceLot.count({ where }),
    ]);
  },

  updateProduceLotStatus(userId: string, lotId: string, status: LotStatus, db: PrismaDb = prisma) {
    return db.produceLot.updateMany({
      where: { id: lotId, farmerId: userId },
      data: { status },
    });
  },

  findProduceLot(userId: string, lotId: string) {
    return prisma.produceLot.findFirst({
      where: { id: lotId, farmerId: userId },
      include: lotInclude,
    });
  },

  findProduceLotForSmartRate(userId: string, lotId: string) {
    return prisma.produceLot.findFirst({
      where: { id: lotId, farmerId: userId },
      select: {
        id: true,
        cropId: true,
        varietyId: true,
        gradeId: true,
        facilityId: true,
        currentQuantityKg: true,
        crop: { select: { id: true, name: true, slug: true } },
        variety: { select: { id: true, name: true } },
        grade: { select: { id: true, name: true } },
        farm: {
          select: { village: true, district: true, state: true, pincode: true },
        },
      },
    });
  },

  createProduceLot(
    userId: string,
    data: CreateProduceLotRequest & { lotNumber: string },
    db: PrismaDb = prisma,
  ) {
    return db.produceLot.create({
      data: {
        farmerId: userId,
        lotNumber: data.lotNumber,
        cropId: data.cropId,
        varietyId: data.varietyId,
        gradeId: data.gradeId,
        farmId: data.farmId,
        originalQuantityKg: data.originalQuantityKg,
        currentQuantityKg: data.originalQuantityKg,
        harvestDate: data.harvestDate,
        estimatedValue: data.estimatedValue,
      },
      include: lotInclude,
    });
  },

  createLotMovement(
    lotId: string,
    data: Omit<Prisma.LotMovementCreateInput, "lot">,
    db: PrismaDb = prisma,
  ) {
    return db.lotMovement.create({ data: { ...data, lot: { connect: { id: lotId } } } });
  },

  findLotBooking(lotId: string) {
    return prisma.storageBooking.findFirst({
      where: { produceLot: { id: lotId }, status: { in: ["PENDING", "CONFIRMED", "ACTIVE"] } },
      select: { id: true },
    });
  },

  updateProduceLot(userId: string, lotId: string, data: CreateProduceLotRequest) {
    return prisma.produceLot.updateMany({
      where: { id: lotId, farmerId: userId, status: "CREATED" },
      data: {
        cropId: data.cropId,
        varietyId: data.varietyId,
        gradeId: data.gradeId,
        farmId: data.farmId,
        originalQuantityKg: data.originalQuantityKg,
        currentQuantityKg: data.originalQuantityKg,
        harvestDate: data.harvestDate,
        estimatedValue: data.estimatedValue,
      },
    });
  },

  deleteProduceLot(userId: string, lotId: string) {
    return prisma.produceLot.deleteMany({
      where: { id: lotId, farmerId: userId, status: "CREATED", bookingId: null },
    });
  },
};
