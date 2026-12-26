import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

export type Db = typeof prisma | Prisma.TransactionClient;

const cartInclude = {
  items: {
    include: {
      listing: {
        include: { lot: { include: { crop: { select: { id: true, name: true } } } } },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
} satisfies Prisma.CartInclude;

export const cartRepository = {
  findByUserId(userId: string, db: Db = prisma) {
    return db.cart.findUnique({ where: { userId }, include: cartInclude });
  },
  createForUser(userId: string, db: Db = prisma) {
    return db.cart.create({ data: { userId }, include: cartInclude });
  },
  upsertItem(cartId: string, listingId: string, quantityKg: Prisma.Decimal, db: Db = prisma) {
    return db.cartItem.upsert({
      where: { cartId_listingId: { cartId, listingId } },
      create: { cartId, listingId, quantityKg },
      update: { quantityKg },
    });
  },
  updateItem(cartId: string, itemId: string, quantityKg: Prisma.Decimal, db: Db = prisma) {
    return db.cartItem.updateMany({ where: { id: itemId, cartId }, data: { quantityKg } });
  },
  deleteItem(cartId: string, itemId: string, db: Db = prisma) {
    return db.cartItem.deleteMany({ where: { id: itemId, cartId } });
  },
  clear(cartId: string, db: Db = prisma) {
    return db.cartItem.deleteMany({ where: { cartId } });
  },
};
