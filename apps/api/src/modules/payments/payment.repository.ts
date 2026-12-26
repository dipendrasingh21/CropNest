import { PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

const paymentInclude = {
  order: {
    select: {
      id: true,
      orderNumber: true,
      buyerId: true,
      farmerId: true,
      totalAmount: true,
      status: true,
    },
  },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.PaymentInclude;

type Db = typeof prisma | Prisma.TransactionClient;

export const paymentRepository = {
  findBuyerOrder(userId: string, orderId: string, db: Db = prisma) {
    return db.order.findFirst({
      where: { id: orderId, buyerId: userId },
      include: { items: true },
    });
  },
  findFarmerOrder(userId: string, orderId: string, db: Db = prisma) {
    return db.order.findFirst({
      where: { id: orderId, farmerId: userId },
      include: { items: true },
    });
  },
  findPaymentByOrderId(orderId: string, db: Db = prisma) {
    return db.payment.findUnique({ where: { orderId }, include: paymentInclude });
  },
  findPaymentById(paymentId: string, db: Db = prisma) {
    return db.payment.findUnique({ where: { id: paymentId }, include: paymentInclude });
  },
  createPayment(data: Prisma.PaymentCreateInput, db: Db = prisma) {
    return db.payment.create({ data, include: paymentInclude });
  },
  findBuyerPayment(userId: string, paymentId: string) {
    return prisma.payment.findFirst({ where: { id: paymentId, userId }, include: paymentInclude });
  },
  findFarmerPayment(userId: string, paymentId: string) {
    return prisma.payment.findFirst({
      where: { id: paymentId, order: { farmerId: userId } },
      include: paymentInclude,
    });
  },
  listBuyerPayments(userId: string) {
    return prisma.payment.findMany({
      where: { userId },
      include: paymentInclude,
      orderBy: { createdAt: "desc" },
    });
  },
  listFarmerPayments(userId: string) {
    return prisma.payment.findMany({
      where: { order: { farmerId: userId } },
      include: paymentInclude,
      orderBy: { createdAt: "desc" },
    });
  },
  updateStatus(paymentId: string, status: PaymentStatus) {
    return prisma.payment.update({
      where: { id: paymentId },
      data: { status },
      include: paymentInclude,
    });
  },

  listAdminPayments(where: Prisma.PaymentWhereInput, page: number, pageSize: number) {
    return Promise.all([
      prisma.payment.findMany({
        where,
        include: paymentInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.payment.count({ where }),
    ]);
  },

  findAdminPayment(paymentId: string) {
    return prisma.payment.findUnique({ where: { id: paymentId }, include: paymentInclude });
  },

  updateAdminStatus(paymentId: string, status: PaymentStatus) {
    return prisma.payment.update({
      where: { id: paymentId },
      data: { status },
      include: paymentInclude,
    });
  },
};
