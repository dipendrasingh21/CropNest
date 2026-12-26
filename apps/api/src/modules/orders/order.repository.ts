import { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

const orderInclude = {
  offer: true,
  buyer: { select: { id: true, name: true, email: true, phone: true } },
  farmer: { select: { id: true, name: true, email: true, phone: true } },
  items: {
    include: {
      lot: {
        include: { crop: { select: { id: true, name: true } } },
      },
    },
  },
} satisfies Prisma.OrderInclude;

const adminOrderInclude = {
  offer: true,
  buyer: { select: { id: true, name: true, email: true, phone: true } },
  farmer: { select: { id: true, name: true, email: true, phone: true } },
  items: { include: { lot: { include: { crop: { select: { id: true, name: true } } } } } },
  payments: {
    select: {
      id: true,
      paymentNumber: true,
      amount: true,
      status: true,
      type: true,
      currency: true,
      createdAt: true,
      updatedAt: true,
    },
  },
  transports: {
    select: {
      id: true,
      status: true,
      quantityKg: true,
      price: true,
      createdAt: true,
      updatedAt: true,
      transporterId: true,
    },
  },
  disputes: {
    select: {
      id: true,
      status: true,
      reason: true,
      description: true,
      resolution: true,
      openedById: true,
      createdAt: true,
    },
  },
} satisfies Prisma.OrderInclude;

type Db = typeof prisma | Prisma.TransactionClient;

export const orderRepository = {
  async findAcceptedOfferForBuyer(buyerId: string, offerId: string, db: Db = prisma) {
    return db.lotOffer.findFirst({
      where: { id: offerId, buyerId, status: "ACCEPTED" },
      include: { listing: true, lot: true },
    });
  },

  async findOrderByOfferId(offerId: string, db: Db = prisma) {
    return db.order.findUnique({ where: { offerId }, include: orderInclude });
  },

  async createOrder(data: Prisma.OrderCreateInput, db: Db = prisma) {
    return db.order.create({ data, include: orderInclude });
  },

  async findBuyerOrder(buyerId: string, orderId: string) {
    return prisma.order.findFirst({ where: { id: orderId, buyerId }, include: orderInclude });
  },

  async findFarmerOrder(farmerId: string, orderId: string) {
    return prisma.order.findFirst({ where: { id: orderId, farmerId }, include: orderInclude });
  },

  async listBuyerOrders(buyerId: string, page: number, pageSize: number) {
    const where = { buyerId } satisfies Prisma.OrderWhereInput;
    return Promise.all([
      prisma.order.findMany({
        where,
        include: orderInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.order.count({ where }),
    ]);
  },

  async listFarmerOrders(farmerId: string, page: number, pageSize: number) {
    const where = { farmerId } satisfies Prisma.OrderWhereInput;
    return Promise.all([
      prisma.order.findMany({
        where,
        include: orderInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.order.count({ where }),
    ]);
  },

  async updateOrderStatus(orderId: string, status: OrderStatus) {
    return prisma.order.update({ where: { id: orderId }, data: { status }, include: orderInclude });
  },

  async listAdminOrders(where: Prisma.OrderWhereInput, page: number, pageSize: number) {
    return Promise.all([
      prisma.order.findMany({
        where,
        include: adminOrderInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.order.count({ where }),
    ]);
  },

  findAdminOrder(orderId: string) {
    return prisma.order.findUnique({ where: { id: orderId }, include: adminOrderInclude });
  },

  updateAdminOrderStatus(orderId: string, status: OrderStatus) {
    return prisma.order.update({
      where: { id: orderId },
      data: { status },
      include: adminOrderInclude,
    });
  },
};
