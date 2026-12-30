import { Prisma } from "@prisma/client";
import type {
  TransportCostValidationRequest,
  TransportCostValidationResult,
  TransportEstimationRequest,
  TransportEstimationResult,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { geoapifyService } from "./geoapify.service";
import { rateCardService } from "./rate-card.service";
import { transportRepository } from "./transport.repository";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function badRequest(message: string, code = "INVALID_REQUEST"): AppError {
  return new AppError(message, { code, statusCode: 422 });
}

function toDecimal(value: number): Prisma.Decimal {
  return new Prisma.Decimal(value.toString());
}

function validateEstimateInput(input: TransportEstimationRequest): void {
  if (typeof input.pickupAddress !== "string" || input.pickupAddress.trim().length === 0) {
    throw badRequest("Pickup address is required", "MISSING_PICKUP_ADDRESS");
  }
  if (typeof input.deliveryAddress !== "string" || input.deliveryAddress.trim().length === 0) {
    throw badRequest("Delivery address is required", "MISSING_DELIVERY_ADDRESS");
  }
  if (!Number.isFinite(input.quantityKg) || input.quantityKg <= 0) {
    throw badRequest("Quantity must be a positive number", "INVALID_QUANTITY");
  }
}

function validateManualInput(input: TransportCostValidationRequest): string[] {
  const warnings: string[] = [];
  if (typeof input.pickupAddress !== "string" || input.pickupAddress.trim().length === 0) {
    warnings.push("Pickup address is required");
  }
  if (typeof input.deliveryAddress !== "string" || input.deliveryAddress.trim().length === 0) {
    warnings.push("Delivery address is required");
  }
  if (!Number.isFinite(input.quantityKg) || input.quantityKg <= 0) {
    warnings.push("Quantity must be a positive number");
  }
  if (!Number.isFinite(input.manualPrice) || input.manualPrice < 0) {
    warnings.push("Manual price must be a non-negative number");
  }
  return warnings;
}

export const transportEstimationService = {
  async estimateCost(input: TransportEstimationRequest): Promise<TransportEstimationResult> {
    validateEstimateInput(input);
    const quantityDecimal = toDecimal(input.quantityKg);
    let vehicleType: string | undefined;
    let vehicleCapacityKg: Prisma.Decimal | undefined;
    let vehicleTransporterId: string | undefined;
    let refrigerated = false;

    if (input.vehicleId) {
      const vehicle = await transportRepository.findVehicleById(input.vehicleId);
      if (!vehicle) throw notFound("Transport vehicle");
      vehicleType = vehicle.vehicleType;
      vehicleCapacityKg = vehicle.capacityKg;
      vehicleTransporterId = vehicle.transporterId;
      refrigerated = vehicle.refrigerated;

      if (!vehicle.capacityKg.isFinite() || !vehicle.capacityKg.gt(0)) {
        throw badRequest("Vehicle capacity must be greater than zero", "INVALID_VEHICLE_CAPACITY");
      }
      if (quantityDecimal.gt(vehicle.capacityKg)) {
        throw badRequest(
          `Quantity (${quantityDecimal.toString()} kg) exceeds vehicle capacity (${vehicle.capacityKg.toString()} kg)`,
          "QUANTITY_EXCEEDS_CAPACITY",
        );
      }
    }

    if (input.vehicleType && vehicleType && input.vehicleType !== vehicleType) {
      throw badRequest("Vehicle type does not match the selected vehicle", "VEHICLE_TYPE_MISMATCH");
    }
    vehicleType = vehicleType ?? input.vehicleType?.trim();

    let transporterName: string | undefined;
    if (input.transporterId) {
      const transporter = await transportRepository.findTransporterById(input.transporterId);
      if (!transporter) throw notFound("Transporter");
      transporterName = transporter.companyName || undefined;
    }

    if (input.vehicleId && input.transporterId && vehicleTransporterId !== input.transporterId) {
      throw badRequest(
        "Vehicle does not belong to the selected transporter",
        "VEHICLE_TRANSPORTER_MISMATCH",
      );
    }

    let distance: Prisma.Decimal | undefined;
    let distanceError: string | undefined;
    try {
      const [origin, destination] = await Promise.all([
        geoapifyService.getCoordinates(input.pickupAddress),
        geoapifyService.getCoordinates(input.deliveryAddress),
      ]);
      const distanceKm = await geoapifyService.getDistance(origin, destination);
      distance = toDecimal(distanceKm);
      if (!distance.isFinite() || distance.isNegative()) {
        throw new Error("Invalid distance returned");
      }
    } catch (error) {
      distanceError = error instanceof Error ? error.message : "Distance could not be calculated";
    }

    const rateCard = vehicleType
      ? await rateCardService.findBestRate(input.transporterId ?? vehicleTransporterId, vehicleType)
      : null;
    const missingData: TransportEstimationResult["missingData"] = {};
    if (!distance) missingData.distanceKm = "UNAVAILABLE";
    if (!rateCard) {
      missingData.perKmRate = "NOT_CONFIGURED";
      missingData.perKgRate = "NOT_CONFIGURED";
      missingData.minimumCharge = "NOT_CONFIGURED";
      missingData.rateCard = "NOT_FOUND";
    }
    missingData.pickupLocationId = "NOT_STORED";
    missingData.deliveryLocationId = "NOT_STORED";

    const roundedDistance = distance?.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
    const availableData = {
      pickupAddress: input.pickupAddress,
      deliveryAddress: input.deliveryAddress,
      quantityKg: quantityDecimal.toString(),
      vehicleType,
      vehicleCapacityKg: vehicleCapacityKg?.toString(),
      transporterName,
      hasVehicleCoordinates: false,
      hasLocationCoordinates: Boolean(distance),
      distanceKm: roundedDistance?.toFixed(2),
    };

    if (!distance || !rateCard) {
      const reason =
        distanceError ??
        (!vehicleType
          ? "Select a vehicle or provide a vehicle type to find a transport rate card."
          : "No active transport rate card is available for the selected vehicle type.");
      return {
        canEstimateCost: false,
        reason,
        availableData,
        missingData,
        recommendation: "Configure an active rate card and ensure both addresses can be routed.",
      };
    }

    const surcharge = refrigerated
      ? (rateCard.refrigeratedSurcharge ?? new Prisma.Decimal(0))
      : new Prisma.Decimal(0);
    const calculatedCost = rateCard.baseFare
      .add(surcharge)
      .add(distance.mul(rateCard.ratePerKm))
      .add(quantityDecimal.mul(rateCard.perKgRate));
    const totalCost = (
      calculatedCost.lt(rateCard.minCharge) ? rateCard.minCharge : calculatedCost
    ).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

    return {
      canEstimateCost: true,
      reason: "Transport cost estimate calculated from road distance and the active rate card.",
      availableData,
      missingData: {},
      recommendation: "This estimate is based on the currently effective transport rate card.",
      estimate: {
        distanceKm: roundedDistance!.toFixed(2),
        baseFare: rateCard.baseFare.toFixed(2),
        ratePerKm: rateCard.ratePerKm.toFixed(2),
        perKgRate: rateCard.perKgRate.toFixed(2),
        minCharge: rateCard.minCharge.toFixed(2),
        refrigeratedSurcharge: surcharge.toFixed(2),
        totalCost: totalCost.toFixed(2),
        currency: "INR",
      },
    };
  },

  async validateManualCost(
    input: TransportCostValidationRequest,
  ): Promise<TransportCostValidationResult> {
    const warnings = validateManualInput(input);
    if (warnings.length > 0) return { valid: false, warnings, costPerKg: null };

    const quantityDecimal = toDecimal(input.quantityKg);
    const priceDecimal = toDecimal(input.manualPrice);
    const costPerKg = priceDecimal.div(quantityDecimal);

    if (costPerKg.gt(100)) {
      warnings.push(`High cost per kg: ₹${costPerKg.toFixed(2)}/kg. Verify this is correct.`);
    }
    if (costPerKg.lt(0.1) && !priceDecimal.isZero()) {
      warnings.push(`Low cost per kg: ₹${costPerKg.toFixed(2)}/kg. Verify this is correct.`);
    }

    if (input.vehicleId) {
      const vehicle = await transportRepository.findVehicleById(input.vehicleId);
      if (!vehicle) {
        return {
          valid: false,
          warnings: ["Transport vehicle not found"],
          costPerKg: costPerKg.toFixed(2),
        };
      }
      if (!vehicle.capacityKg.isFinite() || !vehicle.capacityKg.gt(0)) {
        return {
          valid: false,
          warnings: ["Vehicle capacity must be greater than zero"],
          costPerKg: costPerKg.toFixed(2),
        };
      }
      if (quantityDecimal.gt(vehicle.capacityKg)) {
        return {
          valid: false,
          warnings: [
            `Quantity (${quantityDecimal.toString()} kg) exceeds vehicle capacity (${vehicle.capacityKg.toString()} kg)`,
          ],
          costPerKg: costPerKg.toFixed(2),
        };
      }
      if (input.transporterId && vehicle.transporterId !== input.transporterId) {
        return {
          valid: false,
          warnings: ["Vehicle does not belong to the selected transporter"],
          costPerKg: costPerKg.toFixed(2),
        };
      }
    }

    if (input.transporterId) {
      const transporter = await transportRepository.findTransporterById(input.transporterId);
      if (!transporter) {
        return {
          valid: false,
          warnings: ["Transporter not found"],
          costPerKg: costPerKg.toFixed(2),
        };
      }
    }

    return { valid: true, warnings, costPerKg: costPerKg.toFixed(2) };
  },
};
