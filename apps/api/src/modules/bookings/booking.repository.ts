import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

type PrismaDb = typeof prisma | Prisma.TransactionClient;

const bookingInclude = {
  facility: {
    select: {
      id: true,
      name: true,
      address: true,
      district: true,
      state: true,
      ownerId: true,
      owner: { select: { userId: true } },
    },
  },
  chamber: { select: { id: true, name: true, capacityKg: true } },
  crop: { select: { id: true, name: true } },
  variety: { select: { id: true, name: true } },
  farmer: { select: { id: true, name: true, email: true, phone: true } },
  produceLot: { select: { id: true, lotNumber: true, currentQuantityKg: true } },
} satisfies Prisma.StorageBookingInclude;

export const bookingRepository = {
  async findFacilityById(facilityId: string, db: PrismaDb = prisma) {
    return db.storageFacility.findUnique({
      where: { id: facilityId },
      include: { chambers: true, owner: { select: { userId: true } } },
    });
  },

  async findChamberById(facilityId: string, chamberId: string, db: PrismaDb = prisma) {
    return db.storageChamber.findFirst({
      where: { id: chamberId, facilityId },
    });
  },

  async findProduceLotById(lotId: string) {
    return prisma.produceLot.findUnique({
      where: { id: lotId },
      include: { crop: true, variety: true, farm: true },
    });
  },

  async getApplicablePricing(
    facilityId: string,
    startDate: Date,
    endDate: Date,
    db: PrismaDb = prisma,
  ) {
    return db.storagePrice.findMany({
      where: {
        facilityId,
        isActive: true,
        effectiveFrom: { lte: endDate },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: startDate } }],
      },
      orderBy: [{ effectiveFrom: "desc" }, { createdAt: "desc" }],
    });
  },

  async findOverlappingBookings(
    params: {
      facilityId: string;
      chamberId?: string | null;
      startDate: Date;
      endDate: Date;
    },
    db: PrismaDb = prisma,
  ) {
    return db.storageBooking.findMany({
      where: {
        facilityId: params.facilityId,
        status: { in: ["PENDING", "CONFIRMED", "ACTIVE"] },
        startDate: { lt: params.endDate },
        expectedEndDate: { gt: params.startDate },
      },
      select: {
        id: true,
        quantityKg: true,
        chamberId: true,
        facilityId: true,
        status: true,
        startDate: true,
        expectedEndDate: true,
      },
    });
  },

  async findBookingById(bookingId: string) {
    return prisma.storageBooking.findUnique({
      where: { id: bookingId },
      include: bookingInclude,
    });
  },

  async listBookingsForFarmer(userId: string, filters: Prisma.StorageBookingWhereInput = {}) {
    return prisma.storageBooking.findMany({
      where: { farmerId: userId, ...filters },
      include: bookingInclude,
      orderBy: { createdAt: "desc" },
    });
  },

  async listBookingsForOwner(ownerId: string, filters: Prisma.StorageBookingWhereInput = {}) {
    return prisma.storageBooking.findMany({
      where: {
        facility: { ownerId },
        ...filters,
      },
      include: bookingInclude,
      orderBy: { createdAt: "desc" },
    });
  },

  async createBooking(data: Prisma.StorageBookingCreateInput, db: PrismaDb = prisma) {
    return db.storageBooking.create({
      data,
      include: bookingInclude,
    });
  },

  async updateBookingStatus(
    bookingId: string,
    status: Prisma.EnumBookingStatusFieldUpdateOperationsInput,
    extraData: Prisma.StorageBookingUpdateInput = {},
  ) {
    return prisma.storageBooking.update({
      where: { id: bookingId },
      data: { status, ...extraData },
      include: bookingInclude,
    });
  },

  async updateProduceLotBooking(lotId: string, bookingId: string, db: PrismaDb = prisma) {
    const result = await db.produceLot.updateMany({
      where: { id: lotId, bookingId: null },
      data: { bookingId },
    });
    return result.count === 1;
  },

  async findBookingByFarmerAndId(userId: string, bookingId: string) {
    return prisma.storageBooking.findFirst({
      where: { id: bookingId, farmerId: userId },
      include: bookingInclude,
    });
  },

  async findBookingForOwner(ownerId: string, bookingId: string) {
    return prisma.storageBooking.findFirst({
      where: { id: bookingId, facility: { ownerId } },
      include: bookingInclude,
    });
  },
};
