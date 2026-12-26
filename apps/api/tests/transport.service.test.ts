jest.mock("../src/modules/transport/transport.repository", () => ({
  transportRepository: {
    findBuyerOrder: jest.fn(),
    findFarmerOrder: jest.fn(),
    findTransportByOrderId: jest.fn(),
    createTransport: jest.fn(),
    findTransport: jest.fn(),
    findTransportForUser: jest.fn(),
    listForUser: jest.fn(),
    findTransporter: jest.fn(),
    findTransporterById: jest.fn(),
    assignTransport: jest.fn(),
    updateStatus: jest.fn(),
  },
}));
import { Prisma } from "@prisma/client";
import { transportRepository } from "../src/modules/transport/transport.repository";
import { transportService } from "../src/modules/transport/transport.service";

const order = {
  id: "order-a",
  status: "CONFIRMED",
  payments: [{ type: "MARKETPLACE_ORDER", status: "SUCCESS" }],
  items: [{ quantityKg: new Prisma.Decimal(20) }],
};
describe("transport service", () => {
  beforeEach(() => jest.clearAllMocks());
  it("requires successful payment and order ownership", async () => {
    jest.mocked(transportRepository.findBuyerOrder).mockResolvedValue(null);
    await expect(
      transportService.createTransport("buyer-b", {
        orderId: "order-a",
        pickupAddress: "A",
        deliveryAddress: "B",
        quantityKg: 10,
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
  });
  it("validates quantity and creates from a paid order", async () => {
    jest.mocked(transportRepository.findBuyerOrder).mockResolvedValue(order as never);
    jest.mocked(transportRepository.findTransportByOrderId).mockResolvedValue(null);
    await expect(
      transportService.createTransport("buyer-a", {
        orderId: "order-a",
        pickupAddress: "A",
        deliveryAddress: "B",
        quantityKg: 21,
      }),
    ).rejects.toMatchObject({ code: "TRANSPORT_QUANTITY_INVALID", statusCode: 422 });
  });
  it("blocks invalid status transitions", async () => {
    jest
      .mocked(transportRepository.findTransporter)
      .mockResolvedValue({ id: "transporter-a" } as never);
    jest.mocked(transportRepository.findTransport).mockResolvedValue({
      status: "DELIVERED",
      transporter: { userId: "transporter-a" },
    } as never);
    await expect(
      transportService.updateStatus("transporter-a", "transport-a", "IN_TRANSIT"),
    ).rejects.toMatchObject({ code: "TRANSPORT_STATUS_INVALID", statusCode: 409 });
  });
});
