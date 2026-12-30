jest.mock("../src/modules/bookings/booking.repository", () => ({
  bookingRepository: {
    findFacilityById: jest.fn(),
    findChamberById: jest.fn(),
    findProduceLotById: jest.fn(),
    getApplicablePricing: jest.fn(),
    findOverlappingBookings: jest.fn(),
    findBookingById: jest.fn(),
    listBookingsForFarmer: jest.fn(),
    listBookingsForOwner: jest.fn(),
    createBooking: jest.fn(),
    updateBookingStatus: jest.fn(),
    updateProduceLotBooking: jest.fn(),
    findBookingByFarmerAndId: jest.fn(),
    findBookingForOwner: jest.fn(),
  },
}));

jest.mock("../src/lib/prisma", () => {
  const { Prisma } = require("@prisma/client");
  return {
    prisma: {
      user: {
        findUnique: jest.fn(),
      },
      storageOwner: {
        findUnique: jest.fn(),
      },
      storageBooking: {
        count: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn(),
      },
      feeSchedule: { findFirst: jest.fn().mockResolvedValue(null) },
      fPOMembership: { findFirst: jest.fn().mockResolvedValue(null) },
      fPODiscountTier: { findMany: jest.fn().mockResolvedValue([]) },
      notification: {
        create: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn((fn) => fn({})),
    },
    Prisma,
  };
});

import { Prisma } from "@prisma/client";
import { bookingRepository } from "../src/modules/bookings/booking.repository";
import { bookingService } from "../src/modules/bookings/booking.service";
import { prisma } from "../src/lib/prisma";

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

const FARMER_A = "farmer-a";
const FARMER_B = "farmer-b";
const OWNER_A = "owner-a";
const OWNER_B = "owner-b";
const FACILITY_A = "facility-a";
const FACILITY_B = "facility-b";
const CHAMBER_A = "chamber-a";
const CHAMBER_B = "chamber-b";
const CHAMBER_WRONG_FACILITY = "chamber-wrong-facility";
const LOT_A = "lot-a";
const LOT_B = "lot-b";
const CROP_A = "crop-a";
const BOOKING_A = "booking-a";
const BOOKING_B = "booking-b";
[OWNER_B, FACILITY_B, CHAMBER_B, LOT_B, BOOKING_B];

function makeFacility(
  overrides: Partial<{ id: string; ownerId: string; totalCapacityKg: Prisma.Decimal }> = {},
) {
  return {
    id: overrides.id ?? FACILITY_A,
    ownerId: overrides.ownerId ?? OWNER_A,
    status: "ACTIVE",
    totalCapacityKg: overrides.totalCapacityKg ?? new Prisma.Decimal(100),
    chambers: [],
  } as any;
}

function makeChamber(
  overrides: Partial<{ id: string; facilityId: string; capacityKg: Prisma.Decimal }> = {},
) {
  return {
    id: overrides.id ?? CHAMBER_A,
    facilityId: overrides.facilityId ?? FACILITY_A,
    capacityKg: overrides.capacityKg ?? new Prisma.Decimal(100),
  } as any;
}

function makeProduceLot(overrides: Partial<{ id: string; farmerId: string; cropId: string }> = {}) {
  return {
    id: overrides.id ?? LOT_A,
    farmerId: overrides.farmerId ?? FARMER_A,
    cropId: overrides.cropId ?? CROP_A,
    varietyId: null,
  } as any;
}

function makePrice(overrides: Partial<{ unit: string; price: Prisma.Decimal }> = {}) {
  return {
    id: "price-1",
    unit: overrides.unit ?? "PER_KG_PER_DAY",
    price: overrides.price ?? new Prisma.Decimal("0.5"),
  } as any;
}

function makeBooking(
  overrides: Partial<{
    id: string;
    farmerId: string;
    facilityId: string;
    chamberId: string | null;
    status: string;
    quantityKg: Prisma.Decimal;
    startDate: Date;
    expectedEndDate: Date;
  }> = {},
) {
  return {
    id: overrides.id ?? BOOKING_A,
    bookingNumber: "BK-TEST",
    farmerId: overrides.farmerId ?? FARMER_A,
    facilityId: overrides.facilityId ?? FACILITY_A,
    chamberId: overrides.chamberId ?? null,
    cropId: CROP_A,
    varietyId: null,
    quantityKg: overrides.quantityKg ?? new Prisma.Decimal(50),
    startDate: overrides.startDate ?? daysFromNow(1),
    expectedEndDate: overrides.expectedEndDate ?? daysFromNow(31),
    status: overrides.status ?? "PENDING",
    storageCost: new Prisma.Decimal(0),
    serviceCost: new Prisma.Decimal(0),
    transportCost: new Prisma.Decimal(0),
    cancellationFee: new Prisma.Decimal(0),
    totalCost: new Prisma.Decimal(0),
    createdAt: new Date(),
    updatedAt: new Date(),
    facility: { id: FACILITY_A, name: "Test", address: "Addr", district: "Dist", state: "State" },
    chamber: null,
    produceLot: { id: LOT_A, lotNumber: "LOT-1", currentQuantityKg: new Prisma.Decimal(1000) },
  } as any;
}

function mockFarmer(userId: string, role: string = "FARMER") {
  jest.mocked(prisma.user.findUnique).mockResolvedValue({ id: userId, role } as any);
}

function mockStorageOwner(userId: string, ownerId: string) {
  jest.mocked(prisma.storageOwner.findUnique).mockResolvedValue({ id: ownerId, userId } as any);
}

describe("AUTH - role checks for createBooking (non-FARMER 403)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns 403 FORBIDDEN when user not found during createBooking", async () => {
    jest.mocked(prisma.user.findUnique).mockResolvedValue(null);

    await expect(
      bookingService.createBooking("unknown-user", {
        facilityId: FACILITY_A,
        produceLotId: LOT_A,
        cropId: CROP_A,
        quantityKg: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });
  });

  it("returns 403 FORBIDDEN when BUYER attempts createBooking", async () => {
    mockFarmer(FARMER_A, "BUYER");

    await expect(
      bookingService.createBooking(FARMER_A, {
        facilityId: FACILITY_A,
        produceLotId: LOT_A,
        cropId: CROP_A,
        quantityKg: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });
    expect(bookingRepository.createBooking).not.toHaveBeenCalled();
  });

  it("returns 403 FORBIDDEN when STORAGE_OWNER attempts createBooking", async () => {
    mockFarmer("owner-user", "STORAGE_OWNER");

    await expect(
      bookingService.createBooking("owner-user", {
        facilityId: FACILITY_A,
        produceLotId: LOT_A,
        cropId: CROP_A,
        quantityKg: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });
    expect(bookingRepository.createBooking).not.toHaveBeenCalled();
  });

  it("returns 403 FORBIDDEN when ADMIN attempts createBooking", async () => {
    mockFarmer("admin-user", "ADMIN");

    await expect(
      bookingService.createBooking("admin-user", {
        facilityId: FACILITY_A,
        produceLotId: LOT_A,
        cropId: CROP_A,
        quantityKg: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });
    expect(bookingRepository.createBooking).not.toHaveBeenCalled();
  });
});

describe("AUTHORIZATION - farmer vs storage owner cross access", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("farmer cannot list owner bookings without owner profile (404)", async () => {
    jest.mocked(prisma.storageOwner.findUnique).mockResolvedValue(null);

    await expect(bookingService.listOwnerBookings(FARMER_A, {})).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
  });

  it("farmer cannot update owner booking status without owner profile (404)", async () => {
    jest.mocked(prisma.storageOwner.findUnique).mockResolvedValue(null);

    await expect(
      bookingService.updateOwnerBookingStatus(FARMER_A, BOOKING_A, "CONFIRMED"),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });
});

describe("PRODUCE LOT OWNERSHIP", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFarmer(FARMER_A);
  });

  it("Farmer A cannot use Farmer B's ProduceLot (returns 404 NOT_FOUND)", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest
      .mocked(bookingRepository.findProduceLotById)
      .mockResolvedValue(makeProduceLot({ farmerId: FARMER_B }));

    await expect(
      bookingService.createBooking(FARMER_A, {
        facilityId: FACILITY_A,
        produceLotId: LOT_B,
        cropId: CROP_A,
        quantityKg: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    expect(bookingRepository.createBooking).not.toHaveBeenCalled();
  });

  it("returns 404 when produceLotId does not exist at all", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findProduceLotById).mockResolvedValue(null);

    await expect(
      bookingService.createBooking(FARMER_A, {
        facilityId: FACILITY_A,
        produceLotId: "nonexistent-lot",
        cropId: CROP_A,
        quantityKg: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });
});

describe("BOOKING OWNERSHIP - farmer cross-access", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("Farmer A cannot view Farmer B's booking (404 NOT_FOUND)", async () => {
    jest.mocked(bookingRepository.findBookingByFarmerAndId).mockResolvedValue(null);

    await expect(bookingService.getBookingForFarmer(FARMER_A, BOOKING_B)).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
  });

  it("Farmer A cannot cancel Farmer B's booking (404 NOT_FOUND)", async () => {
    jest.mocked(bookingRepository.findBookingByFarmerAndId).mockResolvedValue(null);

    await expect(bookingService.cancelBookingForFarmer(FARMER_A, BOOKING_B)).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
    expect(bookingRepository.updateBookingStatus).not.toHaveBeenCalled();
  });
});

describe("STORAGE OWNER cross-facility management", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorageOwner("owner-user-a", OWNER_A);
  });

  it("Owner A cannot view booking belonging to Owner B's facility (404)", async () => {
    jest.mocked(bookingRepository.findBookingForOwner).mockResolvedValue(null);

    await expect(bookingService.getOwnerBooking("owner-user-a", BOOKING_B)).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
  });

  it("Owner A cannot update status on booking from Owner B's facility (404)", async () => {
    jest.mocked(bookingRepository.findBookingForOwner).mockResolvedValue(null);

    await expect(
      bookingService.updateOwnerBookingStatus("owner-user-a", BOOKING_B, "CONFIRMED"),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    expect(bookingRepository.updateBookingStatus).not.toHaveBeenCalled();
  });

  it("returns 404 when storage owner profile does not exist for getOwnerBooking", async () => {
    jest.mocked(prisma.storageOwner.findUnique).mockResolvedValue(null);

    await expect(bookingService.getOwnerBooking("random-user", BOOKING_A)).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
  });
});

describe("FACILITY/CHAMBER ownership - invalid chamber-facility relationship", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns NOT_FOUND when chamber exists but belongs to a different facility", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findChamberById).mockResolvedValue(null);

    await expect(
      bookingService.getAvailability({
        facilityId: FACILITY_A,
        chamberId: CHAMBER_WRONG_FACILITY,
        startAt: daysFromNow(1),
        endAt: daysFromNow(31),
        quantityKg: 10,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("createBooking returns NOT_FOUND for chamber not belonging to facility", async () => {
    mockFarmer(FARMER_A);
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findChamberById).mockResolvedValue(null);
    jest.mocked(bookingRepository.findProduceLotById).mockResolvedValue(makeProduceLot());

    await expect(
      bookingService.createBooking(FARMER_A, {
        facilityId: FACILITY_A,
        chamberId: CHAMBER_WRONG_FACILITY,
        produceLotId: LOT_A,
        cropId: CROP_A,
        quantityKg: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });
});

describe("FACILITY STATUS - inactive facilities cannot accept bookings", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFarmer(FARMER_A);
  });

  it("rejects booking creation for an inactive facility", async () => {
    jest
      .mocked(bookingRepository.findFacilityById)
      .mockResolvedValue(makeFacility({ totalCapacityKg: new Prisma.Decimal(100) }) as any);
    const inactiveFacility = { ...makeFacility(), status: "INACTIVE" } as any;
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(inactiveFacility);

    await expect(
      bookingService.createBooking(FARMER_A, {
        facilityId: FACILITY_A,
        produceLotId: LOT_A,
        cropId: CROP_A,
        quantityKg: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "FACILITY_UNAVAILABLE", statusCode: 409 });
  });
});

describe("FACILITY AND CHAMBER CAPACITY", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("counts chamber reservations against facility-wide unassigned booking capacity", async () => {
    jest
      .mocked(bookingRepository.findFacilityById)
      .mockResolvedValue(makeFacility({ totalCapacityKg: new Prisma.Decimal(100) }));
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([
      makeBooking({
        chamberId: CHAMBER_A,
        quantityKg: new Prisma.Decimal(80),
        status: "CONFIRMED",
      }),
    ] as never);

    const result = await bookingService.getAvailability({
      facilityId: FACILITY_A,
      startAt: daysFromNow(1),
      endAt: daysFromNow(31),
      quantityKg: 80,
    });

    expect(result.availabilityStatus).toBe("UNAVAILABLE");
    expect(result.facilityReservedQuantityKg).toBe("80");
    expect(result.facilityAvailableQuantityKg).toBe("20");
    expect(result.availableQuantityKg).toBe("20");
  });

  it("counts unassigned facility reservations against chamber booking capacity", async () => {
    jest
      .mocked(bookingRepository.findFacilityById)
      .mockResolvedValue(makeFacility({ totalCapacityKg: new Prisma.Decimal(100) }));
    jest
      .mocked(bookingRepository.findChamberById)
      .mockResolvedValue(makeChamber({ capacityKg: new Prisma.Decimal(60) }));
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([
      makeBooking({
        chamberId: null,
        quantityKg: new Prisma.Decimal(80),
        status: "PENDING",
      }),
    ] as never);

    const result = await bookingService.getAvailability({
      facilityId: FACILITY_A,
      chamberId: CHAMBER_A,
      startAt: daysFromNow(1),
      endAt: daysFromNow(31),
      quantityKg: 30,
    });

    expect(result.availabilityStatus).toBe("UNAVAILABLE");
    expect(result.chamberReservedQuantityKg).toBe("0");
    expect(result.facilityReservedQuantityKg).toBe("80");
    expect(result.availableQuantityKg).toBe("20");
  });

  it("enforces chamber limits and all-chamber facility-wide limits together", async () => {
    jest
      .mocked(bookingRepository.findFacilityById)
      .mockResolvedValue(makeFacility({ totalCapacityKg: new Prisma.Decimal(100) }));
    jest
      .mocked(bookingRepository.findChamberById)
      .mockResolvedValue(makeChamber({ capacityKg: new Prisma.Decimal(60) }));
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([
      makeBooking({
        chamberId: CHAMBER_B,
        quantityKg: new Prisma.Decimal(50),
        status: "ACTIVE",
      }),
    ] as never);

    const result = await bookingService.getAvailability({
      facilityId: FACILITY_A,
      chamberId: CHAMBER_A,
      startAt: daysFromNow(1),
      endAt: daysFromNow(31),
      quantityKg: 60,
    });

    expect(result.availabilityStatus).toBe("UNAVAILABLE");
    expect(result.chamberReservedQuantityKg).toBe("0");
    expect(result.facilityAvailableQuantityKg).toBe("50");
    expect(result.availableQuantityKg).toBe("50");
  });
});

describe("VALIDATION - input validation errors", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("invalid facilityId returns NOT_FOUND 404 on getAvailability", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(null);

    await expect(
      bookingService.getAvailability({
        facilityId: "bad-facility",
        startAt: daysFromNow(1),
        endAt: daysFromNow(31),
        quantityKg: 10,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("invalid chamberId returns NOT_FOUND 404 on getAvailability", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findChamberById).mockResolvedValue(null);

    await expect(
      bookingService.getAvailability({
        facilityId: FACILITY_A,
        chamberId: "bad-chamber",
        startAt: daysFromNow(1),
        endAt: daysFromNow(31),
        quantityKg: 10,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("invalid produceLotId returns NOT_FOUND 404 on createBooking", async () => {
    mockFarmer(FARMER_A);
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findProduceLotById).mockResolvedValue(null);

    await expect(
      bookingService.createBooking(FARMER_A, {
        facilityId: FACILITY_A,
        produceLotId: "bad-lot",
        cropId: CROP_A,
        quantityKg: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("invalid quantity (zero) returns 422 VALIDATION_ERROR", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());

    await expect(
      bookingService.getAvailability({
        facilityId: FACILITY_A,
        startAt: daysFromNow(1),
        endAt: daysFromNow(31),
        quantityKg: 0,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", statusCode: 422 });
  });

  it("invalid quantity (negative) returns 422 VALIDATION_ERROR", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());

    await expect(
      bookingService.getAvailability({
        facilityId: FACILITY_A,
        startAt: daysFromNow(1),
        endAt: daysFromNow(31),
        quantityKg: -5,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", statusCode: 422 });
  });

  it("start date >= end date returns 422 VALIDATION_ERROR (equal)", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    const sameDate = daysFromNow(5);

    await expect(
      bookingService.getAvailability({
        facilityId: FACILITY_A,
        startAt: sameDate,
        endAt: sameDate,
        quantityKg: 10,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", statusCode: 422 });
  });

  it("end date before start date returns 422 VALIDATION_ERROR", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());

    await expect(
      bookingService.getAvailability({
        facilityId: FACILITY_A,
        startAt: daysFromNow(10),
        endAt: daysFromNow(5),
        quantityKg: 10,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", statusCode: 422 });
  });

  it("missing/no pricing returns 422 PRICING_UNAVAILABLE", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.getApplicablePricing).mockResolvedValue([]);

    await expect(
      bookingService.calculateEstimatedPrice({
        facilityId: FACILITY_A,
        quantityKg: 100,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "PRICING_UNAVAILABLE", statusCode: 422 });
  });

  it("cropId mismatch with produceLot returns 422 VALIDATION_ERROR", async () => {
    mockFarmer(FARMER_A);
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest
      .mocked(bookingRepository.findProduceLotById)
      .mockResolvedValue(makeProduceLot({ cropId: "crop-different" }));

    await expect(
      bookingService.createBooking(FARMER_A, {
        facilityId: FACILITY_A,
        produceLotId: LOT_A,
        cropId: CROP_A,
        quantityKg: 10,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", statusCode: 422 });
    expect(bookingRepository.createBooking).not.toHaveBeenCalled();
  });
});

describe("AVAILABILITY - capacity calculation scenarios", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("empty chamber cap=100 reports avail=100", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findChamberById).mockResolvedValue(makeChamber());
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([]);

    const result = await bookingService.getAvailability({
      facilityId: FACILITY_A,
      chamberId: CHAMBER_A,
      startAt: daysFromNow(1),
      endAt: daysFromNow(31),
      quantityKg: 50,
    });

    expect(result.availabilityStatus).toBe("AVAILABLE");
    expect(result.totalCapacityKg).toBe("100");
    expect(result.reservedQuantityKg).toBe("0");
    expect(result.availableQuantityKg).toBe("100");
  });

  it("existing active booking 60 -> avail=40", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findChamberById).mockResolvedValue(makeChamber());
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([
      {
        id: BOOKING_A,
        quantityKg: new Prisma.Decimal(60),
        chamberId: CHAMBER_A,
        facilityId: FACILITY_A,
        status: "ACTIVE",
        startDate: daysFromNow(1),
        expectedEndDate: daysFromNow(31),
      },
    ]);

    const result = await bookingService.getAvailability({
      facilityId: FACILITY_A,
      chamberId: CHAMBER_A,
      startAt: daysFromNow(1),
      endAt: daysFromNow(31),
      quantityKg: 30,
    });

    expect(result.availabilityStatus).toBe("AVAILABLE");
    expect(result.reservedQuantityKg).toBe("60");
    expect(result.availableQuantityKg).toBe("40");
  });

  it("cancelled booking 60 does not consume capacity -> avail=100", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findChamberById).mockResolvedValue(makeChamber());
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([
      {
        id: BOOKING_A,
        quantityKg: new Prisma.Decimal(60),
        chamberId: CHAMBER_A,
        facilityId: FACILITY_A,
        status: "CANCELLED",
        startDate: daysFromNow(1),
        expectedEndDate: daysFromNow(31),
      },
    ]);

    const result = await bookingService.getAvailability({
      facilityId: FACILITY_A,
      chamberId: CHAMBER_A,
      startAt: daysFromNow(1),
      endAt: daysFromNow(31),
      quantityKg: 90,
    });

    expect(result.availabilityStatus).toBe("AVAILABLE");
    expect(result.reservedQuantityKg).toBe("0");
    expect(result.availableQuantityKg).toBe("100");
  });

  it("overlapping interval includes reserved booking in calculation and marks request unavailable", async () => {
    const bookingStart = daysFromNow(5);
    const bookingEnd = daysFromNow(15);
    const requestedStart = daysFromNow(1);
    const requestedEnd = daysFromNow(31);

    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([
      {
        id: BOOKING_A,
        quantityKg: new Prisma.Decimal(60),
        chamberId: null,
        facilityId: FACILITY_A,
        status: "CONFIRMED",
        startDate: bookingStart,
        expectedEndDate: bookingEnd,
      },
    ]);

    const result = await bookingService.getAvailability({
      facilityId: FACILITY_A,
      startAt: requestedStart,
      endAt: requestedEnd,
      quantityKg: 50,
    });

    expect(result.reservedQuantityKg).toBe("60");
    expect(result.availableQuantityKg).toBe("40");
    expect(result.availabilityStatus).toBe("UNAVAILABLE");
  });

  it("non-overlapping interval excludes booking from calculation", async () => {
    const requestedStart = daysFromNow(1);
    const requestedEnd = daysFromNow(30);

    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([]);

    const result = await bookingService.getAvailability({
      facilityId: FACILITY_A,
      startAt: requestedStart,
      endAt: requestedEnd,
      quantityKg: 90,
    });

    expect(result.reservedQuantityKg).toBe("0");
    expect(result.availableQuantityKg).toBe("100");
  });

  it("adjacent intervals (end == next start) are not overlapping -> avail=100", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([]);

    const result = await bookingService.getAvailability({
      facilityId: FACILITY_A,
      startAt: daysFromNow(31),
      endAt: daysFromNow(61),
      quantityKg: 95,
    });

    expect(result.availabilityStatus).toBe("AVAILABLE");
    expect(result.reservedQuantityKg).toBe("0");
  });

  it("insufficient quantity requested returns 409 CAPACITY_UNAVAILABLE", async () => {
    mockFarmer(FARMER_A);
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findProduceLotById).mockResolvedValue(makeProduceLot());
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([
      {
        id: BOOKING_A,
        quantityKg: new Prisma.Decimal(70),
        chamberId: null,
        facilityId: FACILITY_A,
        status: "ACTIVE",
        startDate: daysFromNow(1),
        expectedEndDate: daysFromNow(31),
      },
    ]);
    jest.mocked(bookingRepository.getApplicablePricing).mockResolvedValue([makePrice()]);
    jest.mocked(prisma.$transaction).mockImplementation(async (fn) => fn({} as any));
    jest.mocked(bookingRepository.createBooking).mockResolvedValue(makeBooking());

    await expect(
      bookingService.createBooking(FARMER_A, {
        facilityId: FACILITY_A,
        produceLotId: LOT_A,
        cropId: CROP_A,
        quantityKg: 50,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "CAPACITY_UNAVAILABLE", statusCode: 409 });
  });
});

describe("PRICING - calculateEstimatedPrice per unit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("PER_KG_PER_DAY: 1000kg, 0.5/kg/day, 30d = 15000", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest
      .mocked(bookingRepository.getApplicablePricing)
      .mockResolvedValue([makePrice({ unit: "PER_KG_PER_DAY", price: new Prisma.Decimal("0.5") })]);

    const result = await bookingService.calculateEstimatedPrice({
      facilityId: FACILITY_A,
      quantityKg: 1000,
      startDate: daysFromNow(0),
      endDate: daysFromNow(30),
    });

    expect(result.pricingUnit).toBe("PER_KG_PER_DAY");
    expect(result.estimatedTotal).toBe("15000");
    expect(result.durationDays).toBe(30);
  });

  it("PER_TON_PER_DAY pricing calculation", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest
      .mocked(bookingRepository.getApplicablePricing)
      .mockResolvedValue([
        makePrice({ unit: "PER_TON_PER_DAY", price: new Prisma.Decimal("500") }),
      ]);

    const result = await bookingService.calculateEstimatedPrice({
      facilityId: FACILITY_A,
      quantityKg: 2000,
      startDate: new Date("2025-01-01T00:00:00.000Z"),
      endDate: new Date("2025-01-11T00:00:00.000Z"),
    });

    expect(result.pricingUnit).toBe("PER_TON_PER_DAY");
    expect(result.estimatedTotal).toBe("10000");
  });

  it("PER_KG_PER_MONTH pricing calculation", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest
      .mocked(bookingRepository.getApplicablePricing)
      .mockResolvedValue([
        makePrice({ unit: "PER_KG_PER_MONTH", price: new Prisma.Decimal("15") }),
      ]);

    const result = await bookingService.calculateEstimatedPrice({
      facilityId: FACILITY_A,
      quantityKg: 1000,
      startDate: daysFromNow(0),
      endDate: daysFromNow(30),
    });

    expect(result.pricingUnit).toBe("PER_KG_PER_MONTH");
    expect(result.estimatedTotal).toBe("15000");
  });

  it("PER_TON_PER_MONTH pricing calculation", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest
      .mocked(bookingRepository.getApplicablePricing)
      .mockResolvedValue([
        makePrice({ unit: "PER_TON_PER_MONTH", price: new Prisma.Decimal("15000") }),
      ]);

    const result = await bookingService.calculateEstimatedPrice({
      facilityId: FACILITY_A,
      quantityKg: 3000,
      startDate: daysFromNow(0),
      endDate: daysFromNow(30),
    });

    expect(result.pricingUnit).toBe("PER_TON_PER_MONTH");
    expect(result.estimatedTotal).toBe("45000");
  });

  it("FIXED pricing returns price unchanged regardless of qty/duration", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest
      .mocked(bookingRepository.getApplicablePricing)
      .mockResolvedValue([makePrice({ unit: "FIXED", price: new Prisma.Decimal("9999") })]);

    const result = await bookingService.calculateEstimatedPrice({
      facilityId: FACILITY_A,
      quantityKg: 5000,
      startDate: daysFromNow(0),
      endDate: daysFromNow(60),
    });

    expect(result.pricingUnit).toBe("FIXED");
    expect(result.estimatedTotal).toBe("9999");
  });

  it("CUSTOM pricing returns price unchanged", async () => {
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest
      .mocked(bookingRepository.getApplicablePricing)
      .mockResolvedValue([makePrice({ unit: "CUSTOM", price: new Prisma.Decimal("4242") })]);

    const result = await bookingService.calculateEstimatedPrice({
      facilityId: FACILITY_A,
      quantityKg: 100,
      startDate: daysFromNow(0),
      endDate: daysFromNow(5),
    });

    expect(result.pricingUnit).toBe("CUSTOM");
    expect(result.estimatedTotal).toBe("4242");
  });
});

describe("LIFECYCLE - happy path and transitions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("create success: farmer creates booking with valid inputs -> PENDING", async () => {
    mockFarmer(FARMER_A);
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findProduceLotById).mockResolvedValue(makeProduceLot());
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([]);
    jest.mocked(bookingRepository.getApplicablePricing).mockResolvedValue([makePrice()]);

    const created = makeBooking({ status: "PENDING", farmerId: FARMER_A });
    jest.mocked(prisma.$transaction).mockImplementation(async (fn) => {
      const innerTx = {} as any;
      return fn(innerTx);
    });
    jest.mocked(bookingRepository.createBooking).mockResolvedValue(created);
    jest.mocked(bookingRepository.updateProduceLotBooking).mockResolvedValue({} as any);

    const result = await bookingService.createBooking(FARMER_A, {
      facilityId: FACILITY_A,
      produceLotId: LOT_A,
      cropId: CROP_A,
      quantityKg: 50,
      startDate: daysFromNow(1),
      endDate: daysFromNow(31),
    });

    expect(result).toEqual(created);
    expect(bookingRepository.createBooking).toHaveBeenCalledTimes(1);
    expect(bookingRepository.updateProduceLotBooking).toHaveBeenCalledWith(
      LOT_A,
      created.id,
      expect.any(Object),
    );
  });

  it("rolls back booking creation when the produce lot was linked concurrently", async () => {
    mockFarmer(FARMER_A);
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findProduceLotById).mockResolvedValue(makeProduceLot());
    jest.mocked(bookingRepository.findOverlappingBookings).mockResolvedValue([]);
    jest.mocked(bookingRepository.getApplicablePricing).mockResolvedValue([makePrice()]);
    jest.mocked(bookingRepository.createBooking).mockResolvedValue(makeBooking());
    jest.mocked(bookingRepository.updateProduceLotBooking).mockResolvedValue(false);
    jest.mocked(prisma.$transaction).mockImplementation(async (fn) => fn({} as any));

    await expect(
      bookingService.createBooking(FARMER_A, {
        facilityId: FACILITY_A,
        produceLotId: LOT_A,
        cropId: CROP_A,
        quantityKg: 50,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "PRODUCE_LOT_ALREADY_BOOKED", statusCode: 409 });
  });

  it("does not create another booking for an already-linked produce lot", async () => {
    mockFarmer(FARMER_A);
    jest.mocked(bookingRepository.findFacilityById).mockResolvedValue(makeFacility());
    jest.mocked(bookingRepository.findProduceLotById).mockResolvedValue({
      ...makeProduceLot(),
      bookingId: BOOKING_A,
    } as any);

    await expect(
      bookingService.createBooking(FARMER_A, {
        facilityId: FACILITY_A,
        produceLotId: LOT_A,
        cropId: CROP_A,
        quantityKg: 50,
        startDate: daysFromNow(1),
        endDate: daysFromNow(31),
      }),
    ).rejects.toMatchObject({ code: "PRODUCE_LOT_ALREADY_BOOKED", statusCode: 409 });
    expect(bookingRepository.createBooking).not.toHaveBeenCalled();
  });

  it("list own bookings: farmer gets only own bookings with pagination", async () => {
    const bookings = [makeBooking({ farmerId: FARMER_A })];
    jest.mocked(bookingRepository.listBookingsForFarmer).mockResolvedValue(bookings);
    jest.mocked(prisma.storageBooking.count).mockResolvedValue(1);

    const result = await bookingService.listFarmerBookings(FARMER_A, { page: 1, pageSize: 20 });

    expect(result.items.length).toBe(1);
    expect(result.total).toBe(1);
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(20);
  });

  it("detail own booking: farmer views their own booking details", async () => {
    const booking = makeBooking({ id: BOOKING_A, farmerId: FARMER_A, status: "PENDING" });
    jest.mocked(bookingRepository.findBookingByFarmerAndId).mockResolvedValue(booking);

    const result = await bookingService.getBookingForFarmer(FARMER_A, BOOKING_A);

    expect(result.id).toBe(BOOKING_A);
    expect(result.facility).toBeDefined();
    expect(result.produceLot).toBeDefined();
  });

  it("cancel active: farmer cancels an active booking", async () => {
    const booking = makeBooking({ id: BOOKING_A, farmerId: FARMER_A, status: "ACTIVE" });
    jest.mocked(bookingRepository.findBookingByFarmerAndId).mockResolvedValue(booking);
    const cancelled = { ...booking, status: "CANCELLED" };
    jest.mocked(bookingRepository.updateBookingStatus).mockResolvedValue(cancelled as any);

    const result = await bookingService.cancelBookingForFarmer(FARMER_A, BOOKING_A);

    expect(bookingRepository.updateBookingStatus).toHaveBeenCalledWith(
      BOOKING_A,
      { set: "CANCELLED" },
      { cancellationFee: new Prisma.Decimal(0), totalCost: new Prisma.Decimal(0) },
    );
    expect(result.status).toBe("CANCELLED");
  });

  it("cancel PENDING booking is allowed (restores capacity conceptually)", async () => {
    const booking = makeBooking({ id: BOOKING_A, farmerId: FARMER_A, status: "PENDING" });
    jest.mocked(bookingRepository.findBookingByFarmerAndId).mockResolvedValue(booking);
    const cancelled = { ...booking, status: "CANCELLED" };
    jest.mocked(bookingRepository.updateBookingStatus).mockResolvedValue(cancelled as any);

    const result = await bookingService.cancelBookingForFarmer(FARMER_A, BOOKING_A);

    expect(result.status).toBe("CANCELLED");
    expect(bookingRepository.updateBookingStatus).toHaveBeenCalledTimes(1);
  });

  it("owner allowed transitions: PENDING->CONFIRMED, CONFIRMED->ACTIVE, ACTIVE->COMPLETED", async () => {
    mockStorageOwner("owner-user-a", OWNER_A);

    const pendingBooking = makeBooking({ id: BOOKING_A, status: "PENDING" });
    jest.mocked(bookingRepository.findBookingForOwner).mockResolvedValueOnce(pendingBooking);
    jest
      .mocked(bookingRepository.updateBookingStatus)
      .mockResolvedValueOnce({ ...pendingBooking, status: "CONFIRMED" } as any);
    let r = await bookingService.updateOwnerBookingStatus("owner-user-a", BOOKING_A, "CONFIRMED");
    expect(r.status).toBe("CONFIRMED");

    const confirmedBooking = makeBooking({ id: BOOKING_A, status: "CONFIRMED" });
    jest.mocked(bookingRepository.findBookingForOwner).mockResolvedValueOnce(confirmedBooking);
    jest
      .mocked(bookingRepository.updateBookingStatus)
      .mockResolvedValueOnce({ ...confirmedBooking, status: "ACTIVE" } as any);
    r = await bookingService.updateOwnerBookingStatus("owner-user-a", BOOKING_A, "ACTIVE");
    expect(r.status).toBe("ACTIVE");

    const activeBooking = makeBooking({ id: BOOKING_A, status: "ACTIVE" });
    jest.mocked(bookingRepository.findBookingForOwner).mockResolvedValueOnce(activeBooking);
    jest
      .mocked(bookingRepository.updateBookingStatus)
      .mockResolvedValueOnce({ ...activeBooking, status: "COMPLETED" } as any);
    r = await bookingService.updateOwnerBookingStatus("owner-user-a", BOOKING_A, "COMPLETED");
    expect(r.status).toBe("COMPLETED");
  });

  it("invalid transitions return 409 BOOKING_STATUS_INVALID", async () => {
    mockStorageOwner("owner-user-a", OWNER_A);

    const completed = makeBooking({ id: BOOKING_A, status: "COMPLETED" });
    jest.mocked(bookingRepository.findBookingForOwner).mockResolvedValue(completed);

    await expect(
      bookingService.updateOwnerBookingStatus("owner-user-a", BOOKING_A, "CANCELLED"),
    ).rejects.toMatchObject({ code: "BOOKING_STATUS_INVALID", statusCode: 409 });
    expect(bookingRepository.updateBookingStatus).not.toHaveBeenCalled();

    const cancelled = makeBooking({ id: BOOKING_A, status: "CANCELLED" });
    jest.mocked(bookingRepository.findBookingForOwner).mockResolvedValue(cancelled);

    await expect(
      bookingService.updateOwnerBookingStatus("owner-user-a", BOOKING_A, "ACTIVE"),
    ).rejects.toMatchObject({ code: "BOOKING_STATUS_INVALID", statusCode: 409 });
  });

  it("farmer cannot cancel a completed booking (409 invalid transition)", async () => {
    const completed = makeBooking({ id: BOOKING_A, farmerId: FARMER_A, status: "COMPLETED" });
    jest.mocked(bookingRepository.findBookingByFarmerAndId).mockResolvedValue(completed);

    await expect(bookingService.cancelBookingForFarmer(FARMER_A, BOOKING_A)).rejects.toMatchObject({
      code: "BOOKING_STATUS_INVALID",
      statusCode: 409,
    });
    expect(bookingRepository.updateBookingStatus).not.toHaveBeenCalled();
  });

  it("cross-user lifecycle rejected: owner cannot update status via farmer endpoint", async () => {
    jest.mocked(bookingRepository.findBookingByFarmerAndId).mockResolvedValue(null);

    await expect(bookingService.cancelBookingForFarmer(FARMER_B, BOOKING_A)).rejects.toMatchObject({
      code: "NOT_FOUND",
      statusCode: 404,
    });
  });
});
