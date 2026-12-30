jest.mock("../src/modules/transport/transport.repository", () => ({
  transportRepository: {
    findVehicleById: jest.fn(),
    findTransporterById: jest.fn(),
  },
}));
jest.mock("../src/modules/transport/geoapify.service", () => ({
  geoapifyService: { getCoordinates: jest.fn(), getDistance: jest.fn() },
}));
jest.mock("../src/modules/transport/rate-card.service", () => ({
  rateCardService: { findBestRate: jest.fn() },
}));

import { Prisma } from "@prisma/client";
import { transportEstimationSchema, transportManualCostSchema } from "@scs/validation";
import { geoapifyService } from "../src/modules/transport/geoapify.service";
import { rateCardService } from "../src/modules/transport/rate-card.service";
import { transportRepository } from "../src/modules/transport/transport.repository";
import { transportEstimationService } from "../src/modules/transport/transport-estimation.service";

describe("Transport Estimation Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .mocked(geoapifyService.getCoordinates)
      .mockRejectedValue(new Error("Geoapify API key is not configured"));
    jest.mocked(geoapifyService.getDistance).mockResolvedValue(0);
    jest.mocked(rateCardService.findBestRate).mockResolvedValue(null);
  });

  describe("estimateCost", () => {
    it("requires pickup address", async () => {
      await expect(
        transportEstimationService.estimateCost({
          pickupAddress: "",
          deliveryAddress: "Delivery Address",
          quantityKg: 100,
        }),
      ).rejects.toMatchObject({ code: "MISSING_PICKUP_ADDRESS", statusCode: 422 });
    });

    it("requires delivery address", async () => {
      await expect(
        transportEstimationService.estimateCost({
          pickupAddress: "Pickup Address",
          deliveryAddress: "",
          quantityKg: 100,
        }),
      ).rejects.toMatchObject({ code: "MISSING_DELIVERY_ADDRESS", statusCode: 422 });
    });

    it("requires positive quantity", async () => {
      await expect(
        transportEstimationService.estimateCost({
          pickupAddress: "Pickup Address",
          deliveryAddress: "Delivery Address",
          quantityKg: 0,
        }),
      ).rejects.toMatchObject({ code: "INVALID_QUANTITY", statusCode: 422 });

      await expect(
        transportEstimationService.estimateCost({
          pickupAddress: "Pickup Address",
          deliveryAddress: "Delivery Address",
          quantityKg: -10,
        }),
      ).rejects.toMatchObject({ code: "INVALID_QUANTITY", statusCode: 422 });
    });

    it("rejects invalid quantity (NaN)", async () => {
      await expect(
        transportEstimationService.estimateCost({
          pickupAddress: "Pickup Address",
          deliveryAddress: "Delivery Address",
          quantityKg: NaN,
        }),
      ).rejects.toMatchObject({ code: "INVALID_QUANTITY", statusCode: 422 });
    });

    it("returns estimation result with basic data", async () => {
      const result = await transportEstimationService.estimateCost({
        pickupAddress: "Farm Location",
        deliveryAddress: "Storage Facility",
        quantityKg: 500,
      });

      expect(result.canEstimateCost).toBe(false);
      expect(result.reason).toContain("Geoapify API key");
      expect(result.availableData.pickupAddress).toBe("Farm Location");
      expect(result.availableData.deliveryAddress).toBe("Storage Facility");
      expect(result.availableData.quantityKg).toBe("500");
      expect(result.availableData.vehicleType).toBeUndefined();
      expect(result.availableData.vehicleCapacityKg).toBeUndefined();
      expect(result.availableData.transporterName).toBeUndefined();
      expect(result.availableData.hasVehicleCoordinates).toBe(false);
      expect(result.availableData.hasLocationCoordinates).toBe(false);
      expect(result.missingData.distanceKm).toBe("UNAVAILABLE");
      expect(result.missingData.rateCard).toBe("NOT_FOUND");
      expect(result.missingData.pickupLocationId).toBe("NOT_STORED");
      expect(result.missingData.deliveryLocationId).toBe("NOT_STORED");
      expect(result.recommendation).toContain("rate card");
    });

    it("calculates the estimate with Decimal precision and refrigerated surcharge", async () => {
      jest.mocked(geoapifyService.getCoordinates).mockResolvedValueOnce({ lat: 12, lng: 77 });
      jest.mocked(geoapifyService.getCoordinates).mockResolvedValueOnce({ lat: 13, lng: 78 });
      jest.mocked(geoapifyService.getDistance).mockResolvedValue(12.345);
      jest.mocked(rateCardService.findBestRate).mockResolvedValue({
        id: "rate-1",
        transporterId: null,
        vehicleType: "Truck",
        baseFare: new Prisma.Decimal("10.10"),
        ratePerKm: new Prisma.Decimal("2.20"),
        perKgRate: new Prisma.Decimal("0.15"),
        minCharge: new Prisma.Decimal("30.00"),
        refrigeratedSurcharge: new Prisma.Decimal("1.25"),
        isActive: true,
        effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
        effectiveUntil: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      jest.mocked(transportRepository.findVehicleById).mockResolvedValue({
        id: "vehicle-1",
        vehicleType: "Truck",
        vehicleNumber: "TRUCK-001",
        capacityKg: new Prisma.Decimal(1000),
        refrigerated: true,
        insulated: false,
        minTemperature: null,
        maxTemperature: null,
        isActive: true,
        transporterId: "transporter-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await transportEstimationService.estimateCost({
        pickupAddress: "Farm Location",
        deliveryAddress: "Storage Facility",
        quantityKg: 10,
        vehicleId: "vehicle-1",
      });

      expect(result.canEstimateCost).toBe(true);
      expect(result.estimate).toMatchObject({
        distanceKm: "12.35",
        baseFare: "10.10",
        ratePerKm: "2.20",
        perKgRate: "0.15",
        minCharge: "30.00",
        refrigeratedSurcharge: "1.25",
        totalCost: "40.01",
        currency: "INR",
      });
      expect(rateCardService.findBestRate).toHaveBeenCalledWith("transporter-1", "Truck");
    });

    it("applies the minimum charge when the calculated fare is lower", async () => {
      jest.mocked(geoapifyService.getCoordinates).mockResolvedValue({ lat: 12, lng: 77 });
      jest.mocked(geoapifyService.getDistance).mockResolvedValue(1);
      jest.mocked(rateCardService.findBestRate).mockResolvedValue({
        id: "rate-2",
        transporterId: null,
        vehicleType: "Van",
        baseFare: new Prisma.Decimal("1.00"),
        ratePerKm: new Prisma.Decimal("1.00"),
        perKgRate: new Prisma.Decimal("0.00"),
        minCharge: new Prisma.Decimal("25.00"),
        refrigeratedSurcharge: null,
        isActive: true,
        effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
        effectiveUntil: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await transportEstimationService.estimateCost({
        pickupAddress: "Origin",
        deliveryAddress: "Destination",
        quantityKg: 1,
        vehicleType: "Van",
      });

      expect(result.estimate?.totalCost).toBe("25.00");
    });

    it("includes vehicle information when vehicleId is provided", async () => {
      jest.mocked(transportRepository.findVehicleById).mockResolvedValue({
        id: "vehicle-1",
        vehicleType: "Truck",
        vehicleNumber: "TRUCK-001",
        capacityKg: new Prisma.Decimal(1000),
        refrigerated: true,
        insulated: false,
        minTemperature: null,
        maxTemperature: null,
        isActive: true,
        transporterId: "transporter-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await transportEstimationService.estimateCost({
        pickupAddress: "Farm Location",
        deliveryAddress: "Storage Facility",
        quantityKg: 500,
        vehicleId: "vehicle-1",
      });

      expect(result.availableData.vehicleType).toBe("Truck");
      expect(result.availableData.vehicleCapacityKg).toBe("1000");
      expect(transportRepository.findVehicleById).toHaveBeenCalledWith("vehicle-1");
    });

    it("rejects when quantity exceeds vehicle capacity", async () => {
      jest.mocked(transportRepository.findVehicleById).mockResolvedValue({
        id: "vehicle-1",
        vehicleType: "Truck",
        vehicleNumber: "TRUCK-001",
        capacityKg: new Prisma.Decimal(1000),
        refrigerated: true,
        insulated: false,
        minTemperature: null,
        maxTemperature: null,
        isActive: true,
        transporterId: "transporter-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await expect(
        transportEstimationService.estimateCost({
          pickupAddress: "Farm Location",
          deliveryAddress: "Storage Facility",
          quantityKg: 1500,
          vehicleId: "vehicle-1",
        }),
      ).rejects.toMatchObject({ code: "QUANTITY_EXCEEDS_CAPACITY", statusCode: 422 });
    });

    it("rejects when vehicle not found", async () => {
      jest.mocked(transportRepository.findVehicleById).mockResolvedValue(null);

      await expect(
        transportEstimationService.estimateCost({
          pickupAddress: "Farm Location",
          deliveryAddress: "Storage Facility",
          quantityKg: 500,
          vehicleId: "non-existent-vehicle",
        }),
      ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    });

    it("includes transporter information when transporterId is provided", async () => {
      jest.mocked(transportRepository.findTransporterById).mockResolvedValue({
        id: "transporter-1",
        userId: "user-1",
        companyName: "Fast Transport Co",
        verificationStatus: "VERIFIED",
        createdAt: new Date(),
        updatedAt: new Date(),
        vehicles: [],
      } as never);

      const result = await transportEstimationService.estimateCost({
        pickupAddress: "Farm Location",
        deliveryAddress: "Storage Facility",
        quantityKg: 500,
        transporterId: "transporter-1",
      });

      expect(result.availableData.transporterName).toBe("Fast Transport Co");
      expect(transportRepository.findTransporterById).toHaveBeenCalledWith("transporter-1");
    });

    it("rejects when transporter not found", async () => {
      jest.mocked(transportRepository.findTransporterById).mockResolvedValue(null);

      await expect(
        transportEstimationService.estimateCost({
          pickupAddress: "Farm Location",
          deliveryAddress: "Storage Facility",
          quantityKg: 500,
          transporterId: "non-existent-transporter",
        }),
      ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    });

    it("includes both vehicle and transporter information when both are provided", async () => {
      jest.mocked(transportRepository.findVehicleById).mockResolvedValue({
        id: "vehicle-1",
        vehicleType: "Truck",
        vehicleNumber: "TRUCK-001",
        capacityKg: new Prisma.Decimal(1000),
        refrigerated: true,
        insulated: false,
        minTemperature: null,
        maxTemperature: null,
        isActive: true,
        transporterId: "transporter-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      } as never);

      jest.mocked(transportRepository.findTransporterById).mockResolvedValue({
        id: "transporter-1",
        userId: "user-1",
        companyName: "Fast Transport Co",
        verificationStatus: "VERIFIED",
        createdAt: new Date(),
        updatedAt: new Date(),
        vehicles: [],
      } as never);

      const result = await transportEstimationService.estimateCost({
        pickupAddress: "Farm Location",
        deliveryAddress: "Storage Facility",
        quantityKg: 500,
        vehicleId: "vehicle-1",
        transporterId: "transporter-1",
      });

      expect(result.availableData.vehicleType).toBe("Truck");
      expect(result.availableData.vehicleCapacityKg).toBe("1000");
      expect(result.availableData.transporterName).toBe("Fast Transport Co");
    });
  });

  describe("validateManualCost", () => {
    it("requires pickup address", async () => {
      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "",
        deliveryAddress: "Delivery Address",
        quantityKg: 100,
        manualPrice: 500,
      });

      expect(result.valid).toBe(false);
      expect(result.warnings).toContain("Pickup address is required");
    });

    it("requires delivery address", async () => {
      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "",
        quantityKg: 100,
        manualPrice: 500,
      });

      expect(result.valid).toBe(false);
      expect(result.warnings).toContain("Delivery address is required");
    });

    it("requires positive quantity", async () => {
      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 0,
        manualPrice: 500,
      });

      expect(result.valid).toBe(false);
      expect(result.warnings).toContain("Quantity must be a positive number");
    });

    it("requires non-negative manual price", async () => {
      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 100,
        manualPrice: -50,
      });

      expect(result.valid).toBe(false);
      expect(result.warnings).toContain("Manual price must be a non-negative number");
    });

    it("validates reasonable manual cost", async () => {
      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 100,
        manualPrice: 500,
      });

      expect(result.valid).toBe(true);
      expect(result.warnings).toHaveLength(0);
      expect(result.costPerKg).toBe("5.00");
    });

    it("warns on high cost per kg (> ₹100/kg)", async () => {
      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 10,
        manualPrice: 1500, // ₹150/kg
      });

      expect(result.valid).toBe(true);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0]).toContain("High cost per kg");
      expect(result.warnings[0]).toContain("₹150.00/kg");
      expect(result.costPerKg).toBe("150.00");
    });

    it("warns on low cost per kg (< ₹0.10/kg)", async () => {
      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 1000,
        manualPrice: 5, // ₹0.005/kg
      });

      expect(result.valid).toBe(true);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0]).toContain("Low cost per kg");
      expect(result.warnings[0]).toContain("₹0.01/kg");
      expect(result.costPerKg).toBe("0.01");
    });

    it("rejects when quantity exceeds vehicle capacity", async () => {
      jest.mocked(transportRepository.findVehicleById).mockResolvedValue({
        id: "vehicle-1",
        vehicleType: "Truck",
        vehicleNumber: "TRUCK-001",
        capacityKg: new Prisma.Decimal(1000),
        refrigerated: true,
        insulated: false,
        minTemperature: null,
        maxTemperature: null,
        isActive: true,
        transporterId: "transporter-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      } as never);

      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 1500,
        manualPrice: 500,
        vehicleId: "vehicle-1",
      });

      expect(result.valid).toBe(false);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0]).toContain("exceeds vehicle capacity");
      expect(result.costPerKg).toBe("0.33");
    });

    it("validates without vehicle capacity check when no vehicle provided", async () => {
      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 10000, // Very large quantity
        manualPrice: 5000,
      });

      expect(result.valid).toBe(true);
      expect(result.warnings).toHaveLength(0);
      expect(result.costPerKg).toBe("0.50");
    });

    it("accepts zero manual price (free transport) without warning", async () => {
      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 100,
        manualPrice: 0,
      });

      expect(result.valid).toBe(true);
      // Zero price (free transport) should not trigger low cost warning
      expect(result.warnings).toHaveLength(0);
      expect(result.costPerKg).toBe("0.00");
    });

    it("returns a precise Decimal cost per kg", async () => {
      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 3,
        manualPrice: 0.3,
      });

      expect(result).toEqual({ valid: true, warnings: [], costPerKg: "0.10" });
    });

    it("rejects a vehicle ID that does not resolve", async () => {
      jest.mocked(transportRepository.findVehicleById).mockResolvedValue(null);

      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 100,
        manualPrice: 500,
        vehicleId: "missing-vehicle",
      });

      expect(result).toMatchObject({ valid: false, warnings: ["Transport vehicle not found"] });
    });

    it("rejects invalid vehicle capacity", async () => {
      jest.mocked(transportRepository.findVehicleById).mockResolvedValue({
        id: "vehicle-1",
        vehicleType: "Truck",
        vehicleNumber: "TRUCK-001",
        capacityKg: new Prisma.Decimal(0),
        refrigerated: false,
        insulated: false,
        minTemperature: null,
        maxTemperature: null,
        isActive: true,
        transporterId: "transporter-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 100,
        manualPrice: 500,
        vehicleId: "vehicle-1",
      });

      expect(result).toMatchObject({
        valid: false,
        warnings: ["Vehicle capacity must be greater than zero"],
      });
    });

    it("does not warn at the configured per-kg warning boundaries", async () => {
      const highBoundary = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 1,
        manualPrice: 100,
      });
      const lowBoundary = await transportEstimationService.validateManualCost({
        pickupAddress: "Pickup Address",
        deliveryAddress: "Delivery Address",
        quantityKg: 10,
        manualPrice: 1,
      });

      expect(highBoundary.warnings).toHaveLength(0);
      expect(lowBoundary.warnings).toHaveLength(0);
    });
  });
});

describe("Transport estimation request schemas", () => {
  it("accepts valid estimation and manual-cost requests", () => {
    const baseRequest = {
      pickupAddress: " Pickup ",
      deliveryAddress: " Delivery ",
      quantityKg: "25.5",
    };

    expect(transportEstimationSchema.parse(baseRequest)).toMatchObject({
      pickupAddress: "Pickup",
      quantityKg: 25.5,
    });
    expect(
      transportManualCostSchema.parse({ ...baseRequest, manualPrice: "100" }).manualPrice,
    ).toBe(100);
  });

  it("rejects empty addresses and non-positive amounts", () => {
    expect(
      transportEstimationSchema.safeParse({
        pickupAddress: " ",
        deliveryAddress: "Delivery",
        quantityKg: 1,
      }).success,
    ).toBe(false);
    expect(
      transportManualCostSchema.safeParse({
        pickupAddress: "Pickup",
        deliveryAddress: "Delivery",
        quantityKg: 1,
        manualPrice: -1,
      }).success,
    ).toBe(false);
  });
});
