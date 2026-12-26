import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import { z } from "zod";
import {
  updateLocationController,
  getTrackingController,
  getCurrentLocationController,
  getETAController,
  submitProofOfDeliveryController,
  getRouteController,
} from "./location.controller";

// Location update schema
const locationUpdateSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().optional(),
  altitude: z.number().optional(),
  speed: z.number().optional(),
  heading: z.number().min(0).max(360).optional(),
  timestamp: z.string().datetime().optional(),
});

// Proof of delivery schema
const proofOfDeliverySchema = z.object({
  images: z.array(z.string().url()).min(1).max(5),
  notes: z.string().min(10).max(1000),
  recipientName: z.string().min(2).max(255),
  recipientPhone: z.string().regex(/^\+?\d{10,15}$/),
  timestamp: z.string().datetime().optional(),
  location: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().optional(),
    altitude: z.number().optional(),
    speed: z.number().optional(),
    heading: z.number().min(0).max(360).optional(),
    timestamp: z.string().datetime().optional(),
  }),
});

export const buyerLocationRouter = Router();
buyerLocationRouter.use(authMiddleware, requireRole("BUYER", "FPO"));
buyerLocationRouter.get("/transports/:transportId/tracking", getTrackingController);
buyerLocationRouter.get("/transports/:transportId/location", getCurrentLocationController);
buyerLocationRouter.get("/transports/:transportId/eta", getETAController);
buyerLocationRouter.get("/transports/:transportId/route", getRouteController);

export const transporterLocationRouter = Router();
transporterLocationRouter.use(authMiddleware, requireRole("TRANSPORTER"));
transporterLocationRouter.post(
  "/transports/:transportId/location",
  validateBody(locationUpdateSchema),
  updateLocationController,
);
transporterLocationRouter.get("/transports/:transportId/location", getCurrentLocationController);
transporterLocationRouter.post(
  "/transports/:transportId/proof-of-delivery",
  validateBody(proofOfDeliverySchema),
  submitProofOfDeliveryController,
);
