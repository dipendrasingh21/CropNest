import { Prisma, TransportStatus } from "@prisma/client";
import { prisma } from "../../lib/prisma";

const transportInclude = {
  order: {
    select: {
      id: true,
      orderNumber: true,
      buyerId: true,
      farmerId: true,
      status: true,
      buyer: { select: { id: true, name: true, email: true } },
      farmer: { select: { id: true, name: true, email: true } },
    },
  },
  transporter: { select: { id: true, userId: true, companyName: true } },
  vehicle: true,
} satisfies Prisma.TransportBookingInclude;
type Db = typeof prisma | Prisma.TransactionClient;
export const transportRepository = {
  findBuyerOrder(userId: string, orderId: string, db: Db = prisma) {
    return db.order.findFirst({
      where: { id: orderId, buyerId: userId },
      include: { items: true, payments: true },
    });
  },
  findFarmerOrder(userId: string, orderId: string, db: Db = prisma) {
    return db.order.findFirst({
      where: { id: orderId, farmerId: userId },
      include: { items: true, payments: true },
    });
  },
  findTransportByOrderId(orderId: string, db: Db = prisma) {
    return db.transportBooking.findUnique({ where: { orderId }, include: transportInclude });
  },
  createTransport(data: Prisma.TransportBookingCreateInput, db: Db = prisma) {
    return db.transportBooking.create({ data, include: transportInclude });
  },
  findTransport(id: string) {
    return prisma.transportBooking.findUnique({ where: { id }, include: transportInclude });
  },
  findTransportForUser(userId: string, id: string) {
    return prisma.transportBooking.findFirst({
      where: {
        id,
        OR: [
          { order: { buyerId: userId } },
          { order: { farmerId: userId } },
          { transporter: { userId } },
        ],
      },
      include: transportInclude,
    });
  },
  listForUser(userId: string) {
    return prisma.transportBooking.findMany({
      where: {
        OR: [
          { order: { buyerId: userId } },
          { order: { farmerId: userId } },
          { transporter: { userId } },
        ],
      },
      include: transportInclude,
      orderBy: { createdAt: "desc" },
    });
  },
  findTransporter(userId: string) {
    return prisma.transporter.findUnique({ where: { userId }, include: { vehicles: true } });
  },
  findTransporterById(id: string) {
    return prisma.transporter.findUnique({ where: { id }, include: { vehicles: true } });
  },
  findVehicleById(id: string) {
    return prisma.transportVehicle.findUnique({ where: { id } });
  },
  assignTransport(id: string, transporterId: string, vehicleId?: string) {
    return prisma.transportBooking.update({
      where: { id },
      data: { transporterId, vehicleId, status: "ASSIGNED" },
      include: transportInclude,
    });
  },
  updateStatus(
    id: string,
    status: TransportStatus,
    extraData: Prisma.TransportBookingUpdateInput = {},
  ) {
    return prisma.transportBooking.update({
      where: { id },
      data: {
        ...extraData,
        status,
        ...(status === "PICKED_UP" ? { pickupAt: new Date() } : {}),
        ...(status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
      },
      include: transportInclude,
    });
  },

  listAdminTransports(where: Prisma.TransportBookingWhereInput, page: number, pageSize: number) {
    return Promise.all([
      prisma.transportBooking.findMany({
        where,
        include: transportInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.transportBooking.count({ where }),
    ]);
  },

  findAdminTransport(id: string) {
    return prisma.transportBooking.findUnique({ where: { id }, include: transportInclude });
  },

  updateAdminStatus(
    id: string,
    status: TransportStatus,
    extraData: Prisma.TransportBookingUpdateInput = {},
  ) {
    return prisma.transportBooking.update({
      where: { id },
      data: {
        ...extraData,
        status,
        ...(status === "PICKED_UP" ? { pickupAt: new Date() } : {}),
        ...(status === "DELIVERED" ? { deliveredAt: new Date() } : {}),
      },
      include: transportInclude,
    });
  },
};
