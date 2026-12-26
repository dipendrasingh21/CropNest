import { OfferStatus, Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

const listingInclude = {
  lot: {
    include: {
      crop: { select: { id: true, name: true, slug: true } },
      variety: { select: { id: true, name: true } },
      grade: { select: { id: true, name: true } },
      farm: { select: { id: true, name: true, district: true, state: true } },
    },
  },
} satisfies Prisma.LotListingInclude;

const offerInclude = {
  listing: {
    include: {
      lot: {
        include: {
          crop: { select: { id: true, name: true } },
          variety: { select: { id: true, name: true } },
        },
      },
    },
  },
} satisfies Prisma.LotOfferInclude;

export const marketplaceRepository = {
  findLotForFarmer(farmerId: string, lotId: string) {
    return prisma.produceLot.findFirst({ where: { id: lotId, farmerId } });
  },

  findListingById(listingId: string) {
    return prisma.lotListing.findUnique({ where: { id: listingId }, include: listingInclude });
  },

  findListingForFarmer(farmerId: string, listingId: string) {
    return prisma.lotListing.findFirst({
      where: { id: listingId, farmerId },
      include: listingInclude,
    });
  },

  findListingByLotId(lotId: string) {
    return prisma.lotListing.findUnique({ where: { lotId }, select: { id: true } });
  },

  listFarmerListings(farmerId: string) {
    return prisma.lotListing.findMany({
      where: { farmerId },
      include: listingInclude,
      orderBy: { createdAt: "desc" },
    });
  },

  listPublicListings(where: Prisma.LotListingWhereInput, page: number, pageSize: number) {
    return Promise.all([
      prisma.lotListing.findMany({
        where: { ...where, status: "ACTIVE" },
        include: listingInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.lotListing.count({ where: { ...where, status: "ACTIVE" } }),
    ]);
  },

  createListing(data: Prisma.LotListingCreateInput) {
    return prisma.lotListing.create({ data, include: listingInclude });
  },

  updateListing(farmerId: string, listingId: string, data: Prisma.LotListingUpdateInput) {
    return prisma.lotListing.updateMany({ where: { id: listingId, farmerId }, data });
  },

  findActiveListing(listingId: string) {
    return prisma.lotListing.findFirst({
      where: { id: listingId, status: "ACTIVE" },
      include: listingInclude,
    });
  },

  createOffer(data: Prisma.LotOfferCreateInput) {
    return prisma.lotOffer.create({ data, include: offerInclude });
  },

  findOfferById(offerId: string) {
    return prisma.lotOffer.findUnique({ where: { id: offerId }, include: offerInclude });
  },

  findOfferForBuyer(buyerId: string, offerId: string) {
    return prisma.lotOffer.findFirst({ where: { id: offerId, buyerId }, include: offerInclude });
  },

  findOfferForSeller(farmerId: string, offerId: string) {
    return prisma.lotOffer.findFirst({
      where: { id: offerId, listing: { farmerId } },
      include: offerInclude,
    });
  },

  listOffersForBuyer(buyerId: string) {
    return prisma.lotOffer.findMany({
      where: { buyerId },
      include: offerInclude,
      orderBy: { createdAt: "desc" },
    });
  },

  listOffersForSeller(farmerId: string) {
    return prisma.lotOffer.findMany({
      where: { listing: { farmerId } },
      include: offerInclude,
      orderBy: { createdAt: "desc" },
    });
  },

  updateOfferStatus(offerId: string, status: OfferStatus) {
    return prisma.lotOffer.update({
      where: { id: offerId },
      data: { status: { set: status } },
      include: offerInclude,
    });
  },
};
