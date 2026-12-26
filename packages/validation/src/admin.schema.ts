import { z } from "zod";

const id = z.string().trim().min(1).max(64);
const date = z.coerce.date();
const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  from: date.optional(),
  to: date.optional(),
};

function withDateRange<T extends z.AnyZodObject>(schema: T) {
  return schema.superRefine((value, context) => {
    if (value.from && value.to && value.from > value.to) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["to"],
        message: "to must be after from",
      });
    }
  });
}

export const adminOrderQuerySchema = withDateRange(
  z
    .object({
      ...pagination,
      status: z
        .enum([
          "PENDING",
          "CONFIRMED",
          "PAYMENT_PENDING",
          "PAID",
          "PROCESSING",
          "READY_FOR_DISPATCH",
          "DISPATCHED",
          "IN_TRANSIT",
          "DELIVERED",
          "COMPLETED",
          "CANCELLED",
          "REFUNDED",
          "DISPUTED",
        ])
        .optional(),
      buyerId: id.optional(),
      farmerId: id.optional(),
    })
    .strict(),
);

export const adminPaymentQuerySchema = withDateRange(
  z
    .object({
      ...pagination,
      status: z
        .enum(["PENDING", "PROCESSING", "SUCCESS", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"])
        .optional(),
      orderId: id.optional(),
      userId: id.optional(),
    })
    .strict(),
);

export const adminTransportQuerySchema = withDateRange(
  z
    .object({
      ...pagination,
      status: z
        .enum([
          "PENDING",
          "ASSIGNED",
          "ACCEPTED",
          "PICKUP_STARTED",
          "PICKED_UP",
          "IN_TRANSIT",
          "DELIVERED",
          "CANCELLED",
        ])
        .optional(),
      orderId: id.optional(),
      transporterId: id.optional(),
    })
    .strict(),
);

export const adminOrderStatusSchema = z
  .object({
    status: z.enum(["CONFIRMED", "PROCESSING", "COMPLETED", "CANCELLED"]),
  })
  .strict();

export const adminPaymentStatusSchema = z
  .object({
    status: z.enum(["PROCESSING", "SUCCESS", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"]),
  })
  .strict();

export const adminTransportStatusSchema = z
  .object({
    status: z.enum([
      "ACCEPTED",
      "PICKUP_STARTED",
      "PICKED_UP",
      "IN_TRANSIT",
      "DELIVERED",
      "CANCELLED",
    ]),
  })
  .strict();

export const adminOrderParamsSchema = z.object({ orderId: id }).strict();
export const adminPaymentParamsSchema = z.object({ paymentId: id }).strict();
export const adminTransportParamsSchema = z.object({ transportId: id }).strict();
