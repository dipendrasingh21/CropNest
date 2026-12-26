import { Prisma } from "@prisma/client";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { notificationService } from "../notifications/notification.service";
import { calculateOrderPlatformFee, getConfiguredFee } from "../fees/fee.service";
import { bookingRepository } from "./booking.repository";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function badRequest(message: string, code = "INVALID_REQUEST"): AppError {
  return new AppError(message, { code, statusCode: 422 });
}

function decimalValue(value: Prisma.Decimal | number | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" || typeof value === "number") return String(value);
  return value.toString();
}

function parseDate(value: string | Date, label: string): Date {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw badRequest(`Invalid ${label} date`, "VALIDATION_ERROR");
  }
  return date;
}

function getDurationDays(startDate: Date, endDate: Date): number {
  const diffMs = endDate.getTime() - startDate.getTime();
  if (diffMs <= 0) {
    throw badRequest("Booking end date must be after the start date", "VALIDATION_ERROR");
  }
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

function isCapacityConsumingStatus(status: string): boolean {
  return ["PENDING", "CONFIRMED", "ACTIVE"].includes(status);
}

function toDecimal(value: number | string): Prisma.Decimal {
  return new Prisma.Decimal(value.toString());
}

function roundToMoneyPrecision(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

function sumDecimals(values: Prisma.Decimal[]): Prisma.Decimal {
  return values.reduce((total, value) => total.plus(value), new Prisma.Decimal(0));
}

function getCapacityForSelection(
  facility: { totalCapacityKg: Prisma.Decimal },
  chamber?: { capacityKg: Prisma.Decimal } | null,
) {
  return chamber ? chamber.capacityKg : facility.totalCapacityKg;
}

function isAllowedTransition(currentStatus: string, nextStatus: string): boolean {
  const allowed: Record<string, string[]> = {
    PENDING: ["CONFIRMED", "REJECTED", "CANCELLED"],
    CONFIRMED: ["ACTIVE", "CANCELLED"],
    ACTIVE: ["COMPLETED", "CANCELLED"],
    COMPLETED: [],
    REJECTED: [],
    CANCELLED: [],
    EXPIRED: [],
  };
  return (allowed[currentStatus] ?? []).includes(nextStatus);
}

export const bookingService = {
  async getAvailability(
    input: {
      facilityId: string;
      chamberId?: string;
      startAt: string | Date;
      endAt: string | Date;
      quantityKg: number;
    },
    db?: Prisma.TransactionClient,
  ) {
    const facility = await bookingRepository.findFacilityById(input.facilityId, db);
    if (!facility) throw notFound("Storage facility");

    const chamber = input.chamberId
      ? await bookingRepository.findChamberById(input.facilityId, input.chamberId, db)
      : null;
    if (input.chamberId && !chamber) throw notFound("Storage chamber");

    const startDate = parseDate(input.startAt, "start");
    const endDate = parseDate(input.endAt, "end");
    if (startDate >= endDate) {
      throw badRequest("Booking start date must be before the end date", "VALIDATION_ERROR");
    }

    if (!Number.isFinite(input.quantityKg) || input.quantityKg <= 0) {
      throw badRequest("Booking quantity must be greater than zero", "VALIDATION_ERROR");
    }

    const requestedQuantity = toDecimal(input.quantityKg);
    const totalCapacity = getCapacityForSelection(facility, chamber);
    const overlaps = await bookingRepository.findOverlappingBookings(
      {
        facilityId: input.facilityId,
        chamberId: input.chamberId ?? null,
        startDate,
        endDate,
      },
      db,
    );

    const capacityBookings = overlaps.filter((booking) =>
      isCapacityConsumingStatus(booking.status),
    );
    const facilityReservedQuantity = sumDecimals(
      capacityBookings.map((booking) => toDecimal(booking.quantityKg.toString())),
    );
    const chamberReservedQuantity = input.chamberId
      ? sumDecimals(
          capacityBookings
            .filter((booking) => booking.chamberId === input.chamberId)
            .map((booking) => toDecimal(booking.quantityKg.toString())),
        )
      : new Prisma.Decimal(0);
    const facilityAvailableQuantity = facility.totalCapacityKg.minus(facilityReservedQuantity);
    const chamberAvailableQuantity = chamber
      ? chamber.capacityKg.minus(chamberReservedQuantity)
      : facilityAvailableQuantity;
    const availableQuantity = Prisma.Decimal.min(
      facilityAvailableQuantity,
      chamberAvailableQuantity,
    );
    const reservedQuantity = input.chamberId
      ? chamberReservedQuantity
      : facilityReservedQuantity;
    const availabilityStatus = availableQuantity.gte(requestedQuantity)
      ? "AVAILABLE"
      : "UNAVAILABLE";

    return {
      facilityId: input.facilityId,
      chamberId: input.chamberId ?? null,
      requestedQuantityKg: requestedQuantity.toString(),
      totalCapacityKg: totalCapacity.toString(),
      reservedQuantityKg: reservedQuantity.toString(),
      availableQuantityKg: availableQuantity.toString(),
      facilityReservedQuantityKg: facilityReservedQuantity.toString(),
      facilityAvailableQuantityKg: facilityAvailableQuantity.toString(),
      chamberReservedQuantityKg: input.chamberId
        ? chamberReservedQuantity.toString()
        : null,
      requestedStart: startDate.toISOString(),
      requestedEnd: endDate.toISOString(),
      availabilityStatus,
    };
  },

  async calculateEstimatedPrice(
    input: {
      facilityId: string;
      chamberId?: string;
      quantityKg: number;
      startDate: string | Date;
      endDate: string | Date;
    },
    db?: Prisma.TransactionClient,
  ) {
    const facility = await bookingRepository.findFacilityById(input.facilityId, db);
    if (!facility) throw notFound("Storage facility");
    const chamber = input.chamberId
      ? await bookingRepository.findChamberById(input.facilityId, input.chamberId, db)
      : null;
    if (input.chamberId && !chamber) throw notFound("Storage chamber");

    const startDate = parseDate(input.startDate, "start");
    const endDate = parseDate(input.endDate, "end");
    if (startDate >= endDate) {
      throw badRequest("Booking start date must be before the end date", "VALIDATION_ERROR");
    }

    const quantity = Number(input.quantityKg);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw badRequest("Booking quantity must be greater than zero", "VALIDATION_ERROR");
    }

    const pricingOptions = await bookingRepository.getApplicablePricing(
      input.facilityId,
      startDate,
      endDate,
      db,
    );
    const price = pricingOptions[0];
    if (!price) {
      throw new AppError("No active storage pricing is available for the selected dates", {
        code: "PRICING_UNAVAILABLE",
        statusCode: 422,
      });
    }

    const durationDays = getDurationDays(startDate, endDate);
    const quantityDecimal = toDecimal(quantity);
    const priceDecimal = new Prisma.Decimal(price.price.toString());
    const dayMultiplier = new Prisma.Decimal(durationDays);
    const monthMultiplier = new Prisma.Decimal(durationDays).div(new Prisma.Decimal(30));
    const tonQuantity = quantityDecimal.div(new Prisma.Decimal(1000));

    let estimatedTotal: Prisma.Decimal;
    switch (price.unit) {
      case "PER_KG_PER_DAY":
        estimatedTotal = quantityDecimal.mul(priceDecimal).mul(dayMultiplier);
        break;
      case "PER_TON_PER_DAY":
        estimatedTotal = tonQuantity.mul(priceDecimal).mul(dayMultiplier);
        break;
      case "PER_KG_PER_MONTH":
        estimatedTotal = quantityDecimal.mul(priceDecimal).mul(monthMultiplier);
        break;
      case "PER_TON_PER_MONTH":
        estimatedTotal = tonQuantity.mul(priceDecimal).mul(monthMultiplier);
        break;
      case "FIXED":
      case "CUSTOM":
        estimatedTotal = priceDecimal;
        break;
      default:
        throw new AppError("Unsupported storage pricing unit", {
          code: "PRICING_UNAVAILABLE",
          statusCode: 422,
        });
    }

    return {
      facilityId: input.facilityId,
      chamberId: input.chamberId ?? null,
      pricingUnit: price.unit,
      unitPrice: priceDecimal.toString(),
      requestedQuantityKg: quantityDecimal.toString(),
      durationDays,
      estimatedTotal: roundToMoneyPrecision(estimatedTotal).toString(),
    };
  },

  async createBooking(
    userId: string,
    input: {
      facilityId: string;
      chamberId?: string;
      produceLotId: string;
      cropId: string;
      varietyId?: string;
      quantityKg: number;
      startDate: string | Date;
      endDate: string | Date;
      notes?: string;
    },
  ) {
    const user = await (
      await import("../../lib/prisma")
    ).prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!user || user.role !== "FARMER") {
      throw new AppError("Forbidden", { code: "FORBIDDEN", statusCode: 403 });
    }

    const facility = await bookingRepository.findFacilityById(input.facilityId);
    if (!facility) throw notFound("Storage facility");
    if (facility.status !== "ACTIVE") {
      throw new AppError("Storage facility is not available for booking", {
        code: "FACILITY_UNAVAILABLE",
        statusCode: 409,
      });
    }

    const chamber = input.chamberId
      ? await bookingRepository.findChamberById(input.facilityId, input.chamberId)
      : null;
    if (input.chamberId && !chamber) throw notFound("Storage chamber");

    const produceLot = await bookingRepository.findProduceLotById(input.produceLotId);
    if (!produceLot || produceLot.farmerId !== userId) {
      throw notFound("Produce lot");
    }
    if (produceLot.bookingId) {
      throw new AppError("Produce lot already has a storage booking", {
        code: "PRODUCE_LOT_ALREADY_BOOKED",
        statusCode: 409,
      });
    }

    if (input.cropId && input.cropId !== produceLot.cropId) {
      throw badRequest("Produce lot crop does not match the booking crop", "VALIDATION_ERROR");
    }

    const startDate = parseDate(input.startDate, "start");
    const endDate = parseDate(input.endDate, "end");
    if (startDate >= endDate) {
      throw badRequest("Booking start date must be before the end date", "VALIDATION_ERROR");
    }

    if (!Number.isFinite(input.quantityKg) || input.quantityKg <= 0) {
      throw badRequest("Booking quantity must be greater than zero", "VALIDATION_ERROR");
    }

    const requestedQuantity = toDecimal(input.quantityKg);
    const availability = await this.getAvailability({
      facilityId: input.facilityId,
      chamberId: input.chamberId,
      startAt: startDate,
      endAt: endDate,
      quantityKg: input.quantityKg,
    });
    if (availability.availabilityStatus !== "AVAILABLE") {
      throw new AppError("Storage capacity is not available for the requested dates", {
        code: "CAPACITY_UNAVAILABLE",
        statusCode: 409,
      });
    }

    const estimated = await this.calculateEstimatedPrice({
      facilityId: input.facilityId,
      chamberId: input.chamberId,
      quantityKg: input.quantityKg,
      startDate,
      endDate,
    });
    const storageCost = roundToMoneyPrecision(new Prisma.Decimal(estimated.estimatedTotal));
    const serviceCost = roundToMoneyPrecision(
      await calculateOrderPlatformFee(userId, storageCost, requestedQuantity, prisma),
    );

    const bookingData = {
      bookingNumber: `BK-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      farmerId: userId,
      facilityId: input.facilityId,
      chamberId: input.chamberId ?? null,
      cropId: produceLot.cropId,
      varietyId: input.varietyId ?? produceLot.varietyId ?? null,
      quantityKg: requestedQuantity,
      startDate,
      expectedEndDate: endDate,
      status: "PENDING" as const,
      storageCost,
      serviceCost,
      cancellationFee: new Prisma.Decimal(0),
      totalCost: roundToMoneyPrecision(storageCost.add(serviceCost)),
      notes: input.notes ?? null,
    };

    let booking;
    try {
      booking = await (
        await import("../../lib/prisma")
      ).prisma.$transaction(
        async (tx) => {
          const txAvailability = await this.getAvailability(
            {
              facilityId: input.facilityId,
              chamberId: input.chamberId,
              startAt: startDate,
              endAt: endDate,
              quantityKg: input.quantityKg,
            },
            tx,
          );
          if (txAvailability.availabilityStatus !== "AVAILABLE") {
            throw new AppError("Storage capacity is not available for the requested dates", {
              code: "CAPACITY_UNAVAILABLE",
              statusCode: 409,
            });
          }
          const createdBooking = await bookingRepository.createBooking(
            {
              ...bookingData,
              facilityId: undefined,
              farmerId: undefined,
              cropId: undefined,
              chamberId: undefined,
              varietyId: undefined,
              facility: { connect: { id: input.facilityId } },
              farmer: { connect: { id: userId } },
              crop: { connect: { id: produceLot.cropId } },
              ...(input.varietyId ? { variety: { connect: { id: input.varietyId } } } : {}),
              ...(input.chamberId ? { chamber: { connect: { id: input.chamberId } } } : {}),
            } as any,
            tx,
          );
          const lotAssigned = await bookingRepository.updateProduceLotBooking(
            produceLot.id,
            createdBooking.id,
            tx,
          );
          if (!lotAssigned) {
            throw new AppError("Produce lot is no longer available for a storage booking", {
              code: "PRODUCE_LOT_ALREADY_BOOKED",
              statusCode: 409,
            });
          }
          return createdBooking;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
        throw new AppError("Storage capacity is not available for the requested dates", {
          code: "CAPACITY_UNAVAILABLE",
          statusCode: 409,
        });
      }
      throw error;
    }

    // Create notification for farmer
    await notificationService.createNotification(
      {
        userId,
        type: "BOOKING",
        title: "Booking Created",
        message: `Your storage booking ${booking.bookingNumber} has been created and is pending approval.`,
        data: {
          bookingId: booking.id,
          bookingNumber: booking.bookingNumber,
          facilityId: facility.id,
          facilityName: facility.name,
          status: "PENDING",
        },
      },
      { preventDuplicates: true, referenceId: booking.id },
    );

    // Create notification for storage owner
    await notificationService.createNotification(
      {
        userId: (facility as any).owner?.userId ?? facility.ownerId,
        type: "BOOKING",
        title: "New Booking Request",
        message: `New storage booking request ${booking.bookingNumber} for ${input.quantityKg} kg.`,
        data: {
          bookingId: booking.id,
          bookingNumber: booking.bookingNumber,
          farmerId: userId,
          quantityKg: input.quantityKg,
          status: "PENDING",
        },
      },
      { preventDuplicates: true, referenceId: booking.id },
    );

    return booking;
  },

  async listFarmerBookings(
    userId: string,
    filters: {
      status?: string;
      facilityId?: string;
      produceLotId?: string;
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
    } = {},
  ) {
    const page = Number(filters.page ?? 1);
    const pageSize = Number(filters.pageSize ?? 20);
    const where: Prisma.StorageBookingWhereInput = {
      farmerId: userId,
      ...(filters.status ? { status: filters.status as Prisma.EnumBookingStatusFilter } : {}),
      ...(filters.facilityId ? { facilityId: filters.facilityId } : {}),
      ...(filters.produceLotId ? { produceLot: { id: filters.produceLotId } } : {}),
      ...(filters.startDate || filters.endDate
        ? {
            AND: [
              ...(filters.startDate
                ? [{ startDate: { gte: parseDate(filters.startDate, "start") } }]
                : []),
              ...(filters.endDate
                ? [{ expectedEndDate: { lte: parseDate(filters.endDate, "end") } }]
                : []),
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      bookingRepository.listBookingsForFarmer(userId, where),
      (await import("../../lib/prisma")).prisma.storageBooking.count({ where }),
    ]);

    return {
      items: items.map((booking) => ({
        ...booking,
        quantityKg: decimalValue(booking.quantityKg),
        storageCost: decimalValue(booking.storageCost),
        totalCost: decimalValue(booking.totalCost),
      })),
      page,
      pageSize,
      total,
    };
  },

  async getBookingForFarmer(userId: string, bookingId: string) {
    const booking = await bookingRepository.findBookingByFarmerAndId(userId, bookingId);
    if (!booking) throw notFound("Storage booking");
    return {
      ...booking,
      quantityKg: decimalValue(booking.quantityKg),
      storageCost: decimalValue(booking.storageCost),
      totalCost: decimalValue(booking.totalCost),
      facility: booking.facility,
      chamber: booking.chamber,
      produceLot: booking.produceLot,
    };
  },

  async cancelBookingForFarmer(userId: string, bookingId: string) {
    const booking = await bookingRepository.findBookingByFarmerAndId(userId, bookingId);
    if (!booking) throw notFound("Storage booking");
    if (!isAllowedTransition(booking.status, "CANCELLED")) {
      throw new AppError("This booking cannot be cancelled in its current status", {
        code: "BOOKING_STATUS_INVALID",
        statusCode: 409,
      });
    }
    const cancellationFee = await getConfiguredFee("CANCELLATION", booking.storageCost);
    const updated = await bookingRepository.updateBookingStatus(
      booking.id,
      { set: "CANCELLED" },
      {
        cancellationFee,
        totalCost: new Prisma.Decimal(booking.storageCost?.toString() ?? "0")
          .add(booking.serviceCost?.toString() ?? "0")
          .add(booking.transportCost?.toString() ?? "0")
          .add(cancellationFee),
      },
    );

    // Notify storage owner about cancellation
    await notificationService.createNotification({
      userId: (booking.facility as any).owner?.userId ?? booking.facility.ownerId,
      type: "BOOKING",
      title: "Booking Cancelled",
      message: `Booking ${booking.bookingNumber} has been cancelled by the farmer.`,
      data: {
        bookingId: booking.id,
        bookingNumber: booking.bookingNumber,
        status: "CANCELLED",
      },
    });

    return updated;
  },

  async listOwnerBookings(
    userId: string,
    filters: {
      status?: string;
      facilityId?: string;
      startDate?: string;
      endDate?: string;
      page?: number;
      pageSize?: number;
    } = {},
  ) {
    const owner = await (
      await import("../../lib/prisma")
    ).prisma.storageOwner.findUnique({ where: { userId } });
    if (!owner) throw notFound("Storage owner");
    const page = Number(filters.page ?? 1);
    const pageSize = Number(filters.pageSize ?? 20);
    const where: Prisma.StorageBookingWhereInput = {
      facility: { ownerId: owner.id },
      ...(filters.status ? { status: filters.status as Prisma.EnumBookingStatusFilter } : {}),
      ...(filters.facilityId ? { facilityId: filters.facilityId } : {}),
      ...(filters.startDate || filters.endDate
        ? {
            AND: [
              ...(filters.startDate
                ? [{ startDate: { gte: parseDate(filters.startDate, "start") } }]
                : []),
              ...(filters.endDate
                ? [{ expectedEndDate: { lte: parseDate(filters.endDate, "end") } }]
                : []),
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      bookingRepository.listBookingsForOwner(owner.id, where),
      (await import("../../lib/prisma")).prisma.storageBooking.count({ where }),
    ]);

    return {
      items: items.map((booking) => ({
        ...booking,
        quantityKg: decimalValue(booking.quantityKg),
        storageCost: decimalValue(booking.storageCost),
        totalCost: decimalValue(booking.totalCost),
      })),
      page,
      pageSize,
      total,
    };
  },

  async getOwnerBooking(userId: string, bookingId: string) {
    const owner = await (
      await import("../../lib/prisma")
    ).prisma.storageOwner.findUnique({ where: { userId } });
    if (!owner) throw notFound("Storage owner");
    const booking = await bookingRepository.findBookingForOwner(owner.id, bookingId);
    if (!booking) throw notFound("Storage booking");
    return {
      ...booking,
      quantityKg: decimalValue(booking.quantityKg),
      storageCost: decimalValue(booking.storageCost),
      totalCost: decimalValue(booking.totalCost),
    };
  },

  async updateOwnerBookingStatus(userId: string, bookingId: string, nextStatus: string) {
    const owner = await (
      await import("../../lib/prisma")
    ).prisma.storageOwner.findUnique({ where: { userId } });
    if (!owner) throw notFound("Storage owner");
    const booking = await bookingRepository.findBookingForOwner(owner.id, bookingId);
    if (!booking) throw notFound("Storage booking");
    if (!isAllowedTransition(booking.status, nextStatus)) {
      throw new AppError(
        `Invalid booking status transition from ${booking.status} to ${nextStatus}`,
        {
          code: "BOOKING_STATUS_INVALID",
          statusCode: 409,
        },
      );
    }
    const cancellationFee =
      nextStatus === "CANCELLED"
        ? await getConfiguredFee("CANCELLATION", booking.storageCost)
        : booking.cancellationFee;
    const updated = await bookingRepository.updateBookingStatus(
      booking.id,
      { set: nextStatus as any },
      nextStatus === "CANCELLED"
        ? {
            cancellationFee,
            totalCost: new Prisma.Decimal(booking.storageCost?.toString() ?? "0")
              .add(booking.serviceCost?.toString() ?? "0")
              .add(booking.transportCost?.toString() ?? "0")
              .add(cancellationFee),
          }
        : {},
    );

    // Notify farmer about status change
    const notificationMessages: Record<string, { title: string; message: string }> = {
      CONFIRMED: {
        title: "Booking Confirmed",
        message: `Your storage booking ${booking.bookingNumber} has been confirmed.`,
      },
      REJECTED: {
        title: "Booking Rejected",
        message: `Your storage booking ${booking.bookingNumber} has been rejected.`,
      },
      ACTIVE: {
        title: "Booking Active",
        message: `Your storage booking ${booking.bookingNumber} is now active.`,
      },
      COMPLETED: {
        title: "Booking Completed",
        message: `Your storage booking ${booking.bookingNumber} has been completed.`,
      },
      CANCELLED: {
        title: "Booking Cancelled",
        message: `Your storage booking ${booking.bookingNumber} has been cancelled.`,
      },
    };

    const notificationContent = notificationMessages[nextStatus];
    if (notificationContent) {
      await notificationService.createNotification({
        userId: booking.farmerId,
        type: "BOOKING",
        title: notificationContent.title,
        message: notificationContent.message,
        data: {
          bookingId: booking.id,
          bookingNumber: booking.bookingNumber,
          status: nextStatus,
          facilityId: booking.facilityId,
        },
      });
    }

    return updated;
  },
};
