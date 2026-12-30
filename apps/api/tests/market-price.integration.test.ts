import path from "node:path";
import type { Server } from "node:http";
import { request as httpRequest } from "node:http";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { app } from "../src/app";
import { signAccessToken } from "../src/common/utils/jwt";
import { prisma } from "../src/lib/prisma";
import { marketPriceService } from "../src/modules/market-prices/market-price.service";

interface ResponseBody {
  success: boolean;
  data?: unknown;
  error?: { code: string; message: string };
}

function request(
  port: number,
  pathname: string,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  token?: string,
  body?: unknown,
): Promise<{ statusCode: number; body: ResponseBody }> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const req = httpRequest(
      {
        host: "127.0.0.1",
        port,
        path: pathname,
        method,
        headers: {
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...(payload
            ? {
                "content-type": "application/json",
                "content-length": String(Buffer.byteLength(payload)),
              }
            : {}),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          resolve({
            statusCode: res.statusCode ?? 0,
            body: JSON.parse(Buffer.concat(chunks).toString("utf8")) as ResponseBody,
          });
        });
      },
    );
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe("Market price government-data PostgreSQL and HTTP integration", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const ids = {
    admin: `mp-admin-${suffix}`,
    farmer: `mp-farmer-${suffix}`,
    crop: `mp-crop-${suffix}`,
    varietyA: `mp-var-a-${suffix}`,
    varietyB: `mp-var-b-${suffix}`,
    old: `mp-government-old-${suffix}`,
    middle: `mp-government-middle-${suffix}`,
    latest: `mp-government-latest-${suffix}`,
    otherMandi: `mp-government-other-mandi-${suffix}`,
    archive: `mp-manual-archive-${suffix}`,
  };
  const adminToken = signAccessToken({ sub: ids.admin, role: "ADMIN" });
  const farmerToken = signAccessToken({ sub: ids.farmer, role: "FARMER" });
  const observations = [
    { id: ids.old, priceDate: new Date("2026-09-10T00:00:00.000Z"), modalPrice: 1500 },
    { id: ids.middle, priceDate: new Date("2026-09-11T00:00:00.000Z"), modalPrice: 1600 },
    { id: ids.latest, priceDate: new Date("2026-09-12T00:00:00.000Z"), modalPrice: 1700 },
    { id: ids.otherMandi, priceDate: new Date("2026-09-12T00:00:00.000Z"), modalPrice: 1650 },
  ];
  let server: Server;
  let port: number;

  beforeAll(async () => {
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("Market-price test server did not start");
    port = address.port;

    await prisma.user.createMany({
      data: [
        { id: ids.admin, name: "Market Price Admin", role: "ADMIN" },
        { id: ids.farmer, name: "Market Price Farmer", role: "FARMER" },
      ],
    });
    await prisma.userRoleAssignment.createMany({
      data: [
        { userId: ids.admin, role: "ADMIN", isPrimary: true },
        { userId: ids.farmer, role: "FARMER", isPrimary: true },
      ],
    });
    await prisma.adminPermissionAssignment.create({
      data: { userId: ids.admin, permission: "MARKET_PRICE_SYNC", grantedBy: ids.admin },
    });
    await prisma.crop.create({
      data: {
        id: ids.crop,
        name: `Potato ${suffix}`,
        nameHindi: "आलू",
        slug: `potato-${suffix}`.toLowerCase(),
        isActive: true,
      },
    });
    await prisma.cropVariety.createMany({
      data: [
        { id: ids.varietyA, cropId: ids.crop, name: `Kufri Jyoti ${suffix}`, isActive: true },
        {
          id: ids.varietyB,
          cropId: ids.crop,
          name: `Kufri Chandramukhi ${suffix}`,
          isActive: true,
        },
      ],
    });
    await prisma.marketPrice.createMany({
      data: [
        ...observations.map((observation, index) => ({
          ...observation,
          cropId: ids.crop,
          varietyId: index === 3 ? ids.varietyB : ids.varietyA,
          marketName: index === 3 ? "Farrukhabad Mandi" : "Agra Mandi",
          district: index === 3 ? "Farrukhabad" : "Agra",
          state: "Uttar Pradesh",
          minimumPrice: 1200,
          maximumPrice: 1900,
          source: "AGMARKNET",
          isGovernmentData: true,
        })),
        {
          id: ids.archive,
          cropId: ids.crop,
          varietyId: ids.varietyA,
          marketName: "Manual Archive Mandi",
          district: "Agra",
          state: "Uttar Pradesh",
          minimumPrice: 1000,
          maximumPrice: 2000,
          modalPrice: 1800,
          priceDate: observations[2]!.priceDate,
          source: "Legacy APMC manual entry",
          isGovernmentData: false,
        },
      ],
    });
  });

  afterAll(async () => {
    if (server)
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    await prisma.marketPrice.deleteMany({ where: { cropId: ids.crop } });
    await prisma.cropVariety.deleteMany({ where: { cropId: ids.crop } });
    await prisma.crop.deleteMany({ where: { id: ids.crop } });
    await prisma.user.deleteMany({ where: { id: { in: [ids.admin, ids.farmer] } } });
  });

  it("returns the disabled contract as HTTP 403 for manual create, update and delete", async () => {
    const validCreate = {
      cropId: ids.crop,
      varietyId: ids.varietyA,
      marketName: "Agra Mandi",
      minimumPrice: 1200,
      modalPrice: 1500,
      maximumPrice: 1900,
      priceDate: "2026-09-12",
      source: "Manual Entry",
    };
    const createAdmin = await request(
      port,
      "/api/v1/market-prices",
      "POST",
      adminToken,
      validCreate,
    );
    const createFarmer = await request(
      port,
      "/api/v1/market-prices",
      "POST",
      farmerToken,
      validCreate,
    );
    const update = await request(port, `/api/v1/market-prices/${ids.latest}`, "PATCH", adminToken, {
      modalPrice: 9999,
    });
    const remove = await request(port, `/api/v1/market-prices/${ids.latest}`, "DELETE", adminToken);

    for (const response of [createAdmin, createFarmer, update, remove]) {
      expect(response.statusCode).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error?.code).toBe("MANUAL_MARKET_PRICE_DISABLED");
    }

    const persisted = await prisma.marketPrice.findUnique({ where: { id: ids.latest } });
    expect(Number(persisted?.modalPrice)).toBe(1700);
    expect(await prisma.marketPrice.count({ where: { cropId: ids.crop } })).toBe(5);
  });

  it("keeps all market-price write routes authenticated", async () => {
    const response = await request(port, "/api/v1/market-prices", "POST", undefined, {});
    expect(response.statusCode).toBe(401);
  });

  it("returns only government observations and orders by observation date", async () => {
    const history = await marketPriceService.getPriceHistory({
      cropId: ids.crop,
      varietyId: ids.varietyA,
      marketName: "Agra Mandi",
      page: 1,
      pageSize: 10,
    });
    expect(history.total).toBe(3);
    expect(history.items.map((row) => row.id)).toEqual([ids.latest, ids.middle, ids.old]);
    expect(history.items.every((row) => row.isGovernmentData)).toBe(true);

    await expect(marketPriceService.getMarketPriceById(ids.archive)).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it("filters observations by date range and price bounds, with stable pagination", async () => {
    const results = await marketPriceService.listMarketPrices({
      cropId: ids.crop,
      startDate: "2026-09-11",
      endDate: "2026-09-12",
      minPrice: 1600,
      maxPrice: 1700,
      sortBy: "modalPrice",
      sortOrder: "asc",
      page: 1,
      pageSize: 2,
    });
    expect(results.total).toBe(3);
    expect(results.items.map((row) => row.id)).toEqual([ids.middle, ids.otherMandi]);
    expect(results.items.every((row) => row.isGovernmentData)).toBe(true);
  });

  it("applies location, crop, variety and exact observation-date explorer filters over HTTP", async () => {
    const params = new URLSearchParams({
      state: "Uttar Pradesh",
      district: "Agra",
      marketName: "Agra Mandi",
      cropName: `Potato ${suffix}`,
      cropId: ids.crop,
      varietyName: `Kufri Jyoti ${suffix}`,
      varietyId: ids.varietyA,
      observationDate: "2026-09-11",
      startDate: "2026-09-10",
      endDate: "2026-09-12",
      minPrice: "1500",
      maxPrice: "1700",
      sortBy: "modalPrice",
      sortOrder: "asc",
      page: "1",
      pageSize: "10",
    });
    const response = await request(
      port,
      `/api/v1/market-prices?${params.toString()}`,
      "GET",
      farmerToken,
    );
    const data = response.body.data as {
      items: Array<{ id: string; isGovernmentData: boolean }>;
      total: number;
    };

    expect(response.statusCode).toBe(200);
    expect(data.total).toBe(1);
    expect(data.items).toMatchObject([{ id: ids.middle, isGovernmentData: true }]);
  });

  it("uses observation dates and selected market for latest price and history", async () => {
    const summary = await marketPriceService.getLatestPrice({
      cropId: ids.crop,
      varietyId: ids.varietyA,
      marketName: "Agra Mandi",
      state: "Uttar Pradesh",
    });
    expect(summary.latestPrice?.id).toBe(ids.latest);
    expect(summary.historicalTrend.map((row) => row.id)).toEqual([ids.latest, ids.middle, ids.old]);
  });
});
