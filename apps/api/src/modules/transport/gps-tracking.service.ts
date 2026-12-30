import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { notificationService } from "../notifications/notification.service";
import { TransportStatus } from "@prisma/client";

/**
 * GPS Tracking Service
 * Handles real-time location tracking for transport
 */

export interface LocationUpdate {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  timestamp: Date;
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: Date;
}

export interface ProofOfDelivery {
  images: string[];
  notes: string;
  recipientName: string;
  recipientPhone: string;
  timestamp: Date;
  location: LocationUpdate;
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function assertTransportParticipant(
  transport: {
    transporter?: { userId: string } | null;
    order?: { buyerId: string; farmerId: string | null } | null;
  } | null,
  userId: string,
): asserts transport {
  if (!transport) {
    throw new AppError("Transport not found", { code: "TRANSPORT_NOT_FOUND", statusCode: 404 });
  }
  if (
    transport.transporter?.userId !== userId &&
    transport.order?.buyerId !== userId &&
    transport.order?.farmerId !== userId
  ) {
    throw new AppError("You are not authorized to access this transport", {
      code: "FORBIDDEN",
      statusCode: 403,
    });
  }
}

/**
 * Update transport location
 */
export async function updateTransportLocation(
  userId: string,
  transportId: string,
  location: LocationUpdate,
): Promise<void> {
  const transport = await prisma.transportBooking.findUnique({
    where: { id: transportId },
    include: { route: true, transporter: { select: { userId: true } } },
  });

  if (!transport) {
    throw new AppError("Transport not found", { code: "TRANSPORT_NOT_FOUND", statusCode: 404 });
  }
  if (transport.transporter?.userId !== userId) {
    throw new AppError("You are not assigned to this transport", {
      code: "FORBIDDEN",
      statusCode: 403,
    });
  }

  if (transport.status !== "IN_TRANSIT" && transport.status !== "PICKUP_STARTED") {
    throw new AppError("Location updates only allowed during transit", {
      code: "INVALID_TRANSPORT_STATUS",
      statusCode: 400,
    });
  }

  // Update transport with new location
  await prisma.transportBooking.update({
    where: { id: transportId },
    data: {
      currentLatitude: location.latitude,
      currentLongitude: location.longitude,
      lastLocationUpdateAt: new Date(),
    },
  });

  // Add route point
  if (transport.routeId) {
    await prisma.transportRoutePoint.create({
      data: {
        routeId: transport.routeId,
        latitude: location.latitude,
        longitude: location.longitude,
        timestamp: location.timestamp,
        accuracy: location.accuracy,
        speed: location.speed,
        heading: location.heading,
      },
    });
  }
}

/**
 * Get transport tracking history
 */
export async function getTransportTracking(
  userId: string,
  transportId: string,
): Promise<{
  transport: {
    id: string;
    status: string;
    currentLatitude: number | null;
    currentLongitude: number | null;
    pickupLatitude: number | null;
    pickupLongitude: number | null;
    deliveryLatitude: number | null;
    deliveryLongitude: number | null;
    lastLocationUpdateAt: Date | null;
  };
  route: RoutePoint[];
}> {
  const transport = await prisma.transportBooking.findUnique({
    where: { id: transportId },
    include: {
      transporter: { select: { userId: true } },
      order: { select: { buyerId: true, farmerId: true } },
      route: {
        include: {
          points: {
            orderBy: { timestamp: "asc" },
          },
        },
      },
    },
  });

  if (!transport) {
    throw new AppError("Transport not found", { code: "TRANSPORT_NOT_FOUND", statusCode: 404 });
  }
  assertTransportParticipant(transport, userId);

  return {
    transport: {
      id: transport.id,
      status: transport.status,
      currentLatitude: transport.currentLatitude ? Number(transport.currentLatitude) : null,
      currentLongitude: transport.currentLongitude ? Number(transport.currentLongitude) : null,
      pickupLatitude: transport.pickupLatitude ? Number(transport.pickupLatitude) : null,
      pickupLongitude: transport.pickupLongitude ? Number(transport.pickupLongitude) : null,
      deliveryLatitude: transport.deliveryLatitude ? Number(transport.deliveryLatitude) : null,
      deliveryLongitude: transport.deliveryLongitude ? Number(transport.deliveryLongitude) : null,
      lastLocationUpdateAt: transport.lastLocationUpdateAt,
    },
    route:
      transport.route?.points.map((point) => ({
        latitude: Number(point.latitude),
        longitude: Number(point.longitude),
        timestamp: point.timestamp,
      })) || [],
  };
}

/**
 * Get current transport location
 */
export async function getCurrentLocation(
  userId: string,
  transportId: string,
): Promise<{
  latitude: number | null;
  longitude: number | null;
  lastUpdateAt: Date | null;
  status: string;
}> {
  const transport = await prisma.transportBooking.findUnique({
    where: { id: transportId },
    select: {
      transporter: { select: { userId: true } },
      order: { select: { buyerId: true, farmerId: true } },
      currentLatitude: true,
      currentLongitude: true,
      lastLocationUpdateAt: true,
      status: true,
    },
  });

  if (!transport) {
    throw new AppError("Transport not found", { code: "TRANSPORT_NOT_FOUND", statusCode: 404 });
  }
  assertTransportParticipant(transport, userId);

  return {
    latitude: transport.currentLatitude ? Number(transport.currentLatitude) : null,
    longitude: transport.currentLongitude ? Number(transport.currentLongitude) : null,
    lastUpdateAt: transport.lastLocationUpdateAt,
    status: transport.status,
  };
}

/**
 * Calculate ETA based on current location and destination
 */
export async function calculateETA(
  userId: string,
  transportId: string,
): Promise<{
  eta: Date | null;
  distanceRemaining: number | null;
  estimatedDuration: number | null;
}> {
  const transport = await prisma.transportBooking.findUnique({
    where: { id: transportId },
    include: {
      transporter: { select: { userId: true } },
      order: { select: { buyerId: true, farmerId: true } },
    },
  });

  if (!transport) {
    throw new AppError("Transport not found", { code: "TRANSPORT_NOT_FOUND", statusCode: 404 });
  }
  assertTransportParticipant(transport, userId);

  if (
    !transport.currentLatitude ||
    !transport.currentLongitude ||
    !transport.deliveryLatitude ||
    !transport.deliveryLongitude
  ) {
    return {
      eta: null,
      distanceRemaining: null,
      estimatedDuration: null,
    };
  }

  // Calculate remaining distance
  const distanceRemaining = calculateDistance(
    Number(transport.currentLatitude),
    Number(transport.currentLongitude),
    Number(transport.deliveryLatitude),
    Number(transport.deliveryLongitude),
  );

  // Estimate based on average speed of 40 km/h
  const averageSpeed = 40; // km/h
  const estimatedDuration = (distanceRemaining / averageSpeed) * 60; // in minutes
  const eta = new Date(Date.now() + estimatedDuration * 60 * 1000);

  return {
    eta,
    distanceRemaining,
    estimatedDuration,
  };
}

/**
 * Submit proof of delivery
 */
export async function submitProofOfDelivery(
  userId: string,
  transportId: string,
  pod: ProofOfDelivery,
): Promise<void> {
  const transport = await prisma.transportBooking.findUnique({
    where: { id: transportId },
    include: { transporter: { select: { userId: true } } },
  });

  if (!transport) {
    throw new AppError("Transport not found", { code: "TRANSPORT_NOT_FOUND", statusCode: 404 });
  }
  if (transport.transporter?.userId !== userId) {
    throw new AppError("You are not assigned to this transport", {
      code: "FORBIDDEN",
      statusCode: 403,
    });
  }

  if (transport.status !== "IN_TRANSIT" && transport.status !== "PICKED_UP") {
    throw new AppError("Proof of delivery can only be submitted during transit", {
      code: "INVALID_TRANSPORT_STATUS",
      statusCode: 400,
    });
  }

  // Update transport with POD
  await prisma.transportBooking.update({
    where: { id: transportId },
    data: {
      status: TransportStatus.DELIVERED,
      proofOfDeliveryImages: pod.images,
      proofOfDeliveryNotes: pod.notes,
      proofOfDeliveryRecipientName: pod.recipientName,
      proofOfDeliveryRecipientPhone: pod.recipientPhone,
      proofOfDeliveryTimestamp: pod.timestamp,
      proofOfDeliveryLatitude: pod.location.latitude,
      proofOfDeliveryLongitude: pod.location.longitude,
      deliveredAt: new Date(),
    },
  });

  // Notify buyer (if order exists)
  if (transport.orderId) {
    const order = await prisma.order.findUnique({
      where: { id: transport.orderId },
    });
    if (order) {
      await notificationService.createNotification({
        userId: order.buyerId,
        type: "TRANSPORT",
        title: "Proof of Delivery Submitted",
        message: `Proof of delivery has been submitted for your transport.`,
        data: {
          transportId: transport.id,
          recipientName: pod.recipientName,
        },
      });
    }
  }
}

/**
 * Get transport route for display
 */
export async function getTransportRoute(
  userId: string,
  transportId: string,
): Promise<{
  pickup: { latitude: number; longitude: number } | null;
  delivery: { latitude: number; longitude: number } | null;
  current: { latitude: number; longitude: number } | null;
  route: RoutePoint[];
}> {
  const transport = await prisma.transportBooking.findUnique({
    where: { id: transportId },
    include: {
      transporter: { select: { userId: true } },
      order: { select: { buyerId: true, farmerId: true } },
      route: {
        include: {
          points: {
            orderBy: { timestamp: "asc" },
          },
        },
      },
    },
  });

  if (!transport) {
    throw new AppError("Transport not found", { code: "TRANSPORT_NOT_FOUND", statusCode: 404 });
  }
  assertTransportParticipant(transport, userId);

  return {
    pickup:
      transport.pickupLatitude && transport.pickupLongitude
        ? {
            latitude: Number(transport.pickupLatitude),
            longitude: Number(transport.pickupLongitude),
          }
        : null,
    delivery:
      transport.deliveryLatitude && transport.deliveryLongitude
        ? {
            latitude: Number(transport.deliveryLatitude),
            longitude: Number(transport.deliveryLongitude),
          }
        : null,
    current:
      transport.currentLatitude && transport.currentLongitude
        ? {
            latitude: Number(transport.currentLatitude),
            longitude: Number(transport.currentLongitude),
          }
        : null,
    route:
      transport.route?.points.map((point) => ({
        latitude: Number(point.latitude),
        longitude: Number(point.longitude),
        timestamp: point.timestamp,
      })) || [],
  };
}

export const gpsTrackingService = {
  updateTransportLocation,
  getTransportTracking,
  getCurrentLocation,
  calculateETA,
  submitProofOfDelivery,
  getTransportRoute,
};
