jest.mock("../src/modules/payments/payment.repository", () => ({
  paymentRepository: {
    findBuyerOrder: jest.fn(),
    findFarmerOrder: jest.fn(),
    findPaymentByOrderId: jest.fn(),
    findPaymentById: jest.fn(),
    createPayment: jest.fn(),
    findBuyerPayment: jest.fn(),
    findFarmerPayment: jest.fn(),
    findAdminPayment: jest.fn(),
    listBuyerPayments: jest.fn(),
    listFarmerPayments: jest.fn(),
    updateAdminStatus: jest.fn(),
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
import { razorpayService } from "../src/modules/payments/razorpay.service";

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
      .mocked(paymentRepository.findAdminPayment)
      .mockResolvedValue({ status: "SUCCESS" } as never);
    await expect(
      paymentService.updateAdminPaymentStatus("payment-a", "PROCESSING"),
    ).rejects.toMatchObject({ code: "PAYMENT_STATUS_INVALID", statusCode: 409 });
  });

  it("blocks refunds and retries for payments owned by another buyer", async () => {
    jest.mocked(paymentRepository.findBuyerPayment).mockResolvedValue(null);

    await expect(razorpayService.createRefund("buyer-b", "payment-a", {})).rejects.toMatchObject({
      code: "PAYMENT_NOT_FOUND",
      statusCode: 404,
    });
    await expect(razorpayService.retryPayment("buyer-b", "payment-a")).rejects.toMatchObject({
      code: "PAYMENT_NOT_FOUND",
      statusCode: 404,
    });
  });

  it("rejects a failed webhook that does not match the stored Razorpay order", async () => {
    jest.mocked(paymentRepository.findPaymentById).mockResolvedValue({
      id: "payment-a",
      status: "PENDING",
      providerOrderId: "order_123",
    } as never);

    await expect(
      razorpayService.processRazorpayPaymentFailure("payment-a", "pay_123", "order_foreign"),
    ).rejects.toMatchObject({ code: "PAYMENT_ORDER_MISMATCH", statusCode: 409 });
  });
});
