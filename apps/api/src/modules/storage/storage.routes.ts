import { Router } from "express";
import {
  createOwnerFacilityChamberController,
  createOwnerFacilityController,
  createOwnerFacilityPriceController,
  deleteOwnerFacilityChamberController,
  getOwnerFacilityChamberController,
  getOwnerFacilityController,
  getStorageFacilityController,
  listOwnerFacilityChambersController,
  listOwnerFacilityPricingController,
  listOwnerFacilitiesController,
  listStorageFacilitiesController,
  listStorageFacilityChambersController,
  listStorageFacilityCropsController,
  listStorageFacilityFeaturesController,
  listStorageFacilityPricingController,
  listStorageFeaturesController,
  setOwnerFacilityCropCompatibilityController,
  setOwnerFacilityFeaturesController,
  updateOwnerFacilityChamberController,
  updateOwnerFacilityController,
  updateOwnerFacilityPriceController,
} from "./storage.controller";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { featureRestrictionMiddleware } from "../../middleware/feature-restriction.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import {
  bookingCreateSchema,
  bookingStatusUpdateSchema,
  chamberCreateSchema,
  chamberUpdateSchema,
  facilityCreateSchema,
  facilityUpdateSchema,
  featureAssignmentSchema,
  cropCompatibilitySchema,
  pricingCreateSchema,
  pricingUpdateSchema,
} from "@scs/validation";
import {
  cancelBookingController,
  createBookingController,
  getBookingController,
  getOwnerBookingController,
  listBookingsController,
  listOwnerBookingsController,
  updateOwnerBookingStatusController,
  checkAvailabilityController,
  getPricingEstimateController,
} from "../bookings/booking.controller";

export const storageRouter = Router();

storageRouter.get("/facilities", listStorageFacilitiesController);
storageRouter.get("/facilities/:facilityId", getStorageFacilityController);
storageRouter.get("/facilities/:facilityId/chambers", listStorageFacilityChambersController);
storageRouter.get("/facilities/:facilityId/features", listStorageFacilityFeaturesController);
storageRouter.get("/facilities/:facilityId/crops", listStorageFacilityCropsController);
storageRouter.get("/facilities/:facilityId/pricing", listStorageFacilityPricingController);
storageRouter.get("/facilities/:facilityId/availability", checkAvailabilityController);
storageRouter.get("/facilities/:facilityId/pricing/estimate", getPricingEstimateController);
storageRouter.get("/features", listStorageFeaturesController);

const farmerBookingRouter = Router();
farmerBookingRouter.use(authMiddleware, requireRole("FARMER"));
farmerBookingRouter.get("/bookings", listBookingsController);
farmerBookingRouter.post(
  "/bookings",
  featureRestrictionMiddleware,
  validateBody(bookingCreateSchema),
  createBookingController,
);
farmerBookingRouter.get("/bookings/:bookingId", getBookingController);
farmerBookingRouter.post("/bookings/:bookingId/cancel", cancelBookingController);
storageRouter.use(farmerBookingRouter);

export const storageOwnerRouter = Router();
storageOwnerRouter.use(authMiddleware, requireRole("STORAGE_OWNER"));

storageOwnerRouter.get("/facilities", listOwnerFacilitiesController);
storageOwnerRouter.post(
  "/facilities",
  validateBody(facilityCreateSchema),
  createOwnerFacilityController,
);
storageOwnerRouter.get("/facilities/:facilityId", getOwnerFacilityController);
storageOwnerRouter.patch(
  "/facilities/:facilityId",
  validateBody(facilityUpdateSchema),
  updateOwnerFacilityController,
);

storageOwnerRouter.get("/facilities/:facilityId/chambers", listOwnerFacilityChambersController);
storageOwnerRouter.post(
  "/facilities/:facilityId/chambers",
  validateBody(chamberCreateSchema),
  createOwnerFacilityChamberController,
);
storageOwnerRouter.get(
  "/facilities/:facilityId/chambers/:chamberId",
  getOwnerFacilityChamberController,
);
storageOwnerRouter.patch(
  "/facilities/:facilityId/chambers/:chamberId",
  validateBody(chamberUpdateSchema),
  updateOwnerFacilityChamberController,
);
storageOwnerRouter.delete(
  "/facilities/:facilityId/chambers/:chamberId",
  deleteOwnerFacilityChamberController,
);

storageOwnerRouter.put(
  "/facilities/:facilityId/features",
  validateBody(featureAssignmentSchema),
  setOwnerFacilityFeaturesController,
);
storageOwnerRouter.put(
  "/facilities/:facilityId/crop-compatibility",
  validateBody(cropCompatibilitySchema),
  setOwnerFacilityCropCompatibilityController,
);
storageOwnerRouter.get("/facilities/:facilityId/pricing", listOwnerFacilityPricingController);
storageOwnerRouter.post(
  "/facilities/:facilityId/pricing",
  validateBody(pricingCreateSchema),
  createOwnerFacilityPriceController,
);
storageOwnerRouter.patch(
  "/facilities/:facilityId/pricing/:priceId",
  validateBody(pricingUpdateSchema),
  updateOwnerFacilityPriceController,
);
storageOwnerRouter.get("/bookings", listOwnerBookingsController);
storageOwnerRouter.get("/bookings/:bookingId", getOwnerBookingController);
storageOwnerRouter.patch(
  "/bookings/:bookingId",
  validateBody(bookingStatusUpdateSchema),
  updateOwnerBookingStatusController,
);
