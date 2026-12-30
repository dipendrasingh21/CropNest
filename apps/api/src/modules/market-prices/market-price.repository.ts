import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../../lib/prisma";

type MarketPriceDb = Prisma.TransactionClient | typeof prisma;

export interface MarketPriceObservationUpsert {
  cropId: string;
  varietyId: string | null;
  mandiId?: string | null;
  marketName: string;
  district: string | null;
  state: string | null;
  minimumPrice: number | null;
  maximumPrice: number | null;
  modalPrice: number | null;
  priceDate: Date;
  source: string;
  isGovernmentData: boolean;
}

export interface MarketPriceUpsertResult {
  inserted: number;
  updated: number;
  persisted: number;
}

export const marketPriceRepository = {
  async findCropById(cropId: string) {
    return prisma.crop.findUnique({
      where: { id: cropId },
    });
  },

  async findVarietyById(varietyId: string) {
    return prisma.cropVariety.findUnique({
      where: { id: varietyId },
    });
  },

  async create(data: Prisma.MarketPriceCreateInput, db: MarketPriceDb = prisma) {
    return db.marketPrice.create({
      data,
      include: {
        crop: true,
        variety: true,
      },
    });
  },

  async update(id: string, data: Prisma.MarketPriceUpdateInput, db: MarketPriceDb = prisma) {
    return db.marketPrice.update({
      where: { id },
      data,
      include: {
        crop: true,
        variety: true,
      },
    });
  },

  async upsertObservations(
    observations: MarketPriceObservationUpsert[],
    db: MarketPriceDb = prisma,
  ): Promise<MarketPriceUpsertResult> {
    if (observations.length === 0) return { inserted: 0, updated: 0, persisted: 0 };
    const values = observations.map(
      (observation) => Prisma.sql`(
      ${randomUUID()},
      ${observation.cropId},
      ${observation.varietyId},
      ${observation.mandiId ?? null},
      ${observation.marketName},
      ${observation.district},
      ${observation.state},
      ${observation.minimumPrice},
      ${observation.maximumPrice},
      ${observation.modalPrice},
      ${observation.priceDate},
      ${observation.source},
      ${observation.isGovernmentData},
      CURRENT_TIMESTAMP
    )`,
    );
    const changed = await db.$queryRaw<Array<{ inserted: boolean }>>(Prisma.sql`
      INSERT INTO "MarketPrice" (
        "id", "cropId", "varietyId", "mandiId", "marketName", "district", "state",
        "minimumPrice", "maximumPrice", "modalPrice", "priceDate", "source", "isGovernmentData",
        "createdAt"
      )
      VALUES ${Prisma.join(values)}
      ON CONFLICT (
        "cropId",
        (COALESCE("varietyId", '')),
        (lower("marketName")),
        (COALESCE(lower("district"), '')),
        (COALESCE(lower("state"), '')),
        ("priceDate"::date),
        (lower("source")),
        "isGovernmentData"
      )
      DO UPDATE SET
        "mandiId" = EXCLUDED."mandiId",
        "marketName" = EXCLUDED."marketName",
        "district" = EXCLUDED."district",
        "state" = EXCLUDED."state",
        "minimumPrice" = COALESCE(EXCLUDED."minimumPrice", "MarketPrice"."minimumPrice"),
        "maximumPrice" = COALESCE(EXCLUDED."maximumPrice", "MarketPrice"."maximumPrice"),
        "modalPrice" = COALESCE(EXCLUDED."modalPrice", "MarketPrice"."modalPrice")
      RETURNING (xmax = 0) AS inserted
    `);
    const inserted = changed.filter((row) => row.inserted).length;
    const updated = changed.length - inserted;
    return { inserted, updated, persisted: changed.length };
  },

  async delete(id: string) {
    return prisma.marketPrice.delete({
      where: { id },
    });
  },

  async findById(id: string, governmentOnly = true) {
    return prisma.marketPrice.findUnique({
      where: { id, ...(governmentOnly ? { isGovernmentData: true } : {}) },
      include: {
        crop: true,
        variety: true,
      },
    });
  },

  async findDuplicate(
    cropId: string,
    varietyId: string | null | undefined,
    marketName: string,
    priceDate: Date,
    source: string,
    district?: string | null,
    state?: string | null,
    db: MarketPriceDb = prisma,
  ) {
    // Check if a record exists for same crop, variety, market, calendar day, and source
    const startOfDay = new Date(priceDate);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(priceDate);
    endOfDay.setUTCHours(23, 59, 59, 999);

    return db.marketPrice.findFirst({
      where: {
        cropId,
        varietyId: varietyId ?? null,
        marketName: { equals: marketName, mode: "insensitive" },
        ...(district !== undefined
          ? {
              district: district?.trim()
                ? { equals: district.trim(), mode: "insensitive" as const }
                : null,
            }
          : {}),
        ...(state !== undefined
          ? {
              state: state?.trim() ? { equals: state.trim(), mode: "insensitive" as const } : null,
            }
          : {}),
        source: { equals: source, mode: "insensitive" },
        priceDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        crop: true,
        variety: true,
      },
    });
  },

  async findLatest(cropId: string, varietyId?: string, marketName?: string, state?: string) {
    return prisma.marketPrice.findFirst({
      where: {
        isGovernmentData: true,
        cropId,
        ...(varietyId ? { varietyId } : {}),
        ...(marketName ? { marketName: { equals: marketName, mode: "insensitive" } } : {}),
        ...(state ? { state: { equals: state, mode: "insensitive" } } : {}),
      },
      orderBy: [{ priceDate: "desc" }, { createdAt: "desc" }],
      include: {
        crop: true,
        variety: true,
      },
    });
  },

  async findHistory(
    params: {
      cropId: string;
      varietyId?: string;
      marketName?: string;
      state?: string;
      startDate?: Date;
      endDate?: Date;
      endDateExclusive?: Date;
    },
    pagination: { page: number; pageSize: number },
  ) {
    const where: Prisma.MarketPriceWhereInput = {
      cropId: params.cropId,
      isGovernmentData: true,
      ...(params.varietyId ? { varietyId: params.varietyId } : {}),
      ...(params.marketName
        ? { marketName: { equals: params.marketName, mode: "insensitive" } }
        : {}),
      ...(params.state ? { state: { equals: params.state, mode: "insensitive" } } : {}),
      ...(params.startDate || params.endDate
        ? {
            priceDate: {
              ...(params.startDate ? { gte: params.startDate } : {}),
              ...(params.endDateExclusive
                ? { lt: params.endDateExclusive }
                : params.endDate
                  ? { lte: params.endDate }
                  : {}),
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.marketPrice.findMany({
        where,
        orderBy: [{ priceDate: "desc" }, { createdAt: "desc" }],
        skip: (pagination.page - 1) * pagination.pageSize,
        take: pagination.pageSize,
        include: {
          crop: true,
          variety: true,
        },
      }),
      prisma.marketPrice.count({ where }),
    ]);

    return [items, total] as const;
  },

  async findMany(
    filters: {
      cropId?: string;
      varietyId?: string | null;
      marketName?: string;
      district?: string;
      state?: string;
      cropName?: string;
      varietyName?: string;
      minPrice?: number;
      maxPrice?: number;
      startDate?: Date;
      endDate?: Date;
      endDateExclusive?: Date;
      excludeSources?: string[];
      sortBy?:
        | "priceDate"
        | "cropName"
        | "marketName"
        | "state"
        | "modalPrice"
        | "minimumPrice"
        | "maximumPrice";
      sortOrder?: "asc" | "desc";
      governmentOnly?: boolean;
    },
    pagination: { page: number; pageSize: number },
  ) {
    const where: Prisma.MarketPriceWhereInput = {
      ...(filters.governmentOnly === false ? {} : { isGovernmentData: true }),
      ...(filters.cropId ? { cropId: filters.cropId } : {}),
      ...(filters.cropName
        ? { crop: { name: { contains: filters.cropName, mode: "insensitive" } } }
        : {}),
      ...(filters.varietyId !== undefined ? { varietyId: filters.varietyId } : {}),
      ...(filters.varietyName
        ? { variety: { name: { contains: filters.varietyName, mode: "insensitive" } } }
        : {}),
      ...(filters.marketName
        ? { marketName: { contains: filters.marketName, mode: "insensitive" } }
        : {}),
      ...(filters.district
        ? { district: { contains: filters.district, mode: "insensitive" } }
        : {}),
      ...(filters.state ? { state: { contains: filters.state, mode: "insensitive" } } : {}),
      ...(filters.excludeSources?.length
        ? { source: { notIn: filters.excludeSources, mode: "insensitive" } }
        : {}),
      ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
        ? {
            modalPrice: {
              ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
              ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
            },
          }
        : {}),
      ...(filters.startDate || filters.endDate
        ? {
            priceDate: {
              ...(filters.startDate ? { gte: filters.startDate } : {}),
              ...(filters.endDateExclusive
                ? { lt: filters.endDateExclusive }
                : filters.endDate
                  ? { lte: filters.endDate }
                  : {}),
            },
          }
        : {}),
    };
    const sortBy = filters.sortBy ?? "priceDate";
    const sortOrder = filters.sortOrder ?? "desc";
    const orderBy: Prisma.MarketPriceOrderByWithRelationInput[] =
      sortBy === "cropName"
        ? [{ crop: { name: sortOrder } }, { priceDate: "desc" }]
        : [{ [sortBy]: sortOrder }, { createdAt: "desc" }];

    const [items, total] = await Promise.all([
      prisma.marketPrice.findMany({
        where,
        orderBy,
        skip: (pagination.page - 1) * pagination.pageSize,
        take: pagination.pageSize,
        include: {
          crop: true,
          variety: true,
        },
      }),
      prisma.marketPrice.count({ where }),
    ]);

    return [items, total] as const;
  },

  async listDistinctMarkets(state?: string, district?: string) {
    return prisma.marketPrice.findMany({
      where: {
        isGovernmentData: true,
        ...(state ? { state: { equals: state, mode: "insensitive" } } : {}),
        ...(district ? { district: { equals: district, mode: "insensitive" } } : {}),
      },
      select: {
        marketName: true,
        district: true,
        state: true,
      },
      distinct: ["marketName", "district", "state"],
      orderBy: { marketName: "asc" },
    });
  },
};
