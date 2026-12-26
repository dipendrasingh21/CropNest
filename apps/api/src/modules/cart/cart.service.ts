import { Prisma } from "@prisma/client";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import { orderService } from "../orders/order.service";
import { cartRepository, type Db } from "./cart.repository";

type CartWithItems = NonNullable<Awaited<ReturnType<typeof cartRepository.findByUserId>>>;

function notFound(resource: string) {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function validateListing(
  listing: CartWithItems["items"][number]["listing"],
  quantityKg: Prisma.Decimal,
) {
  if (listing.status !== "ACTIVE" || (listing.expiresAt && listing.expiresAt <= new Date())) {
    throw new AppError("Listing is no longer active", {
      code: "LISTING_NOT_ACTIVE",
      statusCode: 409,
    });
  }
  if (!listing.pricePerKg.gt(0)) {
    throw new AppError("Listing has an invalid price", {
      code: "LISTING_PRICE_INVALID",
      statusCode: 409,
    });
  }
  if (listing.lot.farmerId !== listing.farmerId) {
    throw new AppError("Listing seller does not match the produce lot", {
      code: "LISTING_SELLER_INVALID",
      statusCode: 409,
    });
  }
  if (quantityKg.lte(0) || quantityKg.gt(listing.quantityKg)) {
    throw new AppError("Quantity is not available", {
      code: "CART_QUANTITY_UNAVAILABLE",
      statusCode: 409,
    });
  }
  if (listing.minimumOrderKg && quantityKg.lt(listing.minimumOrderKg)) {
    throw new AppError("Quantity is below the listing minimum", {
      code: "CART_QUANTITY_INVALID",
      statusCode: 422,
    });
  }
  if (listing.maximumOrderKg && quantityKg.gt(listing.maximumOrderKg)) {
    throw new AppError("Quantity exceeds the listing maximum", {
      code: "CART_QUANTITY_INVALID",
      statusCode: 422,
    });
  }
}

function mapCart(cart: CartWithItems) {
  let total = new Prisma.Decimal(0);
  const items = cart.items.map((item) => {
    const itemSubtotal = item.quantityKg.mul(item.listing.pricePerKg).toDecimalPlaces(2);
    total = total.add(itemSubtotal);
    return {
      id: item.id,
      listingId: item.listingId,
      quantityKg: item.quantityKg.toString(),
      pricePerKg: item.listing.pricePerKg.toString(),
      itemSubtotal: itemSubtotal.toString(),
      listing: {
        id: item.listing.id,
        lotId: item.listing.lotId,
        availableQuantityKg: item.listing.quantityKg.toString(),
        crop: item.listing.lot.crop,
      },
    };
  });
  return {
    id: cart.id,
    items,
    subtotal: total.toDecimalPlaces(2).toString(),
    total: total.toDecimalPlaces(2).toString(),
  };
}

async function getOrCreateCart(userId: string, db: Db = prisma) {
  return (
    (await cartRepository.findByUserId(userId, db)) ?? cartRepository.createForUser(userId, db)
  );
}

export const cartService = {
  async get(userId: string) {
    return mapCart(await getOrCreateCart(userId));
  },
  async add(userId: string, listingId: string, quantity: number) {
    const listing = await prisma.lotListing.findUnique({
      where: { id: listingId },
      include: { lot: true },
    });
    if (!listing) throw notFound("Listing");
    validateListing(
      listing as CartWithItems["items"][number]["listing"],
      new Prisma.Decimal(quantity),
    );
    const cart = await getOrCreateCart(userId);
    await cartRepository.upsertItem(cart.id, listingId, new Prisma.Decimal(quantity));
    return this.get(userId);
  },
  async update(userId: string, itemId: string, quantity: number) {
    const cart = await getOrCreateCart(userId);
    const item = cart.items.find((candidate) => candidate.id === itemId);
    if (!item) throw notFound("Cart item");
    validateListing(item.listing, new Prisma.Decimal(quantity));
    await cartRepository.updateItem(cart.id, itemId, new Prisma.Decimal(quantity));
    return this.get(userId);
  },
  async remove(userId: string, itemId: string) {
    const cart = await getOrCreateCart(userId);
    if (!(await cartRepository.deleteItem(cart.id, itemId)).count) throw notFound("Cart item");
    return this.get(userId);
  },
  async clear(userId: string) {
    const cart = await getOrCreateCart(userId);
    await cartRepository.clear(cart.id);
    return this.get(userId);
  },
  async checkout(userId: string) {
    return prisma.$transaction(async (tx) => {
      const cart = await getOrCreateCart(userId, tx);
      if (!cart.items.length)
        throw new AppError("Cart is empty", { code: "CART_EMPTY", statusCode: 422 });
      const farmerIds = new Set(cart.items.map((item) => item.listing.farmerId));
      if (farmerIds.size !== 1)
        throw new AppError("Cart items must belong to one seller", {
          code: "MULTI_SELLER_CART_UNSUPPORTED",
          statusCode: 422,
        });
      let subtotal = new Prisma.Decimal(0);
      let volumeKg = new Prisma.Decimal(0);
      const orderItems: Prisma.OrderItemCreateWithoutOrderInput[] = [];
      for (const item of cart.items) {
        validateListing(item.listing, item.quantityKg);
        const lot = await tx.produceLot.findUnique({ where: { id: item.listing.lotId } });
        if (!lot) throw notFound("Produce lot");
        const availableLotQuantity = lot.currentQuantityKg
          .minus(lot.reservedQuantityKg)
          .minus(lot.soldQuantityKg);
        if (item.quantityKg.gt(availableLotQuantity)) {
          throw new AppError("Produce quantity is no longer available", {
            code: "CART_QUANTITY_UNAVAILABLE",
            statusCode: 409,
          });
        }
        const updated = await tx.lotListing.updateMany({
          where: { id: item.listingId, status: "ACTIVE", quantityKg: { gte: item.quantityKg } },
          data: { quantityKg: { decrement: item.quantityKg } },
        });
        if (updated.count !== 1)
          throw new AppError("Quantity is no longer available", {
            code: "CART_QUANTITY_UNAVAILABLE",
            statusCode: 409,
          });
        await tx.produceLot.update({
          where: { id: item.listing.lotId },
          data: { soldQuantityKg: { increment: item.quantityKg } },
        });
        const total = item.quantityKg.mul(item.listing.pricePerKg).toDecimalPlaces(2);
        subtotal = subtotal.add(total);
        volumeKg = volumeKg.add(item.quantityKg);
        orderItems.push({
          lot: { connect: { id: item.listing.lotId } },
          quantityKg: item.quantityKg,
          pricePerKg: item.listing.pricePerKg,
          totalAmount: total,
        });
      }
      const order = await orderService.createFromCart(
        {
          orderNumber: `ORD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          buyer: { connect: { id: userId } },
          farmer: { connect: { id: [...farmerIds][0] } },
          subtotal,
          totalAmount: subtotal,
          items: { create: orderItems },
        },
        tx,
        { buyerId: userId, volumeKg },
      );
      await cartRepository.clear(cart.id, tx);
      return {
        id: order.id,
        orderNumber: order.orderNumber,
        subtotal: subtotal.toDecimalPlaces(2).toString(),
        totalAmount: order.totalAmount.toDecimalPlaces(2).toString(),
      };
    });
  },
};
