import { DisputeStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

const disputeInclude = {
  openedBy: {
    select: {
      id: true,
      name: true,
      role: true,
    },
  },
  order: {
    select: {
      id: true,
      orderNumber: true,
      buyerId: true,
      farmerId: true,
      status: true,
      totalAmount: true,
      subtotal: true,
    },
  },
} as const;

export const disputeRepository = {
  async findOrderForDispute(
    orderId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.order.findUnique({
      where: { id: orderId },
      include: {
        buyer: { select: { id: true, name: true } },
        farmer: { select: { id: true, name: true } },
      },
    });
  },

  async findActiveDisputeByOrderId(
    orderId: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.dispute.findFirst({
      where: {
        orderId,
        status: {
          in: [DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW, DisputeStatus.ESCALATED],
        },
      },
      include: disputeInclude,
    });
  },

  async createDispute(
    data: Prisma.DisputeCreateInput,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.dispute.create({
      data,
      include: disputeInclude,
    });
  },

  async findDisputeById(id: string, tx: Prisma.TransactionClient | typeof prisma = prisma) {
    return tx.dispute.findUnique({
      where: { id },
      include: disputeInclude,
    });
  },

  async listUserDisputes(
    userId: string,
    options: {
      page: number;
      pageSize: number;
      status?: DisputeStatus;
      orderId?: string;
    },
  ) {
    const where: Prisma.DisputeWhereInput = {
      OR: [
        { openedById: userId },
        {
          order: {
            OR: [{ buyerId: userId }, { farmerId: userId }],
          },
        },
      ],
      ...(options.status ? { status: options.status } : {}),
      ...(options.orderId ? { orderId: options.orderId } : {}),
    };

    const skip = (options.page - 1) * options.pageSize;
    const take = options.pageSize;

    return prisma.$transaction([
      prisma.dispute.findMany({
        where,
        include: disputeInclude,
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.dispute.count({ where }),
    ]);
  },

  async listAllDisputes(options: {
    page: number;
    pageSize: number;
    status?: DisputeStatus;
    orderId?: string;
  }) {
    const where: Prisma.DisputeWhereInput = {
      ...(options.status ? { status: options.status } : {}),
      ...(options.orderId ? { orderId: options.orderId } : {}),
    };

    const skip = (options.page - 1) * options.pageSize;
    const take = options.pageSize;

    return prisma.$transaction([
      prisma.dispute.findMany({
        where,
        include: disputeInclude,
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.dispute.count({ where }),
    ]);
  },

  async updateDispute(
    id: string,
    data: Prisma.DisputeUpdateInput,
    tx: Prisma.TransactionClient | typeof prisma = prisma,
  ) {
    return tx.dispute.update({
      where: { id },
      data,
      include: disputeInclude,
    });
  },
};
