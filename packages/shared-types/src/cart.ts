import type { MarketplaceListingDto } from "./marketplace";

export interface CartItemDto {
  id: string;
  listingId: string;
  quantityKg: string;
  pricePerKg: string;
  itemSubtotal: string;
  listing: Pick<MarketplaceListingDto, "id" | "lotId"> & {
    availableQuantityKg: string;
    crop: { id: string; name: string };
  };
}

export interface CartDto {
  id: string;
  items: CartItemDto[];
  subtotal: string;
  total: string;
}

export interface CartCheckoutDto {
  id: string;
  orderNumber: string;
  subtotal: string;
  totalAmount: string;
}
