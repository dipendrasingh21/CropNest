export type ListingStatus = "DRAFT" | "ACTIVE" | "PAUSED" | "SOLD_OUT" | "EXPIRED" | "CANCELLED";

export interface MarketplaceListingDto {
  id: string;
  lotId: string;
  farmerId?: string;
  quantityKg: string;
  pricePerKg: string;
  minimumOrderKg: string | null;
  maximumOrderKg: string | null;
  status: ListingStatus;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  lot: {
    id: string;
    lotNumber: string;
    cropId: string;
    crop: { id: string; name: string; slug: string };
    variety: { id: string; name: string } | null;
    grade: { id: string; name: string } | null;
    farm: { id: string; name: string; district: string | null; state: string | null } | null;
  };
}

export interface CreateMarketplaceListingRequest {
  produceLotId: string;
  quantityKg: number;
  pricePerKg: number;
  minimumOrderKg?: number;
  maximumOrderKg?: number;
  expiresAt?: Date;
}

export type UpdateMarketplaceListingRequest = Partial<
  Omit<CreateMarketplaceListingRequest, "produceLotId">
>;

export interface MarketplaceListingFilters {
  cropId?: string;
  varietyId?: string;
  gradeId?: string;
  state?: string;
  district?: string;
  minPricePerKg?: number;
  maxPricePerKg?: number;
  page?: number;
  pageSize?: number;
}

export interface MarketplaceListingListResponse {
  items: MarketplaceListingDto[];
  page: number;
  pageSize: number;
  total: number;
}

export type OfferStatus =
  "PENDING" | "ACCEPTED" | "REJECTED" | "COUNTERED" | "EXPIRED" | "CANCELLED";

export interface MarketplaceOfferDto {
  id: string;
  listingId: string;
  lotId: string;
  buyerId?: string;
  quantityKg: string;
  offeredPricePerKg: string;
  message: string | null;
  status: OfferStatus;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  listing: {
    id: string;
    quantityKg: string;
    pricePerKg: string;
    status: ListingStatus;
    lot: {
      lotNumber: string;
      crop: { id: string; name: string };
      variety: { id: string; name: string } | null;
    };
  };
}

export interface CreateMarketplaceOfferRequest {
  listingId: string;
  quantityKg: number;
  offeredPricePerKg: number;
  message?: string;
  expiresAt?: Date;
}
