import { ListingStatus, Prisma } from "@prisma/client";
import type {
  CreateMarketplaceListingRequest,
  MarketplaceListingFilters,
  UpdateMarketplaceListingRequest,
} from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { marketplaceRepository } from "./marketplace.repository";

function notFound(resource: string): AppError {
  return new AppError(`${resource} not found`, { code: "NOT_FOUND", statusCode: 404 });
}

function decimal(value: Prisma.Decimal | number | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value.toString();
}

function mapListing(listing: Awaited<ReturnType<typeof marketplaceRepository.findListingById>>) {
  if (!listing) return null;
  const { farmerId: _farmerId, lot, ...publicListing } = listing;
  const {
    farmerId: _lotFarmerId,
    originalQuantityKg: _originalQuantityKg,
    currentQuantityKg: _currentQuantityKg,
    reservedQuantityKg: _reservedQuantityKg,
    soldQuantityKg: _soldQuantityKg,
    ...publicLot
  } = lot;
  return {
    ...publicListing,
    quantityKg: decimal(listing.quantityKg) as string,
    pricePerKg: decimal(listing.pricePerKg) as string,
    minimumOrderKg: decimal(listing.minimumOrderKg),
    maximumOrderKg: decimal(listing.maximumOrderKg),
    lot: publicLot,
  };
}

function mapFarmerListing(
  listing: Awaited<ReturnType<typeof marketplaceRepository.findListingById>>,
) {
  if (!listing) return null;
  return {
    ...listing,
    quantityKg: decimal(listing.quantityKg) as string,
    pricePerKg: decimal(listing.pricePerKg) as string,
    minimumOrderKg: decimal(listing.minimumOrderKg),
    maximumOrderKg: decimal(listing.maximumOrderKg),
  };
}

function availableLotQuantity(lot: {
  currentQuantityKg: Prisma.Decimal;
  reservedQuantityKg: Prisma.Decimal;
  soldQuantityKg: Prisma.Decimal;
}) {
  return lot.currentQuantityKg.minus(lot.reservedQuantityKg).minus(lot.soldQuantityKg);
}

function assertListingQuantity(quantityKg: number, available: Prisma.Decimal): void {
  const quantity = new Prisma.Decimal(quantityKg);
  if (!quantity.gt(0) || quantity.gt(available)) {
    throw new AppError("Listing quantity exceeds available produce quantity", {
      code: "LISTING_QUANTITY_UNAVAILABLE",
      statusCode: 422,
    });
  }
}

function assertTransition(current: string, next: string): void {
  const allowed: Record<string, string[]> = {
    DRAFT: ["ACTIVE", "CANCELLED"],
    ACTIVE: ["PAUSED", "CANCELLED", "SOLD_OUT"],
    PAUSED: ["ACTIVE", "CANCELLED"],
  };
  if (!(allowed[current] ?? []).includes(next)) {
    throw new AppError(`Invalid listing status transition from ${current} to ${next}`, {
      code: "LISTING_STATUS_INVALID",
      statusCode: 409,
    });
  }
}

export const marketplaceService = {
  async createListing(farmerId: string, input: CreateMarketplaceListingRequest) {
    const lot = await marketplaceRepository.findLotForFarmer(farmerId, input.produceLotId);
    if (!lot) throw notFound("Produce lot");
    if (!["CREATED", "DEPOSITED", "STORED"].includes(lot.status)) {
      throw new AppError("Produce lot is not eligible for marketplace listing", {
        code: "LOT_NOT_LISTABLE",
        statusCode: 409,
      });
    }
    if (await marketplaceRepository.findListingByLotId(lot.id)) {
      throw new AppError("This produce lot already has a listing", {
        code: "LOT_ALREADY_LISTED",
        statusCode: 409,
      });
    }
    assertListingQuantity(input.quantityKg, availableLotQuantity(lot));
    try {
      const listing = await marketplaceRepository.createListing({
        lot: { connect: { id: lot.id } },
        farmer: { connect: { id: farmerId } },
        quantityKg: input.quantityKg,
        pricePerKg: input.pricePerKg,
        minimumOrderKg: input.minimumOrderKg,
        maximumOrderKg: input.maximumOrderKg,
        expiresAt: input.expiresAt,
      });
      return mapFarmerListing(listing);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        (error.code === "P2002" || error.code === "P2014")
      ) {
        throw new AppError("This produce lot already has a listing", {
          code: "LOT_ALREADY_LISTED",
          statusCode: 409,
        });
      }
      throw error;
    }
  },

  async listMyListings(farmerId: string) {
    const listings = await marketplaceRepository.listFarmerListings(farmerId);
    return listings.map((listing) => mapFarmerListing(listing));
  },

  async getMyListing(farmerId: string, listingId: string) {
    const listing = await marketplaceRepository.findListingForFarmer(farmerId, listingId);
    if (!listing) throw notFound("Marketplace listing");
    return mapFarmerListing(listing);
  },

  async updateListing(farmerId: string, listingId: string, input: UpdateMarketplaceListingRequest) {
    const listing = await marketplaceRepository.findListingForFarmer(farmerId, listingId);
    if (!listing) throw notFound("Marketplace listing");
    if (!["DRAFT", "PAUSED"].includes(listing.status)) {
      throw new AppError("Only draft or paused listings can be edited", {
        code: "LISTING_NOT_EDITABLE",
        statusCode: 409,
      });
    }
    if (input.quantityKg !== undefined) {
      const lot = await marketplaceRepository.findLotForFarmer(farmerId, listing.lotId);
      if (!lot) throw notFound("Produce lot");
      assertListingQuantity(input.quantityKg, availableLotQuantity(lot));
    }
    const result = await marketplaceRepository.updateListing(farmerId, listingId, input);
    if (result.count === 0) throw notFound("Marketplace listing");
    return this.getMyListing(farmerId, listingId);
  },

  async changeStatus(farmerId: string, listingId: string, status: ListingStatus) {
    const listing = await marketplaceRepository.findListingForFarmer(farmerId, listingId);
    if (!listing) throw notFound("Marketplace listing");
    assertTransition(listing.status, status);
    const result = await marketplaceRepository.updateListing(farmerId, listingId, { status });
    if (result.count === 0) throw notFound("Marketplace listing");
    return this.getMyListing(farmerId, listingId);
  },

  async listMarketplace(filters: MarketplaceListingFilters = {}) {
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
    const where: Prisma.LotListingWhereInput = {
      ...(filters.cropId ? { lot: { cropId: filters.cropId } } : {}),
      ...(filters.varietyId ? { lot: { varietyId: filters.varietyId } } : {}),
      ...(filters.gradeId ? { lot: { gradeId: filters.gradeId } } : {}),
      ...(filters.state || filters.district
        ? { lot: { farm: { state: filters.state, district: filters.district } } }
        : {}),
      ...(filters.minPricePerKg || filters.maxPricePerKg
        ? {
            pricePerKg: {
              ...(filters.minPricePerKg !== undefined
                ? { gte: new Prisma.Decimal(filters.minPricePerKg) }
                : {}),
              ...(filters.maxPricePerKg !== undefined
                ? { lte: new Prisma.Decimal(filters.maxPricePerKg) }
                : {}),
            },
          }
        : {}),
    };
    const [listings, total] = await marketplaceRepository.listPublicListings(where, page, pageSize);
    return { items: listings.map((listing) => mapListing(listing)), page, pageSize, total };
  },

  async getPublicListing(listingId: string) {
    const listing = await marketplaceRepository.findListingById(listingId);
    if (!listing || listing.status !== "ACTIVE") throw notFound("Marketplace listing");
    return mapListing(listing);
  },
};
