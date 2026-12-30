import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";

const UP_DISTRICTS = [
  "Agra",
  "Aligarh",
  "Ambedkar Nagar",
  "Amethi",
  "Amroha",
  "Auraiya",
  "Ayodhya",
  "Azamgarh",
  "Baghpat",
  "Bahraich",
  "Ballia",
  "Balrampur",
  "Banda",
  "Barabanki",
  "Bareilly",
  "Basti",
  "Bhadohi",
  "Bijnor",
  "Budaun",
  "Bulandshahr",
  "Chandauli",
  "Chitrakoot",
  "Deoria",
  "Etah",
  "Etawah",
  "Farrukhabad",
  "Fatehpur",
  "Firozabad",
  "Gautam Buddha Nagar",
  "Ghaziabad",
  "Ghazipur",
  "Gonda",
  "Gorakhpur",
  "Hamirpur",
  "Hapur",
  "Hardoi",
  "Hathras",
  "Jalaun",
  "Jaunpur",
  "Jhansi",
  "Kannauj",
  "Kanpur Dehat",
  "Kanpur Nagar",
  "Kasganj",
  "Kaushambi",
  "Kushinagar",
  "Lakhimpur Kheri",
  "Lalitpur",
  "Lucknow",
  "Maharajganj",
  "Mahoba",
  "Mainpuri",
  "Mathura",
  "Mau",
  "Meerut",
  "Mirzapur",
  "Moradabad",
  "Muzaffarnagar",
  "Pilibhit",
  "Pratapgarh",
  "Prayagraj",
  "Rae Bareli",
  "Rampur",
  "Saharanpur",
  "Sambhal",
  "Sant Kabir Nagar",
  "Shahjahanpur",
  "Shamli",
  "Shravasti",
  "Siddharthnagar",
  "Sitapur",
  "Sonbhadra",
  "Sultanpur",
  "Unnao",
  "Varanasi",
] as const;

const CROPS = [
  { name: "Potato", slug: "potato", base: 1_600, dailyTrend: 0.0018 },
  { name: "Tomato", slug: "tomato", base: 2_400, dailyTrend: 0.0025 },
  { name: "Onion", slug: "onion", base: 2_200, dailyTrend: -0.0012 },
  { name: "Wheat", slug: "wheat", base: 2_450, dailyTrend: 0.0008 },
  { name: "Rice", slug: "rice", base: 3_100, dailyTrend: 0.0011 },
  { name: "Maize", slug: "maize", base: 2_100, dailyTrend: -0.0007 },
  { name: "Mustard", slug: "mustard", base: 5_400, dailyTrend: 0.0014 },
  { name: "Sugarcane", slug: "sugarcane", base: 360, dailyTrend: 0.0005 },
  { name: "Pea", slug: "pea", base: 4_200, dailyTrend: -0.0015 },
  { name: "Cauliflower", slug: "cauliflower", base: 1_800, dailyTrend: 0.002 },
] as const;

function deterministicNoise(key: string): number {
  let hash = 2166136261;
  for (const character of key) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 4001) / 100_000 - 0.02;
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function seedUpMarketPrices(): Promise<number> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Synthetic MANUAL_SEED market prices are disabled in production.");
  }
  if (UP_DISTRICTS.length !== 75) {
    throw new Error(`Expected 75 UP districts, found ${UP_DISTRICTS.length}`);
  }
  const crops = await Promise.all(
    CROPS.map((crop) =>
      prisma.crop.upsert({
        where: { slug: crop.slug },
        update: {},
        create: { name: crop.name, slug: crop.slug, isActive: true },
        select: { id: true, slug: true },
      }),
    ),
  );
  const cropBySlug = new Map(crops.map((crop) => [crop.slug, crop.id]));
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const firstDate = new Date(today);
  firstDate.setUTCDate(today.getUTCDate() - 44);
  const cropIds = crops.map((crop) => crop.id);
  const markets = UP_DISTRICTS.map((district) => `${district} Mandi`);
  const existing = await prisma.marketPrice.findMany({
    where: {
      source: "MANUAL_SEED",
      cropId: { in: cropIds },
      marketName: { in: markets },
      priceDate: { gte: firstDate, lte: today },
    },
    select: { id: true, cropId: true, marketName: true, priceDate: true },
  });
  const existingKeys = new Set(
    existing.map((row) => `${row.cropId}|${row.marketName}|${dateKey(row.priceDate)}`),
  );
  const insertRows: Prisma.MarketPriceCreateManyInput[] = [];

  for (const crop of CROPS) {
    const cropId = cropBySlug.get(crop.slug)!;
    for (const district of UP_DISTRICTS) {
      const marketName = `${district} Mandi`;
      for (let daysAgo = 44; daysAgo >= 0; daysAgo -= 1) {
        const priceDate = new Date(today);
        priceDate.setUTCDate(today.getUTCDate() - daysAgo);
        const key = `${cropId}|${marketName}|${dateKey(priceDate)}`;
        if (existingKeys.has(key)) continue;
        const elapsedDays = 44 - daysAgo;
        const variation = deterministicNoise(`${crop.slug}|${district}|${dateKey(priceDate)}`);
        const trend = 1 + crop.dailyTrend * elapsedDays;
        const regionalFactor = 0.92 + (UP_DISTRICTS.indexOf(district) % 17) * 0.01;
        const modal = Math.max(1, crop.base * regionalFactor * trend * (1 + variation));
        insertRows.push({
          cropId,
          marketName,
          district,
          state: "Uttar Pradesh",
          minimumPrice: new Prisma.Decimal((modal * 0.94).toFixed(2)),
          modalPrice: new Prisma.Decimal(modal.toFixed(2)),
          maximumPrice: new Prisma.Decimal((modal * 1.06).toFixed(2)),
          priceDate,
          source: "MANUAL_SEED",
        });
      }
    }
  }

  for (let offset = 0; offset < insertRows.length; offset += 1000) {
    await prisma.marketPrice.createMany({ data: insertRows.slice(offset, offset + 1000) });
  }
  console.info(
    `[MarketPriceSeed] Inserted ${insertRows.length} missing records; ${existing.length} seed records already existed.`,
  );
  return insertRows.length;
}
