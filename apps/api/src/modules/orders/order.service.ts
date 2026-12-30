import { OrderStatus, Prisma } from "@prisma/client";
import type { AdminOrderQuery, CreateOrderFromOfferRequest } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { notificationService } from "../notifications/notification.service";
import { disputeService } from "../disputes/dispute.service";
import { DisputeStatus } from "@prisma/client";
import { orderRepository } from "./order.repository";
import { calculateOrderPlatformFee } from "../fees/fee.service";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function mapOrder(order: Awaited<ReturnType<typeof orderRepository.findBuyerOrder>>) {
  if (!order) return null;
  const item = order.items[0];
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    offerId: order.offerId,
    buyerId: undefined,
    farmerId: undefined,
    status: order.status,
    subtotal: order.subtotal.toString(),
    totalAmount: order.totalAmount.toString(),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    quantityKg: item?.quantityKg.toString() ?? "0",
    pricePerKg: item?.pricePerKg.toString() ?? "0",
    lotNumber: item?.lot.lotNumber ?? "",
    cropName: item?.lot.crop.name ?? "",
  };
}

type AdminOrder = NonNullable<Awaited<ReturnType<typeof orderRepository.findAdminOrder>>>;

function mapAdminOrder(order: AdminOrder) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    offerId: order.offerId,
    status: order.status,
    subtotal: order.subtotal.toString(),
    transportCost: order.transportCost.toString(),
    platformFee: order.platformFee.toString(),
    tax: order.tax.toString(),
    totalAmount: order.totalAmount.toString(),
    deliveryAddress: order.deliveryAddress,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    buyer: order.buyer,
    farmer: order.farmer,
    items: order.items.map((item) => ({
      id: item.id,
      lotId: item.lotId,
      lotNumber: item.lot.lotNumber,
      crop: item.lot.crop,
      quantityKg: item.quantityKg.toString(),
      pricePerKg: item.pricePerKg.toString(),
      totalAmount: item.totalAmount.toString(),
      createdAt: item.createdAt,
    })),
    payments: order.payments.map((payment) => ({
      id: payment.id,
      paymentNumber: payment.paymentNumber,
      amount: payment.amount.toString(),
      status: payment.status,
      type: payment.type,
      currency: payment.currency,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    })),
    transports: order.transports.map((transport) => ({
      id: transport.id,
      status: transport.status,
      quantityKg: transport.quantityKg.toString(),
      price: transport.price.toString(),
      transporterId: transport.transporterId,
      createdAt: transport.createdAt,
      updatedAt: transport.updatedAt,
    })),
    disputes: order.disputes,
  };
}

export function assertOrderTransition(current: string, next: OrderStatus): void {
  const allowed: Record<string, OrderStatus[]> = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["PROCESSING", "CANCELLED"],
    PROCESSING: ["COMPLETED", "CANCELLED"],
  };
  if (!(allowed[current] ?? []).includes(next)) {
    throw new AppError("Invalid order status transition", {
      code: "ORDER_STATUS_INVALID",
      statusCode: 409,
    });
  }
}

function pageValues(page = 1, pageSize = 20) {
  return { page: Math.max(1, page), pageSize: Math.min(100, Math.max(1, pageSize)) };
}

export const orderService = {
  async createFromCart(
    data: Prisma.OrderCreateInput,
    db: Prisma.TransactionClient = prisma,
    pricing: { buyerId: string; volumeKg: Prisma.Decimal },
  ) {
    const subtotal = new Prisma.Decimal(data.subtotal?.toString() ?? "0");
    const platformFee = await calculateOrderPlatformFee(
      pricing.buyerId,
      subtotal,
      pricing.volumeKg,
      db,
    );
    return orderRepository.createOrder(
      {
        ...data,
        platformFee,
        totalAmount: subtotal.add(platformFee).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP),
      },
      db,
    );
  },

  async createFromOffer(buyerId: string, input: CreateOrderFromOfferRequest) {
    const created = await prisma.$transaction(async (tx) => {
      const offer = await orderRepository.findAcceptedOfferForBuyer(buyerId, input.offerId, tx);
      if (!offer) throw notFound("Accepted offer");
      if (offer.listing.status !== "ACTIVE")
        throw new AppError("Listing is no longer active", {
          code: "LISTING_NOT_ACTIVE",
          statusCode: 409,
        });
      if (offer.quantityKg.gt(offer.listing.quantityKg))
        throw new AppError("Offer quantity is no longer available", {
          code: "ORDER_QUANTITY_UNAVAILABLE",
          statusCode: 409,
        });
      if (await orderRepository.findOrderByOfferId(offer.id, tx))
        throw new AppError("Order already exists for this offer", {
          code: "OFFER_ALREADY_ORDERED",
          statusCode: 409,
        });
      const total = offer.quantityKg
        .mul(offer.offeredPricePerKg)
        .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
      const platformFee = await calculateOrderPlatformFee(buyerId, total, offer.quantityKg, tx);
      const order = await orderRepository.createOrder(
        {
          orderNumber: `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          offer: { connect: { id: offer.id } },
          buyer: { connect: { id: buyerId } },
          farmer: { connect: { id: offer.listing.farmerId } },
          status: "PENDING",
          subtotal: total,
          platformFee,
          totalAmount: total.add(platformFee).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP),
          items: {
            create: {
              lot: { connect: { id: offer.lotId } },
              quantityKg: offer.quantityKg,
              pricePerKg: offer.offeredPricePerKg,
              totalAmount: total,
            },
          },
        },
        tx,
      );

      // Notify farmer about new order
      await notificationService.createNotificationInTransaction(
        {
          userId: offer.listing.farmerId,
          type: "ORDER",
          title: "New Order Received",
          message: `You have received a new order ${order.orderNumber} for ₹${total.toString()}.`,
          data: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            buyerId,
            totalAmount: total.toString(),
            quantityKg: offer.quantityKg.toString(),
            status: "PENDING",
          },
        },
        tx,
      );

      // Notify buyer about order creation
      await notificationService.createNotificationInTransaction(
        {
          userId: buyerId,
          type: "ORDER",
          title: "Order Created",
          message: `Your order ${order.orderNumber} has been created successfully.`,
          data: {
            orderId: order.id,
            orderNumber: order.orderNumber,
            farmerId: offer.listing.farmerId,
            totalAmount: total.toString(),
            quantityKg: offer.quantityKg.toString(),
            status: "PENDING",
          },
        },
        tx,
      );

      return order;
    });
    return mapOrder(created);
  },

  async listBuyerOrders(buyerId: string, page?: number, pageSize?: number) {
    const values = pageValues(page, pageSize);
    const [items, total] = await orderRepository.listBuyerOrders(
      buyerId,
      values.page,
      values.pageSize,
    );
    return { items: items.map((item) => mapOrder(item)), ...values, total };
  },

  async getBuyerOrder(buyerId: string, orderId: string) {
    const order = await orderRepository.findBuyerOrder(buyerId, orderId);
    if (!order) throw notFound("Order");
    return mapOrder(order);
  },

  async listFarmerOrders(farmerId: string, page?: number, pageSize?: number) {
    const values = pageValues(page, pageSize);
    const [items, total] = await orderRepository.listFarmerOrders(
      farmerId,
      values.page,
      values.pageSize,
    );
    return { items: items.map((item) => mapOrder(item)), ...values, total };
  },

  async getFarmerOrder(farmerId: string, orderId: string) {
    const order = await orderRepository.findFarmerOrder(farmerId, orderId);
    if (!order) throw notFound("Order");
    return mapOrder(order);
  },

  async changeFarmerOrderStatus(farmerId: string, orderId: string, status: OrderStatus) {
    const order = await orderRepository.findFarmerOrder(farmerId, orderId);
    if (!order) throw notFound("Order");
    assertOrderTransition(order.status, status);
    const updated = await orderRepository.updateOrderStatus(order.id, status);

    // Notify buyer about order status change
    const notificationMessages: Record<string, { title: string; message: string } | undefined> = {
      CONFIRMED: {
        title: "Order Confirmed",
        message: `Your order ${order.orderNumber} has been confirmed by the seller.`,
      },
      PROCESSING: {
        title: "Order Processing",
        message: `Your order ${order.orderNumber} is now being processed.`,
      },
      COMPLETED: {
        title: "Order Completed",
        message: `Your order ${order.orderNumber} has been completed!`,
      },
      CANCELLED: {
        title: "Order Cancelled",
        message: `Your order ${order.orderNumber} has been cancelled.`,
      },
    };

    const notification = notificationMessages[status];
    if (notification) {
      await notificationService.createNotification({
        userId: order.buyerId,
        type: "ORDER",
        title: notification.title,
        message: notification.message,
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          status,
        },
      });
    }

    return mapOrder(updated);
  },

  async listAdminOrders(query: AdminOrderQuery) {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
    const where: Prisma.OrderWhereInput = {
      ...(query.status ? { status: query.status as OrderStatus } : {}),
      ...(query.buyerId ? { buyerId: query.buyerId } : {}),
      ...(query.farmerId ? { farmerId: query.farmerId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {}),
            },
          }
        : {}),
    };
    const [items, total] = await orderRepository.listAdminOrders(where, page, pageSize);
    return { items: items.map(mapAdminOrder), page, pageSize, total };
  },

  async getAdminOrder(orderId: string) {
    const order = await orderRepository.findAdminOrder(orderId);
    if (!order) throw notFound("Order");
    return mapAdminOrder(order);
  },

  async resolveAdminOrderReport(
    orderId: string,
    decision: "ACCEPT" | "REJECT",
    notes: string,
    actor: { userId: string; role: string },
  ) {
    if (
      actor.role !== "ADMIN" &&
      actor.role !== "SUPER_ADMIN" &&
      actor.role !== "OPERATIONS_MANAGER"
    ) {
      throw new AppError("Administrator access required", { code: "FORBIDDEN", statusCode: 403 });
    }
    const order = await orderRepository.findAdminOrder(orderId);
    if (!order) throw notFound("Order");
    const pendingStatuses: DisputeStatus[] = [
      DisputeStatus.OPEN,
      DisputeStatus.UNDER_REVIEW,
      DisputeStatus.ESCALATED,
    ];
    const report = order.disputes.find((entry) => pendingStatuses.includes(entry.status));
    if (!report) {
      throw new AppError("No pending report exists for this order", {
        code: "REPORT_NOT_FOUND",
        statusCode: 404,
      });
    }
    if (decision === "ACCEPT" && ["COMPLETED", "REFUNDED"].includes(order.status)) {
      throw new AppError(
        "A completed or refunded order cannot be cancelled through report resolution",
        {
          code: "ORDER_NOT_CANCELLABLE",
          statusCode: 409,
        },
      );
    }
    if (decision === "ACCEPT" && order.payments.some((payment) => payment.status === "SUCCESS")) {
      throw new AppError("Refund successful payments before accepting this report", {
        code: "PAYMENT_REFUND_REQUIRED",
        statusCode: 409,
      });
    }
    const reportResult = await disputeService.updateDisputeStatus(actor.userId, report.id, {
      status: decision === "ACCEPT" ? DisputeStatus.RESOLVED : DisputeStatus.REJECTED,
      resolution: notes.trim(),
    });
    if (decision === "ACCEPT" && order.status !== "CANCELLED") {
      await orderRepository.updateAdminOrderStatus(orderId, "CANCELLED");
    }
    const updatedOrder = await orderRepository.findAdminOrder(orderId);
    if (!updatedOrder) throw notFound("Order");
    const recipients = new Set([order.buyerId, order.farmer?.id].filter(Boolean) as string[]);
    await Promise.all(
      [...recipients].map(async (userId) => {
        try {
          await notificationService.createNotification({
            userId,
            type: "ORDER",
            title: decision === "ACCEPT" ? "Order report accepted" : "Order report rejected",
            message:
              decision === "ACCEPT"
                ? `The report for order ${order.orderNumber} was accepted. The order has been cancelled.`
                : `The report for order ${order.orderNumber} was rejected. The order status is unchanged.`,
            data: { orderId, disputeId: report.id, decision, status: updatedOrder.status },
          });
        } catch (error) {
          console.error(`Failed to notify order party ${userId} about report resolution:`, error);
        }
      }),
    );
    return { order: mapAdminOrder(updatedOrder), report: reportResult };
  },

  async changeAdminOrderStatus(orderId: string, status: OrderStatus) {
    const order = await orderRepository.findAdminOrder(orderId);
    if (!order) throw notFound("Order");
    assertOrderTransition(order.status, status);
    return mapAdminOrder(await orderRepository.updateAdminOrderStatus(orderId, status));
  },
};
