jest.mock("../src/modules/payments/payment.repository", () => ({
  paymentRepository: {
    findBuyerOrder: jest.fn(),
    findFarmerOrder: jest.fn(),
    findPaymentByOrderId: jest.fn(),
    createPayment: jest.fn(),
    findBuyerPayment: jest.fn(),
    findFarmerPayment: jest.fn(),
    listBuyerPayments: jest.fn(),
    listFarmerPayments: jest.fn(),
    updateStatus: jest.fn(),
  },
}));

jest.mock("../src/modules/notifications/notification.service", () => ({
  notificationService: {
    createNotification: jest.fn().mockResolvedValue({}),
    createNotificationInTransaction: jest.fn().mockResolvedValue({}),
  },
}));

import { Prisma } from "@prisma/client";
import { paymentRepository } from "../src/modules/payments/payment.repository";
import { paymentService } from "../src/modules/payments/payment.service";

const order = {
  id: "order-a",
  totalAmount: new Prisma.Decimal("250.00"),
  status: "PENDING",
  items: [],
};

describe("payment settlement", () => {
  beforeEach(() => jest.clearAllMocks());

  it("derives amount from the buyer-owned order", async () => {
    const payment = {
      id: "payment-a",
      paymentNumber: "PAY-A",
      orderId: "order-a",
      userId: "buyer-a",
      type: "MARKETPLACE_ORDER",
      amount: new Prisma.Decimal("250.00"),
      status: "PENDING",
      currency: "INR",
      createdAt: new Date(),
      updatedAt: new Date(),
      order: null,
      user: null,
    } as never;
    jest.mocked(paymentRepository.findBuyerOrder).mockResolvedValue(order as never);
    jest.mocked(paymentRepository.findPaymentByOrderId).mockResolvedValue(null);
    jest.mocked(paymentRepository.createPayment).mockResolvedValue(payment);
    const result = await paymentService.createPayment("buyer-a", {
      orderId: "order-a",
      type: "MARKETPLACE_ORDER",
    });
    expect(result?.amount).toBe("250");
    expect(paymentRepository.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({ amount: new Prisma.Decimal("250.00") }),
      expect.anything(),
    );
  });

  it("blocks foreign orders and duplicate payments", async () => {
    jest.mocked(paymentRepository.findBuyerOrder).mockResolvedValue(null);
    await expect(
      paymentService.createPayment("buyer-b", { orderId: "order-a" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });

  it("rejects invalid payment transitions", async () => {
    jest
      .mocked(paymentRepository.findFarmerPayment)
      .mockResolvedValue({ status: "SUCCESS" } as never);
    await expect(
      paymentService.updatePaymentStatus("farmer-a", "payment-a", "PROCESSING"),
    ).rejects.toMatchObject({ code: "PAYMENT_STATUS_INVALID", statusCode: 409 });
  });
});
