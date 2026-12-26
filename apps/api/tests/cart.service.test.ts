import { Prisma } from "@prisma/client";

const repository = {
  findByUserId: jest.fn(),
  createForUser: jest.fn(),
  upsertItem: jest.fn(),
  updateItem: jest.fn(),
  deleteItem: jest.fn(),
  clear: jest.fn(),
};
const prismaMock = {
  lotListing: { findUnique: jest.fn() },
  produceLot: { findUnique: jest.fn() },
  $transaction: jest.fn(),
};

jest.mock("../src/modules/cart/cart.repository", () => ({
  cartRepository: repository,
}));
jest.mock("../src/lib/prisma", () => ({ prisma: prismaMock }));

import { cartService } from "../src/modules/cart/cart.service";

function listing(quantity = "100.000", price = "12.50") {
  return {
    id: "listing-1",
    lotId: "lot-1",
    farmerId: "farmer-1",
    quantityKg: new Prisma.Decimal(quantity),
    pricePerKg: new Prisma.Decimal(price),
    minimumOrderKg: null,
    maximumOrderKg: null,
    status: "ACTIVE",
    expiresAt: null,
    lot: { farmerId: "farmer-1", crop: { id: "crop-1", name: "Apple" } },
  } as any;
}

function cart(itemListing = listing(), quantity = "2.000") {
  return {
    id: "cart-1",
    items: [
      {
        id: "item-1",
        listingId: itemListing.id,
        quantityKg: new Prisma.Decimal(quantity),
        listing: itemListing,
      },
    ],
  } as any;
}

describe("cart service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    repository.findByUserId.mockResolvedValue(cart());
    repository.upsertItem.mockResolvedValue(undefined);
    prismaMock.lotListing.findUnique.mockResolvedValue(listing());
    prismaMock.produceLot.findUnique.mockResolvedValue({
      currentQuantityKg: new Prisma.Decimal("100.000"),
      reservedQuantityKg: new Prisma.Decimal("0.000"),
      soldQuantityKg: new Prisma.Decimal("0.000"),
    });
  });

  it("derives duplicate listing totals from the server price and upserts one item", async () => {
    const result = await cartService.add("buyer-1", "listing-1", 2);
    expect(repository.upsertItem).toHaveBeenCalledWith(
      "cart-1",
      "listing-1",
      new Prisma.Decimal(2),
    );
    expect(result.total).toBe("25");
  });

  it("rejects unavailable quantities before changing the cart", async () => {
    prismaMock.lotListing.findUnique.mockResolvedValue(listing("1.000"));
    await expect(cartService.add("buyer-1", "listing-1", 2)).rejects.toMatchObject({
      code: "CART_QUANTITY_UNAVAILABLE",
    });
    expect(repository.upsertItem).not.toHaveBeenCalled();
  });

  it("rejects inactive listings", async () => {
    prismaMock.lotListing.findUnique.mockResolvedValue({ ...listing(), status: "PAUSED" });
    await expect(cartService.add("buyer-1", "listing-1", 2)).rejects.toMatchObject({
      code: "LISTING_NOT_ACTIVE",
    });
  });

  it("scopes item updates and deletes to the authenticated user's cart", async () => {
    repository.updateItem.mockResolvedValue({ count: 0 });
    repository.deleteItem.mockResolvedValue({ count: 0 });
    await expect(cartService.update("buyer-1", "other-user-item", 2)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(cartService.remove("buyer-1", "other-user-item")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(repository.updateItem).not.toHaveBeenCalled();
    expect(repository.deleteItem).toHaveBeenCalledWith("cart-1", "other-user-item");
  });

  it("does not clear the cart when checkout transaction fails", async () => {
    const tx = {
      produceLot: {
        findUnique: jest.fn().mockResolvedValue({
          currentQuantityKg: new Prisma.Decimal("100.000"),
          reservedQuantityKg: new Prisma.Decimal("0.000"),
          soldQuantityKg: new Prisma.Decimal("0.000"),
        }),
      },
      lotListing: { updateMany: jest.fn().mockResolvedValue({ count: 0 }) },
      order: { create: jest.fn() },
    };
    prismaMock.$transaction.mockImplementation(async (callback: (db: any) => Promise<unknown>) =>
      callback(tx),
    );
    await expect(cartService.checkout("buyer-1")).rejects.toMatchObject({
      code: "CART_QUANTITY_UNAVAILABLE",
    });
    expect(repository.clear).not.toHaveBeenCalled();
    expect(tx.order.create).not.toHaveBeenCalled();
  });
});
