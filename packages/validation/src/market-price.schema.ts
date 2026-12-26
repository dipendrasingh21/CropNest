import { z } from "zod";

function validatePriceHierarchy(
  data: {
    minimumPrice?: number | null;
    maximumPrice?: number | null;
    modalPrice?: number | null;
  },
  ctx: z.RefinementCtx,
) {
  const { minimumPrice, maximumPrice, modalPrice } = data;

  if (
    minimumPrice !== undefined &&
    minimumPrice !== null &&
    maximumPrice !== undefined &&
    maximumPrice !== null
  ) {
    if (minimumPrice > maximumPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Minimum price cannot be greater than maximum price",
        path: ["minimumPrice"],
      });
    }
  }

  if (
    minimumPrice !== undefined &&
    minimumPrice !== null &&
    modalPrice !== undefined &&
    modalPrice !== null
  ) {
    if (minimumPrice > modalPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Minimum price cannot be greater than modal price",
        path: ["minimumPrice"],
      });
    }
  }

  if (
    modalPrice !== undefined &&
    modalPrice !== null &&
    maximumPrice !== undefined &&
    maximumPrice !== null
  ) {
    if (modalPrice > maximumPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Modal price cannot be greater than maximum price",
        path: ["modalPrice"],
      });
    }
  }
}

export const createMarketPriceSchema = z
  .object({
    cropId: z.string().min(1, "Crop ID is required"),
    varietyId: z.string().nullish(),
    marketName: z.string().min(2, "Market name must be at least 2 characters"),
    district: z.string().nullish(),
    state: z.string().nullish(),
    minimumPrice: z.number().positive("Minimum price must be positive").nullish(),
    maximumPrice: z.number().positive("Maximum price must be positive").nullish(),
    modalPrice: z.number().positive("Modal price must be positive").nullish(),
    priceDate: z.coerce.date({ invalid_type_error: "Invalid price date format" }),
    source: z.string().min(2, "Source must be at least 2 characters"),
  })
  .superRefine((data, ctx) => {
    if (
      (data.minimumPrice === undefined || data.minimumPrice === null) &&
      (data.maximumPrice === undefined || data.maximumPrice === null) &&
      (data.modalPrice === undefined || data.modalPrice === null)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "At least one price field (minimumPrice, maximumPrice, or modalPrice) must be provided",
        path: ["modalPrice"],
      });
    }
    validatePriceHierarchy(data, ctx);
  });

export const updateMarketPriceSchema = z
  .object({
    cropId: z.string().min(1).optional(),
    varietyId: z.string().nullish(),
    marketName: z.string().min(2).optional(),
    district: z.string().nullish(),
    state: z.string().nullish(),
    minimumPrice: z.number().positive("Minimum price must be positive").nullish(),
    maximumPrice: z.number().positive("Maximum price must be positive").nullish(),
    modalPrice: z.number().positive("Modal price must be positive").nullish(),
    priceDate: z.coerce.date().optional(),
    source: z.string().min(2).optional(),
  })
  .superRefine((data, ctx) => {
    validatePriceHierarchy(data, ctx);
  });

export const marketPriceQuerySchema = z
  .object({
    cropId: z.string().optional(),
    varietyId: z.string().optional(),
    marketName: z.string().optional(),
    district: z.string().optional(),
    state: z.string().optional(),
    cropName: z.string().optional(),
    varietyName: z.string().optional(),
    observationDate: z.string().date().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    sortBy: z
      .enum([
        "priceDate",
        "cropName",
        "marketName",
        "state",
        "modalPrice",
        "minimumPrice",
        "maximumPrice",
      ])
      .default("priceDate"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .superRefine((query, ctx) => {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Minimum price filter cannot exceed maximum price filter",
        path: ["minPrice"],
      });
    }
    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Start date cannot be after end date",
        path: ["startDate"],
      });
    }
  });

export const latestMarketPriceQuerySchema = z.object({
  cropId: z.string().min(1, "Crop ID is required"),
  varietyId: z.string().optional(),
  marketName: z.string().optional(),
  state: z.string().optional(),
});

export const marketPriceHistoryQuerySchema = z.object({
  cropId: z.string().min(1, "Crop ID is required"),
  varietyId: z.string().optional(),
  marketName: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateMarketPriceInput = z.infer<typeof createMarketPriceSchema>;
export type UpdateMarketPriceInput = z.infer<typeof updateMarketPriceSchema>;
export type MarketPriceQueryInput = z.infer<typeof marketPriceQuerySchema>;
export type LatestMarketPriceQueryInput = z.infer<typeof latestMarketPriceQuerySchema>;
export type MarketPriceHistoryQueryInput = z.infer<typeof marketPriceHistoryQuerySchema>;
