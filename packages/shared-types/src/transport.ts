export type TransportStatus =
  | "PENDING"
  | "ASSIGNED"
  | "ACCEPTED"
  | "PICKUP_STARTED"
  | "PICKED_UP"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "CANCELLED";

export interface TransportSummaryDto {
  id: string;
  orderId: string | null;
  transporterId?: string | null;
  vehicleId: string | null;
  quantityKg: string;
  status: TransportStatus;
  pickupAddress: string;
  deliveryAddress: string;
  price: string;
  pickupAt: Date | null;
  deliveredAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTransportRequest {
  orderId: string;
  pickupAddress: string;
  deliveryAddress: string;
  quantityKg: number;
  price?: number;
}

export interface AssignTransportRequest {
  transporterId: string;
  vehicleId?: string;
}

export interface TransportEstimationRequest {
  pickupAddress: string;
  deliveryAddress: string;
  quantityKg: number;
  vehicleId?: string;
  vehicleType?: string;
  transporterId?: string;
}

export interface TransportEstimationResult {
  canEstimateCost: boolean;
  reason: string;
  availableData: {
    pickupAddress: string;
    deliveryAddress: string;
    quantityKg: string;
    vehicleType?: string;
    vehicleCapacityKg?: string;
    transporterName?: string;
    hasVehicleCoordinates: boolean;
    hasLocationCoordinates: boolean;
  };
  missingData: {
    distanceKm?: string;
    perKmRate?: string;
    perKgRate?: string;
    minimumCharge?: string;
    rateCard?: string;
    pickupLocationId?: string;
    deliveryLocationId?: string;
  };
  recommendation: string;
  estimate?: {
    distanceKm: string;
    baseFare: string;
    ratePerKm: string;
    perKgRate: string;
    minCharge: string;
    refrigeratedSurcharge: string;
    totalCost: string;
    currency: "INR";
  };
}

export interface TransportCostValidationRequest {
  pickupAddress: string;
  deliveryAddress: string;
  quantityKg: number;
  manualPrice: number;
  vehicleId?: string;
  transporterId?: string;
}

export interface TransportCostValidationResult {
  valid: boolean;
  warnings: string[];
  costPerKg: string | null;
}
