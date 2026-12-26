import { z } from "zod";

export const createReviewSchema = z
  .object({
    facilityId: z.string().trim().min(1, "Facility ID is required").max(64),
    rating: z
      .number({ invalid_type_error: "Rating must be an integer between 1 and 5" })
      .int("Rating must be an integer")
      .min(1, "Rating must be at least 1")
      .max(5, "Rating cannot exceed 5"),
    comment: z.string().trim().max(1000, "Comment cannot exceed 1000 characters").optional(),
  })
  .strict();

export const updateReviewSchema = z
  .object({
    rating: z
      .number({ invalid_type_error: "Rating must be an integer between 1 and 5" })
      .int("Rating must be an integer")
      .min(1, "Rating must be at least 1")
      .max(5, "Rating cannot exceed 5")
      .optional(),
    comment: z.string().trim().max(1000, "Comment cannot exceed 1000 characters").optional(),
  })
  .strict()
  .refine((data) => data.rating !== undefined || data.comment !== undefined, {
    message: "At least one of rating or comment must be provided",
  });

export const reviewQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).optional(),
    pageSize: z.coerce.number().int().min(1).max(100).optional(),
    facilityId: z.string().trim().optional(),
  })
  .strict();
