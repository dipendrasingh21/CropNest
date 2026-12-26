import { z } from "zod";

const listingId = z.string().trim().min(1).max(64);

const marketplaceListingShape = {
  produceLotId: listingId,
  quantityKg: z.coerce.number().finite().positive(),
  pricePerKg: z.coerce.number().finite().positive(),
  minimumOrderKg: z.coerce.number().finite().positive().optional(),
  maximumOrderKg: z.coerce.number().finite().positive().optional(),
  expiresAt: z.coerce.date().optional(),
};

export const marketplaceListingCreateSchema = z
  .object(marketplaceListingShape)
  .strict()
  .superRefine((value, context) => {
    if (
      value.minimumOrderKg &&
      value.maximumOrderKg &&
      value.minimumOrderKg > value.maximumOrderKg
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maximumOrderKg"],
        message: "Maximum order must be at least minimum order",
      });
    }
  });

const { produceLotId: _produceLotId, ...marketplaceListingUpdateShape } = marketplaceListingShape;

export const marketplaceListingUpdateSchema = z.object(marketplaceListingUpdateShape).partial();

export const marketplaceListingStatusSchema = z
  .object({
    status: z.enum(["ACTIVE", "PAUSED", "CANCELLED"]),
  })
  .strict();

export const marketplaceListingFilterSchema = z
  .object({
    cropId: listingId.optional(),
    varietyId: listingId.optional(),
    gradeId: listingId.optional(),
    state: z.string().trim().max(120).optional(),
    district: z.string().trim().max(120).optional(),
    minPricePerKg: z.coerce.number().finite().nonnegative().optional(),
    maxPricePerKg: z.coerce.number().finite().nonnegative().optional(),
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const marketplaceOfferCreateSchema = z
  .object({
    listingId,
    quantityKg: z.coerce.number().finite().positive(),
    offeredPricePerKg: z.coerce.number().finite().positive(),
    message: z.string().trim().max(1000).optional(),
    expiresAt: z.coerce.date().optional(),
  })
  .strict();

export const marketplaceOfferStatusSchema = z
  .object({ status: z.enum(["ACCEPTED", "REJECTED", "CANCELLED"]) })
  .strict();
