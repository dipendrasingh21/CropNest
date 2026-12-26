import { OfferStatus, Prisma } from "@prisma/client";
import type { CreateMarketplaceOfferRequest } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { notificationService } from "../notifications/notification.service";
import { marketplaceRepository } from "./marketplace.repository";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function mapOffer(offer: Awaited<ReturnType<typeof marketplaceRepository.findOfferById>>) {
  if (!offer) return null;
  const { buyerId: _buyerId, ...publicOffer } = offer;
  return {
    ...publicOffer,
    quantityKg: offer.quantityKg.toString(),
    offeredPricePerKg: offer.offeredPricePerKg.toString(),
    listing: {
      ...offer.listing,
      quantityKg: offer.listing.quantityKg.toString(),
      pricePerKg: offer.listing.pricePerKg.toString(),
      minimumOrderKg: offer.listing.minimumOrderKg?.toString() ?? null,
      maximumOrderKg: offer.listing.maximumOrderKg?.toString() ?? null,
      lot: offer.listing.lot,
    },
  };
}

function assertActionable(status: string): void {
  if (status !== "PENDING") {
    throw new AppError("Offer is no longer actionable", {
      code: "OFFER_NOT_ACTIONABLE",
      statusCode: 409,
    });
  }
}

export const offerService = {
  async createOffer(buyerId: string, input: CreateMarketplaceOfferRequest) {
    const listing = await marketplaceRepository.findActiveListing(input.listingId);
    if (!listing) throw notFound("Marketplace listing");
    if (listing.farmerId === buyerId) {
      throw new AppError("Listing owners cannot make offers on their own listing", {
        code: "OFFER_SELF_FORBIDDEN",
        statusCode: 403,
      });
    }
    const quantity = new Prisma.Decimal(input.quantityKg);
    if (quantity.gt(listing.quantityKg)) {
      throw new AppError("Offer quantity exceeds listing quantity", {
        code: "OFFER_QUANTITY_UNAVAILABLE",
        statusCode: 422,
      });
    }
    const offer = await marketplaceRepository.createOffer({
      listing: { connect: { id: listing.id } },
      lot: { connect: { id: listing.lotId } },
      buyer: { connect: { id: buyerId } },
      quantityKg: quantity,
      offeredPricePerKg: new Prisma.Decimal(input.offeredPricePerKg),
      message: input.message,
      expiresAt: input.expiresAt,
    });

    // Notify seller/farmer about new offer
    await notificationService.createNotification(
      {
        userId: listing.farmerId,
        type: "MARKETPLACE",
        title: "New Offer Received",
        message: `You received a new offer of ₹${input.offeredPricePerKg}/kg for ${input.quantityKg} kg.`,
        data: {
          offerId: offer.id,
          listingId: listing.id,
          lotId: listing.lotId,
          buyerId,
          quantityKg: input.quantityKg,
          offeredPricePerKg: input.offeredPricePerKg,
          status: "PENDING",
        },
      },
      { preventDuplicates: true, referenceId: offer.id },
    );

    return mapOffer(offer);
  },

  async listBuyerOffers(buyerId: string) {
    const offers = await marketplaceRepository.listOffersForBuyer(buyerId);
    return offers.map((offer) => mapOffer(offer));
  },

  async getBuyerOffer(buyerId: string, offerId: string) {
    const offer = await marketplaceRepository.findOfferForBuyer(buyerId, offerId);
    if (!offer) throw notFound("Marketplace offer");
    return mapOffer(offer);
  },

  async listSellerOffers(farmerId: string) {
    const offers = await marketplaceRepository.listOffersForSeller(farmerId);
    return offers.map((offer) => mapOffer(offer));
  },

  async getSellerOffer(farmerId: string, offerId: string) {
    const offer = await marketplaceRepository.findOfferForSeller(farmerId, offerId);
    if (!offer) throw notFound("Marketplace offer");
    return mapOffer(offer);
  },

  async changeSellerOfferStatus(farmerId: string, offerId: string, status: OfferStatus) {
    const offer = await marketplaceRepository.findOfferForSeller(farmerId, offerId);
    if (!offer) throw notFound("Marketplace offer");
    assertActionable(offer.status);
    if (!["ACCEPTED", "REJECTED"].includes(status)) {
      throw new AppError("Invalid seller offer action", {
        code: "OFFER_STATUS_INVALID",
        statusCode: 422,
      });
    }
    const updated = await marketplaceRepository.updateOfferStatus(
      offerId,
      status as "ACCEPTED" | "REJECTED",
    );

    // Notify buyer about offer status change
    const notificationMessages = {
      ACCEPTED: {
        title: "Offer Accepted",
        message: `Your offer for ${offer.quantityKg.toString()} kg has been accepted!`,
      },
      REJECTED: {
        title: "Offer Rejected",
        message: `Your offer for ${offer.quantityKg.toString()} kg has been rejected.`,
      },
    };

    const notification = notificationMessages[status as "ACCEPTED" | "REJECTED"];
    if (notification) {
      await notificationService.createNotification({
        userId: offer.buyerId,
        type: "MARKETPLACE",
        title: notification.title,
        message: notification.message,
        data: {
          offerId: offer.id,
          listingId: offer.listingId,
          lotId: offer.lotId,
          status,
        },
      });
    }

    return mapOffer(updated);
  },

  async cancelBuyerOffer(buyerId: string, offerId: string) {
    const offer = await marketplaceRepository.findOfferForBuyer(buyerId, offerId);
    if (!offer) throw notFound("Marketplace offer");
    assertActionable(offer.status);
    const updated = await marketplaceRepository.updateOfferStatus(offerId, "CANCELLED");

    // Notify seller about offer cancellation
    if (offer.listing?.farmerId) {
      await notificationService.createNotification({
        userId: offer.listing.farmerId,
        type: "MARKETPLACE",
        title: "Offer Cancelled",
        message: `An offer for ${offer.quantityKg.toString()} kg has been cancelled by the buyer.`,
        data: {
          offerId: offer.id,
          listingId: offer.listingId,
          lotId: offer.lotId,
          status: "CANCELLED",
        },
      });
    }

    return mapOffer(updated);
  },
};
