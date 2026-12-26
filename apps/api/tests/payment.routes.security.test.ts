import { farmerPaymentRouter } from "../src/modules/payments/payment.routes";

describe("farmer payment routes", () => {
  it("does not expose a manual payment-status mutation", () => {
    const stack = Reflect.get(farmerPaymentRouter, "stack") as Array<{
      route?: { path: string; methods: Record<string, boolean> };
    }>;

    expect(
      stack.some(
        (layer) =>
          layer.route?.path === "/payments/:paymentId/status" && layer.route.methods.patch === true,
      ),
    ).toBe(false);
  });
});
