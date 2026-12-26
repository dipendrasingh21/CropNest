import { Router } from "express";
import { authMiddleware } from "../../middleware/auth.middleware";
import { requireRole } from "../../middleware/role.middleware";
import { featureRestrictionMiddleware } from "../../middleware/feature-restriction.middleware";
import { validateBody } from "../../middleware/validation.middleware";
import {
  marketplaceListingCreateSchema,
  marketplaceListingUpdateSchema,
  marketplaceListingStatusSchema,
  marketplaceOfferCreateSchema,
  marketplaceOfferStatusSchema,
} from "@scs/validation";
import {
  changeListingStatusController,
  createListingController,
  getMyListingController,
  getPublicListingController,
  listMarketplaceController,
  listMyListingsController,
  updateListingController,
} from "./marketplace.controller";
import {
  cancelBuyerOfferController,
  changeSellerOfferStatusController,
  createOfferController,
  getBuyerOfferController,
  getSellerOfferController,
  listBuyerOffersController,
  listSellerOffersController,
} from "./offer.controller";

export const marketplaceRouter = Router();
marketplaceRouter.get("/listings", listMarketplaceController);
marketplaceRouter.get("/listings/:listingId", getPublicListingController);

export const farmerMarketplaceRouter = Router();
farmerMarketplaceRouter.use(authMiddleware, requireRole("FARMER"));
farmerMarketplaceRouter.get("/listings", listMyListingsController);
farmerMarketplaceRouter.post(
  "/listings",
  featureRestrictionMiddleware,
  validateBody(marketplaceListingCreateSchema),
  createListingController,
);
farmerMarketplaceRouter.get("/listings/:listingId", getMyListingController);
farmerMarketplaceRouter.patch(
  "/listings/:listingId",
  validateBody(marketplaceListingUpdateSchema),
  updateListingController,
);
farmerMarketplaceRouter.patch(
  "/listings/:listingId/status",
  validateBody(marketplaceListingStatusSchema),
  changeListingStatusController,
);
farmerMarketplaceRouter.get("/offers", listSellerOffersController);
farmerMarketplaceRouter.get("/offers/:offerId", getSellerOfferController);
farmerMarketplaceRouter.patch(
  "/offers/:offerId/status",
  validateBody(marketplaceOfferStatusSchema),
  changeSellerOfferStatusController,
);

export const buyerMarketplaceRouter = Router();
buyerMarketplaceRouter.use(authMiddleware, requireRole("BUYER"));
buyerMarketplaceRouter.get("/offers", listBuyerOffersController);
buyerMarketplaceRouter.get("/offers/:offerId", getBuyerOfferController);
buyerMarketplaceRouter.post(
  "/offers",
  validateBody(marketplaceOfferCreateSchema),
  createOfferController,
);
buyerMarketplaceRouter.post("/offers/:offerId/cancel", cancelBuyerOfferController);
