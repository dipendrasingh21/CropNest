import { z } from "zod";

const listingId = z.string().trim().min(1).max(64);
const quantityKg = z.coerce.number().finite().positive();

export const cartItemCreateSchema = z.object({ listingId, quantityKg }).strict();
export const cartItemUpdateSchema = z.object({ quantityKg }).strict();
