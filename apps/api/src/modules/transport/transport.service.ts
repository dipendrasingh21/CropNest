import { Prisma, TransportStatus } from "@prisma/client";
import type { AdminTransportQuery, CreateTransportRequest } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { notificationService } from "../notifications/notification.service";
import { transportRepository } from "./transport.repository";
import { calculateOrderPlatformFee, getConfiguredFee } from "../fees/fee.service";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}
function mapTransport(item: Awaited<ReturnType<typeof transportRepository.findTransport>>) {
  if (!item) return null;
  const { transporter, vehicle, ...safe } = item;
  return {
    ...safe,
    transporter: transporter ? { id: transporter.id, companyName: transporter.companyName } : null,
    vehicle: vehicle
      ? { id: vehicle.id, vehicleNumber: vehicle.vehicleNumber, vehicleType: vehicle.vehicleType }
      : null,
    quantityKg: item.quantityKg.toString(),
    price: item.price.toString(),
    platformFee: item.platformFee.toString(),
    cancellationFee: item.cancellationFee.toString(),
  };
}
export function assertTransportTransition(current: string, next: TransportStatus): void {
  const allowed: Record<string, TransportStatus[]> = {
    PENDING: ["ASSIGNED", "CANCELLED"],
    ASSIGNED: ["ACCEPTED", "CANCELLED"],
    ACCEPTED: ["PICKUP_STARTED", "CANCELLED"],
    PICKUP_STARTED: ["PICKED_UP", "CANCELLED"],
    PICKED_UP: ["IN_TRANSIT"],
    IN_TRANSIT: ["DELIVERED"],
  };
  if (!(allowed[current] ?? []).includes(next))
    throw new AppError("Invalid transport status transition", {
      code: "TRANSPORT_STATUS_INVALID",
      statusCode: 409,
    });
}

export const transportService = {
  async createTransport(userId: string, input: CreateTransportRequest) {
    const created = await prisma.$transaction(async (tx) => {
      const order = await transportRepository.findBuyerOrder(userId, input.orderId, tx);
      if (!order) throw notFound("Order");
      if (order.status === "CANCELLED")
        throw new AppError("Order is cancelled", { code: "ORDER_NOT_ELIGIBLE", statusCode: 409 });
      const paid = order.payments.some(
        (payment) => payment.type === "MARKETPLACE_ORDER" && payment.status === "SUCCESS",
      );
      if (!paid)
        throw new AppError("Successful payment is required before transport", {
          code: "PAYMENT_REQUIRED",
          statusCode: 409,
        });
      const quantity = new Prisma.Decimal(input.quantityKg);
      const orderQuantity = order.items.reduce(
        (total, item) => total.plus(item.quantityKg),
        new Prisma.Decimal(0),
      );
      if (!quantity.gt(0) || quantity.gt(orderQuantity))
        throw new AppError("Transport quantity exceeds order quantity", {
          code: "TRANSPORT_QUANTITY_INVALID",
          statusCode: 422,
        });
      if (await transportRepository.findTransportByOrderId(order.id, tx))
        throw new AppError("Transport already exists for this order", {
          code: "TRANSPORT_ALREADY_EXISTS",
          statusCode: 409,
        });
      const transport = await transportRepository.createTransport(
        {
          order: { connect: { id: order.id } },
          pickupAddress: input.pickupAddress,
          deliveryAddress: input.deliveryAddress,
          quantityKg: quantity,
          price: input.price ?? 0,
          platformFee: await calculateOrderPlatformFee(
            userId,
            new Prisma.Decimal(input.price ?? 0),
            quantity,
            tx,
          ),
          status: "PENDING",
          cancellationFee: new Prisma.Decimal(0),
        },
        tx,
      );

      // Notify buyer about transport booking created
      await notificationService.createNotificationInTransaction(
        {
          userId,
          type: "TRANSPORT",
          title: "Transport Booking Created",
          message: `Transport booking created for ${quantity.toString()} kg.`,
          data: {
            transportId: transport.id,
            orderId: order.id,
            orderNumber: order.orderNumber,
            quantityKg: quantity.toString(),
            status: "PENDING",
          },
        },
        tx,
      );

      // Notify farmer about transport booking
      if (order.farmerId) {
        await notificationService.createNotificationInTransaction(
          {
            userId: order.farmerId,
            type: "TRANSPORT",
            title: "Transport Requested",
            message: `Transport requested for order ${order.orderNumber}.`,
            data: {
              transportId: transport.id,
              orderId: order.id,
              orderNumber: order.orderNumber,
              quantityKg: quantity.toString(),
              status: "PENDING",
            },
          },
          tx,
        );
      }

      return transport;
    });
    return mapTransport(created);
  },
  async listForUser(userId: string) {
    return (await transportRepository.listForUser(userId)).map((item) => mapTransport(item));
  },
  async getForUser(userId: string, id: string) {
    const item = await transportRepository.findTransportForUser(userId, id);
    if (!item) throw notFound("Transport booking");
    return mapTransport(item);
  },
  async assign(farmerId: string, id: string, transporterId: string, vehicleId?: string) {
    const transport = await transportRepository.findTransport(id);
    if (!transport || transport.order?.farmerId !== farmerId) throw notFound("Transport booking");
    if (transport.status !== "PENDING")
      throw new AppError("Transport is not assignable", {
        code: "TRANSPORT_NOT_ASSIGNABLE",
        statusCode: 409,
      });
    const transporter = await transportRepository.findTransporterById(transporterId);
    if (!transporter) throw notFound("Transporter");
    if (vehicleId && !transporter.vehicles.some((vehicle) => vehicle.id === vehicleId))
      throw notFound("Transport vehicle");
    const updated = await transportRepository.assignTransport(id, transporterId, vehicleId);

    // Notify transporter about assignment
    await notificationService.createNotification({
      userId: transporter.userId,
      type: "TRANSPORT",
      title: "Transport Assigned",
      message: `You have been assigned a transport booking for ${transport.quantityKg.toString()} kg.`,
      data: {
        transportId: transport.id,
        orderId: transport.orderId,
        quantityKg: transport.quantityKg.toString(),
        pickupAddress: transport.pickupAddress,
        deliveryAddress: transport.deliveryAddress,
        status: "ASSIGNED",
      },
    });

    // Notify buyer about transporter assignment
    if (transport.order?.buyerId) {
      await notificationService.createNotification({
        userId: transport.order.buyerId,
        type: "TRANSPORT",
        title: "Transporter Assigned",
        message: `A transporter has been assigned to your order.`,
        data: {
          transportId: transport.id,
          orderId: transport.orderId,
          transporterName: transporter.companyName,
          status: "ASSIGNED",
        },
      });
    }

    return mapTransport(updated);
  },
  async updateStatus(transporterUserId: string, id: string, status: TransportStatus) {
    const transporter = await transportRepository.findTransporter(transporterUserId);
    if (!transporter) throw notFound("Transporter");
    const transport = await transportRepository.findTransport(id);
    if (!transport || transport.transporter?.userId !== transporterUserId)
      throw notFound("Transport booking");
    assertTransportTransition(transport.status, status);
    if (status === "DELIVERED") {
      const [electronicPOD, hasProof] = await Promise.all([
        prisma.electronicPOD.findUnique({
          where: { orderId: transport.orderId ?? "__none__" },
          select: { status: true },
        }),
        Promise.resolve(
          Boolean(
            transport.proofOfDeliveryTimestamp &&
            transport.proofOfDeliveryLatitude &&
            transport.proofOfDeliveryLongitude,
          ),
        ),
      ]);
      if (!hasProof && electronicPOD?.status !== "CONFIRMED") {
        throw new AppError("Delivery proof or confirmed ePOD is required", {
          code: "DELIVERY_PROOF_REQUIRED",
          statusCode: 409,
        });
      }
    }
    const cancellationFee =
      status === "CANCELLED"
        ? await getConfiguredFee("CANCELLATION", transport.price)
        : transport.cancellationFee;
    const updated = await transportRepository.updateStatus(
      id,
      status,
      status === "CANCELLED" ? { cancellationFee } : {},
    );

    // Notify buyer and farmer about transport status updates
    const notificationMessages: Record<string, { title: string; message: string } | undefined> = {
      ACCEPTED: {
        title: "Transport Accepted",
        message: "The transporter has accepted your transport booking.",
      },
      PICKUP_STARTED: {
        title: "Pickup Started",
        message: "The transporter is on the way to pickup location.",
      },
      PICKED_UP: {
        title: "Goods Picked Up",
        message: "Your goods have been picked up by the transporter.",
      },
      IN_TRANSIT: {
        title: "In Transit",
        message: "Your goods are now in transit.",
      },
      DELIVERED: {
        title: "Delivered",
        message: "Your goods have been delivered successfully!",
      },
      CANCELLED: {
        title: "Transport Cancelled",
        message: "Transport booking has been cancelled.",
      },
    };

    const notification = notificationMessages[status];
    if (notification) {
      // Notify buyer
      if (transport.order?.buyerId) {
        await notificationService.createNotification({
          userId: transport.order.buyerId,
          type: "TRANSPORT",
          title: notification.title,
          message: notification.message,
          data: {
            transportId: transport.id,
            orderId: transport.orderId,
            status,
          },
        });
      }

      // Notify farmer for key statuses
      if (transport.order?.farmerId && ["PICKED_UP", "IN_TRANSIT", "DELIVERED"].includes(status)) {
        await notificationService.createNotification({
          userId: transport.order.farmerId,
          type: "TRANSPORT",
          title: notification.title,
          message: notification.message,
          data: {
            transportId: transport.id,
            orderId: transport.orderId,
            status,
          },
        });
      }
    }

    return mapTransport(updated);
  },

  async listAdminTransports(query: AdminTransportQuery) {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
    const where: Prisma.TransportBookingWhereInput = {
      ...(query.status ? { status: query.status as TransportStatus } : {}),
      ...(query.orderId ? { orderId: query.orderId } : {}),
      ...(query.transporterId ? { transporterId: query.transporterId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {}),
            },
          }
        : {}),
    };
    const [items, total] = await transportRepository.listAdminTransports(where, page, pageSize);
    return { items: items.map((item) => mapTransport(item)), page, pageSize, total };
  },

  async getAdminTransport(id: string) {
    const transport = await transportRepository.findAdminTransport(id);
    if (!transport) throw notFound("Transport booking");
    return mapTransport(transport);
  },

  async updateAdminTransportStatus(id: string, status: TransportStatus) {
    const transport = await transportRepository.findAdminTransport(id);
    if (!transport) throw notFound("Transport booking");
    assertTransportTransition(transport.status, status);
    if (status !== "CANCELLED" && !transport.transporterId) {
      throw new AppError("Transporter assignment is required", {
        code: "TRANSPORT_ASSIGNMENT_REQUIRED",
        statusCode: 409,
      });
    }
    if (status === "DELIVERED") {
      const hasSuccessfulPayment = transport.order?.id
        ? await prisma.payment.count({
            where: { orderId: transport.order.id, type: "MARKETPLACE_ORDER", status: "SUCCESS" },
          })
        : 0;
      if (!hasSuccessfulPayment) {
        throw new AppError("Successful payment is required before delivery", {
          code: "PAYMENT_REQUIRED",
          statusCode: 409,
        });
      }
    }
    const cancellationFee =
      status === "CANCELLED"
        ? await getConfiguredFee("CANCELLATION", transport.price)
        : transport.cancellationFee;
    return mapTransport(
      await transportRepository.updateAdminStatus(
        id,
        status,
        status === "CANCELLED" ? { cancellationFee } : {},
      ),
    );
  },
};
