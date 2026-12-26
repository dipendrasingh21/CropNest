import { PaymentStatus, PaymentType, Prisma } from "@prisma/client";
import type { AdminPaymentQuery, CreatePaymentRequest } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { notificationService } from "../notifications/notification.service";
import { paymentRepository } from "./payment.repository";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}
function mapPayment(payment: Awaited<ReturnType<typeof paymentRepository.findBuyerPayment>>) {
  if (!payment) return null;
  const {
    userId: _userId,
    providerOrderId: _providerOrderId,
    providerPaymentId: _providerPaymentId,
    metadata: _metadata,
    ...safe
  } = payment;
  return {
    ...safe,
    amount: payment.amount.toString(),
    refundedAmount: payment.refundedAmount?.toString() ?? "0",
  };
}

function mapAdminPayment(payment: Awaited<ReturnType<typeof paymentRepository.findAdminPayment>>) {
  if (!payment) return null;
  const {
    userId: _userId,
    providerOrderId: _providerOrderId,
    providerPaymentId: _providerPaymentId,
    metadata: _metadata,
    ...safe
  } = payment;
  const escrow = payment.order?.escrowAccount;
  return {
    ...safe,
    amount: payment.amount.toString(),
    refundedAmount: payment.refundedAmount?.toString() ?? "0",
    order: payment.order
      ? {
          ...payment.order,
          escrowAccount: escrow
            ? {
                ...escrow,
                totalAmount: escrow.totalAmount.toString(),
                heldAmount: escrow.heldAmount.toString(),
                releasedAmount: escrow.releasedAmount.toString(),
                refundedAmount: escrow.refundedAmount.toString(),
              }
            : null,
        }
      : null,
  };
}

export function assertPaymentTransition(current: string, next: PaymentStatus): void {
  const allowed: Record<string, PaymentStatus[]> = {
    PENDING: ["PROCESSING", "FAILED"],
    PROCESSING: ["SUCCESS", "FAILED"],
    SUCCESS: ["REFUNDED", "PARTIALLY_REFUNDED"],
  };
  if (!(allowed[current] ?? []).includes(next))
    throw new AppError("Invalid payment status transition", {
      code: "PAYMENT_STATUS_INVALID",
      statusCode: 409,
    });
}

export const paymentService = {
  async createPayment(userId: string, input: CreatePaymentRequest) {
    const created = await prisma.$transaction(async (tx) => {
      const order = await paymentRepository.findBuyerOrder(userId, input.orderId, tx);
      if (!order) throw notFound("Order");
      if (!["PENDING", "CONFIRMED"].includes(order.status))
        throw new AppError("Order is not payable", { code: "ORDER_NOT_PAYABLE", statusCode: 409 });
      if (await paymentRepository.findPaymentByOrderId(order.id, tx))
        throw new AppError("Payment already exists for this order", {
          code: "PAYMENT_ALREADY_EXISTS",
          statusCode: 409,
        });
      const type = (input.type ?? "MARKETPLACE_ORDER") as PaymentType;
      if (type !== "MARKETPLACE_ORDER")
        throw new AppError("Unsupported payment type for order settlement", {
          code: "PAYMENT_TYPE_INVALID",
          statusCode: 422,
        });
      const payment = await paymentRepository.createPayment(
        {
          paymentNumber: `PAY-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          order: { connect: { id: order.id } },
          user: { connect: { id: userId } },
          type,
          amount: order.totalAmount,
          currency: "INR",
          status: "PENDING",
        },
        tx,
      );

      // Notify buyer about payment creation
      await notificationService.createNotificationInTransaction(
        {
          userId,
          type: "PAYMENT",
          title: "Payment Initiated",
          message: `Payment ${payment.paymentNumber} of ₹${order.totalAmount.toString()} has been initiated.`,
          data: {
            paymentId: payment.id,
            paymentNumber: payment.paymentNumber,
            orderId: order.id,
            amount: order.totalAmount.toString(),
            status: "PENDING",
          },
        },
        tx,
      );

      return payment;
    });
    return mapPayment(created);
  },
  async listBuyerPayments(userId: string) {
    return (await paymentRepository.listBuyerPayments(userId)).map((payment) =>
      mapPayment(payment),
    );
  },
  async getBuyerPayment(userId: string, paymentId: string) {
    const payment = await paymentRepository.findBuyerPayment(userId, paymentId);
    if (!payment) throw notFound("Payment");
    return mapPayment(payment);
  },
  async listFarmerPayments(userId: string) {
    return (await paymentRepository.listFarmerPayments(userId)).map((payment) =>
      mapPayment(payment),
    );
  },
  async getFarmerPayment(userId: string, paymentId: string) {
    const payment = await paymentRepository.findFarmerPayment(userId, paymentId);
    if (!payment) throw notFound("Payment");
    return mapPayment(payment);
  },
  async listAdminPayments(query: AdminPaymentQuery) {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 20));
    const where: Prisma.PaymentWhereInput = {
      ...(query.status ? { status: query.status as PaymentStatus } : {}),
      ...(query.orderId ? { orderId: query.orderId } : {}),
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lte: query.to } : {}),
            },
          }
        : {}),
    };
    const [items, total] = await paymentRepository.listAdminPayments(where, page, pageSize);
    return { items: items.map((item) => mapAdminPayment(item)), page, pageSize, total };
  },

  async getAdminPayment(paymentId: string) {
    const payment = await paymentRepository.findAdminPayment(paymentId);
    if (!payment) throw notFound("Payment");
    return mapAdminPayment(payment);
  },

  async updateAdminPaymentStatus(paymentId: string, status: PaymentStatus) {
    const payment = await paymentRepository.findAdminPayment(paymentId);
    if (!payment) throw notFound("Payment");
    assertPaymentTransition(payment.status, status);
    const updated = await paymentRepository.updateAdminStatus(paymentId, status);
    const notificationMessages: Record<string, { title: string; message: string } | undefined> = {
      PROCESSING: {
        title: "Payment Processing",
        message: `Your payment ${payment.paymentNumber} is being processed.`,
      },
      SUCCESS: {
        title: "Payment Successful",
        message: `Your payment ${payment.paymentNumber} of ₹${payment.amount.toString()} was successful!`,
      },
      FAILED: {
        title: "Payment Failed",
        message: `Your payment ${payment.paymentNumber} has failed. Please try again.`,
      },
      REFUNDED: {
        title: "Payment Refunded",
        message: `Your payment ${payment.paymentNumber} of ₹${payment.amount.toString()} has been refunded.`,
      },
      PARTIALLY_REFUNDED: {
        title: "Payment Partially Refunded",
        message: `Your payment ${payment.paymentNumber} has been partially refunded.`,
      },
    };
    const notification = notificationMessages[status];
    if (notification) {
      await notificationService.createNotification({
        userId: payment.userId,
        type: "PAYMENT",
        title: notification.title,
        message: notification.message,
        data: {
          paymentId: payment.id,
          paymentNumber: payment.paymentNumber,
          orderId: payment.orderId,
          status,
        },
      });
    }
    if (status === "SUCCESS" && payment.order?.farmerId) {
      await notificationService.createNotification({
        userId: payment.order.farmerId,
        type: "PAYMENT",
        title: "Payment Received",
        message: `Payment of ₹${payment.amount.toString()} received for order ${payment.order.orderNumber}.`,
        data: {
          paymentId: payment.id,
          paymentNumber: payment.paymentNumber,
          orderId: payment.orderId,
          amount: payment.amount.toString(),
          status,
        },
      });
    }
    return mapAdminPayment(updated);
  },
};
