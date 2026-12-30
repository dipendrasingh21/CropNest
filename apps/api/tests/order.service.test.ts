jest.mock("../src/modules/orders/order.repository", () => ({
  orderRepository: {
    findAcceptedOfferForBuyer: jest.fn(),
    findOrderByOfferId: jest.fn(),
    createOrder: jest.fn(),
    findBuyerOrder: jest.fn(),
    findFarmerOrder: jest.fn(),
    listBuyerOrders: jest.fn(),
    listFarmerOrders: jest.fn(),
    updateOrderStatus: jest.fn(),
  },
}));

jest.mock("../src/modules/notifications/notification.service", () => ({
  notificationService: {
    createNotification: jest.fn().mockResolvedValue({}),
    createNotificationInTransaction: jest.fn().mockResolvedValue({}),
  },
}));
jest.mock("../src/modules/fees/fee.service", () => ({
  calculateOrderPlatformFee: jest
    .fn()
    .mockResolvedValue(new (require("@prisma/client").Prisma.Decimal)(0)),
}));

import { Prisma } from "@prisma/client";
import { orderRepository } from "../src/modules/orders/order.repository";
import { orderService } from "../src/modules/orders/order.service";

const offer = {
  id: "offer-a",
  buyerId: "buyer-a",
  lotId: "lot-a",
  quantityKg: new Prisma.Decimal(20),
  offeredPricePerKg: new Prisma.Decimal("12.50"),
  status: "ACCEPTED",
  listing: {
    id: "listing-a",
    farmerId: "farmer-a",
    lotId: "lot-a",
    quantityKg: new Prisma.Decimal(100),
    status: "ACTIVE",
  },
  lot: { id: "lot-a" },
};

describe("order creation from accepted offers", () => {
  beforeEach(() => jest.clearAllMocks());

  it("rejects a non-accepted or foreign offer", async () => {
    jest.mocked(orderRepository.findAcceptedOfferForBuyer).mockResolvedValue(null);
    await expect(
      orderService.createFromOffer("buyer-b", { offerId: "offer-a" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("calculates the total from accepted offer values", async () => {
    const created = {
      id: "order-a",
      offerId: "offer-a",
      status: "PENDING",
      subtotal: new Prisma.Decimal("250.00"),
      totalAmount: new Prisma.Decimal("250.00"),
      items: [
        {
          quantityKg: new Prisma.Decimal(20),
          pricePerKg: new Prisma.Decimal("12.50"),
          lot: { lotNumber: "LOT-A", crop: { name: "Apples" } },
        },
      ],
      orderNumber: "ORD-A",
      createdAt: new Date(),
      updatedAt: new Date(),
    } as never;
    jest.mocked(orderRepository.findAcceptedOfferForBuyer).mockResolvedValue(offer as never);
    jest.mocked(orderRepository.findOrderByOfferId).mockResolvedValue(null);
    jest.mocked(orderRepository.createOrder).mockResolvedValue(created);
    const result = await orderService.createFromOffer("buyer-a", { offerId: "offer-a" });
    expect(result).toMatchObject({ totalAmount: "250", quantityKg: "20", pricePerKg: "12.5" });
    expect(orderRepository.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        subtotal: new Prisma.Decimal("250.00"),
        totalAmount: new Prisma.Decimal("250.00"),
      }),
      expect.anything(),
    );
  });

  it("blocks invalid farmer lifecycle transitions", async () => {
    jest
      .mocked(orderRepository.findFarmerOrder)
      .mockResolvedValue({ status: "COMPLETED" } as never);
    await expect(
      orderService.changeFarmerOrderStatus("farmer-a", "order-a", "PROCESSING"),
    ).rejects.toMatchObject({ code: "ORDER_STATUS_INVALID", statusCode: 409 });
  });
});
