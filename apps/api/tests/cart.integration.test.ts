import path from "node:path";
import { type Server } from "node:http";
import { request as httpRequest } from "node:http";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import { signAccessToken } from "../src/common/utils/jwt";

type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

interface RequestOptions {
  method?: HttpMethod;
  token?: string;
  body?: unknown;
  rawBody?: string;
}

interface HttpResponse<T = any> {
  statusCode: number;
  headers: Record<string, string | string[] | undefined>;
  body: T;
  rawBody: string;
}

let testServer: Server;
let serverPort: number;

function request<T = any>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<HttpResponse<T>> {
  return new Promise((resolve, reject) => {
    let payload: string | undefined;
    const headers: Record<string, string> = {};

    if (options.token) {
      headers["authorization"] = `Bearer ${options.token}`;
    }

    if (options.rawBody !== undefined) {
      payload = options.rawBody;
      headers["content-type"] = "application/json";
      headers["content-length"] = String(Buffer.byteLength(payload));
    } else if (options.body !== undefined) {
      payload = JSON.stringify(options.body);
      headers["content-type"] = "application/json";
      headers["content-length"] = String(Buffer.byteLength(payload));
    }

    const req = httpRequest(
      {
        host: "127.0.0.1",
        port: serverPort,
        path: endpoint,
        method:
          options.method ??
          (options.body !== undefined || options.rawBody !== undefined ? "POST" : "GET"),
        headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const raw = Buffer.concat(chunks).toString("utf8");
          let parsed: any = raw;
          try {
            parsed = JSON.parse(raw);
          } catch {
            // keep raw
          }
          resolve({
            statusCode: res.statusCode ?? 0,
            headers: res.headers,
            body: parsed,
            rawBody: raw,
          });
        });
      },
    );

    req.on("error", reject);
    if (payload) {
      req.write(payload);
    }
    req.end();
  });
}

describe("CART HTTP INTEGRATION HARDENING (STEP 48)", () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  // User IDs
  const buyerAId = `cart-buyer-a-${suffix}`;
  const buyerBId = `cart-buyer-b-${suffix}`;
  const fpoUserId = `cart-fpo-${suffix}`;
  const farmerUserId = `cart-farmer-${suffix}`;
  const storageOwnerId = `cart-owner-${suffix}`;
  const transporterId = `cart-transporter-${suffix}`;
  const adminUserId = `cart-admin-${suffix}`;

  // Domain Entity IDs
  const cropId = `cart-crop-${suffix}`;
  const lot1Id = `cart-lot-1-${suffix}`;
  const lot2Id = `cart-lot-2-${suffix}`;
  const lotPausedId = `cart-lot-paused-${suffix}`;
  const lotExpiredId = `cart-lot-expired-${suffix}`;
  const lotConcurrencyId = `cart-lot-conc-${suffix}`;
  const listing1Id = `cart-listing-1-${suffix}`;
  const listing2Id = `cart-listing-2-${suffix}`;
  const listingPausedId = `cart-listing-paused-${suffix}`;
  const listingExpiredId = `cart-listing-expired-${suffix}`;
  const listingConcurrencyId = `cart-listing-conc-${suffix}`;

  // Auth tokens
  let tokenBuyerA: string;
  let tokenBuyerB: string;
  let tokenFpo: string;
  let tokenFarmer: string;
  let tokenStorageOwner: string;
  let tokenTransporter: string;
  let tokenAdmin: string;

  beforeAll(async () => {
    testServer = app.listen(0);
    await new Promise<void>((resolve) => testServer.once("listening", resolve));
    const addr = testServer.address();
    if (!addr || typeof addr === "string") throw new Error("Failed to get server address");
    serverPort = addr.port;

    // 1. Provision Users across all roles
    await prisma.user.createMany({
      data: [
        {
          id: buyerAId,
          email: `buyer-a-${suffix}@example.com`,
          name: "Cart Buyer A",
          role: "BUYER",
        },
        {
          id: buyerBId,
          email: `buyer-b-${suffix}@example.com`,
          name: "Cart Buyer B",
          role: "BUYER",
        },
        { id: fpoUserId, email: `fpo-${suffix}@example.com`, name: "Cart FPO User", role: "FPO" },
        {
          id: farmerUserId,
          email: `farmer-${suffix}@example.com`,
          name: "Cart Farmer",
          role: "FARMER",
        },
        {
          id: storageOwnerId,
          email: `owner-${suffix}@example.com`,
          name: "Cart Owner",
          role: "STORAGE_OWNER",
        },
        {
          id: transporterId,
          email: `transporter-${suffix}@example.com`,
          name: "Cart Transporter",
          role: "TRANSPORTER",
        },
        {
          id: adminUserId,
          email: `admin-${suffix}@example.com`,
          name: "Cart Admin",
          role: "ADMIN",
        },
      ],
    });
    await prisma.userRoleAssignment.createMany({
      data: [
        { userId: buyerAId, role: "BUYER", isPrimary: true },
        { userId: buyerBId, role: "BUYER", isPrimary: true },
        { userId: fpoUserId, role: "FPO", isPrimary: true },
        { userId: farmerUserId, role: "FARMER", isPrimary: true },
        { userId: storageOwnerId, role: "STORAGE_OWNER", isPrimary: true },
        { userId: transporterId, role: "TRANSPORTER", isPrimary: true },
        { userId: adminUserId, role: "ADMIN", isPrimary: true },
      ],
    });

    // 2. Generate Tokens
    tokenBuyerA = signAccessToken({ sub: buyerAId, role: "BUYER" });
    tokenBuyerB = signAccessToken({ sub: buyerBId, role: "BUYER" });
    tokenFpo = signAccessToken({ sub: fpoUserId, role: "FPO" });
    tokenFarmer = signAccessToken({ sub: farmerUserId, role: "FARMER" });
    tokenStorageOwner = signAccessToken({ sub: storageOwnerId, role: "STORAGE_OWNER" });
    tokenTransporter = signAccessToken({ sub: transporterId, role: "TRANSPORTER" });
    tokenAdmin = signAccessToken({ sub: adminUserId, role: "ADMIN" });

    // 3. Create Crop
    await prisma.crop.create({
      data: { id: cropId, name: `Cart Test Crop ${suffix}`, slug: `cart-crop-${suffix}` },
    });

    // 4. Create Produce Lots
    await prisma.produceLot.createMany({
      data: [
        {
          id: lot1Id,
          lotNumber: `LOT1-${suffix}`,
          farmerId: farmerUserId,
          cropId,
          originalQuantityKg: 100,
          currentQuantityKg: 100,
          reservedQuantityKg: 0,
          soldQuantityKg: 0,
        },
        {
          id: lot2Id,
          lotNumber: `LOT2-${suffix}`,
          farmerId: farmerUserId,
          cropId,
          originalQuantityKg: 100,
          currentQuantityKg: 100,
          reservedQuantityKg: 0,
          soldQuantityKg: 0,
        },
        {
          id: lotPausedId,
          lotNumber: `LOTPAUSED-${suffix}`,
          farmerId: farmerUserId,
          cropId,
          originalQuantityKg: 20,
          currentQuantityKg: 20,
          reservedQuantityKg: 0,
          soldQuantityKg: 0,
        },
        {
          id: lotExpiredId,
          lotNumber: `LOTEXPIRED-${suffix}`,
          farmerId: farmerUserId,
          cropId,
          originalQuantityKg: 20,
          currentQuantityKg: 20,
          reservedQuantityKg: 0,
          soldQuantityKg: 0,
        },
        {
          id: lotConcurrencyId,
          lotNumber: `LOTCONC-${suffix}`,
          farmerId: farmerUserId,
          cropId,
          originalQuantityKg: 10,
          currentQuantityKg: 10,
          reservedQuantityKg: 0,
          soldQuantityKg: 0,
        },
      ],
    });

    // 5. Create Listings
    await prisma.lotListing.createMany({
      data: [
        {
          id: listing1Id,
          lotId: lot1Id,
          farmerId: farmerUserId,
          quantityKg: 50,
          pricePerKg: 20.0,
          status: "ACTIVE",
        },
        {
          id: listing2Id,
          lotId: lot2Id,
          farmerId: farmerUserId,
          quantityKg: 40,
          pricePerKg: 15.5,
          status: "ACTIVE",
        },
        {
          id: listingPausedId,
          lotId: lotPausedId,
          farmerId: farmerUserId,
          quantityKg: 20,
          pricePerKg: 10.0,
          status: "PAUSED",
        },
        {
          id: listingExpiredId,
          lotId: lotExpiredId,
          farmerId: farmerUserId,
          quantityKg: 20,
          pricePerKg: 10.0,
          status: "ACTIVE",
          expiresAt: new Date(Date.now() - 3600000), // 1 hour ago
        },
        {
          id: listingConcurrencyId,
          lotId: lotConcurrencyId,
          farmerId: farmerUserId,
          quantityKg: 10,
          pricePerKg: 25.0,
          status: "ACTIVE",
        },
      ],
    });
  });

  afterAll(async () => {
    // Teardown database test entities safely in reverse dependency order
    const userIds = [
      buyerAId,
      buyerBId,
      fpoUserId,
      farmerUserId,
      storageOwnerId,
      transporterId,
      adminUserId,
    ];
    const lotIds = [lot1Id, lot2Id, lotPausedId, lotExpiredId, lotConcurrencyId];
    const listingIds = [
      listing1Id,
      listing2Id,
      listingPausedId,
      listingExpiredId,
      listingConcurrencyId,
    ];

    await prisma.orderItem.deleteMany({
      where: { order: { buyerId: { in: userIds } } },
    });
    await prisma.order.deleteMany({
      where: { buyerId: { in: userIds } },
    });
    await prisma.cartItem.deleteMany({
      where: { cart: { userId: { in: userIds } } },
    });
    await prisma.cart.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.lotListing.deleteMany({
      where: { id: { in: listingIds } },
    });
    await prisma.produceLot.deleteMany({
      where: { id: { in: lotIds } },
    });
    await prisma.crop.deleteMany({
      where: { id: cropId },
    });
    await prisma.user.deleteMany({
      where: { id: { in: userIds } },
    });

    await new Promise<void>((resolve, reject) =>
      testServer.close((err) => (err ? reject(err) : resolve())),
    );
  });

  // ========================================
  // TEST 1 — AUTHENTICATION
  // ========================================
  describe("TEST 1 — Authentication", () => {
    it("rejects unauthenticated GET /api/v1/cart with 401", async () => {
      const res = await request("/api/v1/cart", { method: "GET" });
      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    });

    it("rejects unauthenticated POST /api/v1/cart/items with 401", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        body: { listingId: listing1Id, quantityKg: 5 },
      });
      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    });

    it("rejects unauthenticated POST /api/v1/cart/checkout with 401", async () => {
      const res = await request("/api/v1/cart/checkout", { method: "POST" });
      expect(res.statusCode).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    });
  });

  // ========================================
  // TEST 2 — ROLE AUTHORIZATION
  // ========================================
  describe("TEST 2 — Role Authorization", () => {
    it("allows BUYER role", async () => {
      const res = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("allows FPO role", async () => {
      const res = await request("/api/v1/cart", { method: "GET", token: tokenFpo });
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it("rejects FARMER role with 403", async () => {
      const res = await request("/api/v1/cart", { method: "GET", token: tokenFarmer });
      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("rejects STORAGE_OWNER role with 403", async () => {
      const res = await request("/api/v1/cart", { method: "GET", token: tokenStorageOwner });
      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("rejects TRANSPORTER role with 403", async () => {
      const res = await request("/api/v1/cart", { method: "GET", token: tokenTransporter });
      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("rejects ADMIN role with 403", async () => {
      const res = await request("/api/v1/cart", { method: "GET", token: tokenAdmin });
      expect(res.statusCode).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });
  });

  // ========================================
  // TEST 3 — GET CART
  // ========================================
  describe("TEST 3 — GET Cart", () => {
    it("returns empty cart for new authenticated user with correct shape", async () => {
      const res = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("id");
      expect(res.body.data.items).toEqual([]);
      expect(res.body.data.subtotal).toBe("0");
      expect(res.body.data.total).toBe("0");
    });
  });

  // ========================================
  // TEST 4 — ADD TO CART
  // ========================================
  describe("TEST 4 — Add to Cart", () => {
    it("adds a valid active listing using server price and correct quantity", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listing1Id, quantityKg: 5 },
      });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toHaveLength(1);
      const item = res.body.data.items[0];
      expect(item.listingId).toBe(listing1Id);
      expect(item.quantityKg).toBe("5");
      expect(item.pricePerKg).toBe("20");
      expect(item.itemSubtotal).toBe("100");
      expect(res.body.data.subtotal).toBe("100");
      expect(res.body.data.total).toBe("100");
    });

    it("rejects client-provided fake price via schema strictness", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listing1Id, quantityKg: 5, pricePerKg: 1.0, fakeTotal: 5.0 },
      });

      expect(res.statusCode).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("upserts duplicate listing, maintaining a single item per listing in the cart", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listing1Id, quantityKg: 8 },
      });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toHaveLength(1);
      expect(res.body.data.items[0].quantityKg).toBe("8");
      expect(res.body.data.items[0].itemSubtotal).toBe("160");
      expect(res.body.data.total).toBe("160");
    });
  });

  // ========================================
  // TEST 5 — INVALID CART ITEM
  // ========================================
  describe("TEST 5 — Invalid Cart Item Validation", () => {
    it("rejects nonexistent listing with 404", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: `nonexistent-${suffix}`, quantityKg: 5 },
      });
      expect(res.statusCode).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    });

    it("rejects inactive (PAUSED) listing with 409", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listingPausedId, quantityKg: 5 },
      });
      expect(res.statusCode).toBe(409);
      expect(res.body.error.code).toBe("LISTING_NOT_ACTIVE");
    });

    it("rejects expired listing with 409", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listingExpiredId, quantityKg: 5 },
      });
      expect(res.statusCode).toBe(409);
      expect(res.body.error.code).toBe("LISTING_NOT_ACTIVE");
    });

    it("rejects zero quantity with 422", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listing1Id, quantityKg: 0 },
      });
      expect(res.statusCode).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("rejects negative quantity with 422", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listing1Id, quantityKg: -5 },
      });
      expect(res.statusCode).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("rejects quantity greater than available with 409", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listing1Id, quantityKg: 999999 },
      });
      expect(res.statusCode).toBe(409);
      expect(res.body.error.code).toBe("CART_QUANTITY_UNAVAILABLE");
    });

    it("rejects empty listingId with 422", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: "", quantityKg: 5 },
      });
      expect(res.statusCode).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("rejects malformed JSON body with 400", async () => {
      const res = await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        rawBody: '{"listingId": "broken',
      });
      expect(res.statusCode).toBe(400);
      expect(res.body.error.code).toBe("INVALID_JSON");
    });
  });

  // ========================================
  // TEST 6 — IDOR (Insecure Direct Object Reference)
  // ========================================
  describe("TEST 6 — IDOR & Cross-Account Isolation", () => {
    let userAItemId: string;

    beforeAll(async () => {
      // Setup: Ensure Buyer A has an item in cart
      const resA = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      userAItemId = resA.body.data.items[0]?.id;
      if (!userAItemId) {
        const addRes = await request("/api/v1/cart/items", {
          method: "POST",
          token: tokenBuyerA,
          body: { listingId: listing1Id, quantityKg: 3 },
        });
        userAItemId = addRes.body.data.items[0].id;
      }
    });

    it("User B calling GET /api/v1/cart gets User B's cart, not User A's", async () => {
      const resB = await request("/api/v1/cart", { method: "GET", token: tokenBuyerB });
      expect(resB.statusCode).toBe(200);
      expect(resB.body.data.items).toEqual([]);
    });

    it("User B cannot modify User A's cart item (returns 404)", async () => {
      const res = await request(`/api/v1/cart/items/${userAItemId}`, {
        method: "PATCH",
        token: tokenBuyerB,
        body: { quantityKg: 10 },
      });
      expect(res.statusCode).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");

      // Verify User A's item remains unchanged
      const checkA = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      const item = checkA.body.data.items.find((it: any) => it.id === userAItemId);
      expect(item).toBeDefined();
      expect(item.quantityKg).not.toBe("10");
    });

    it("User B cannot delete User A's cart item (returns 404)", async () => {
      const res = await request(`/api/v1/cart/items/${userAItemId}`, {
        method: "DELETE",
        token: tokenBuyerB,
      });
      expect(res.statusCode).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");

      // Verify User A's item is still present
      const checkA = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      expect(checkA.body.data.items.some((it: any) => it.id === userAItemId)).toBe(true);
    });

    it("User B clearing cart only clears User B's cart, not User A's", async () => {
      const res = await request("/api/v1/cart", { method: "DELETE", token: tokenBuyerB });
      expect(res.statusCode).toBe(200);
      expect(res.body.data.items).toEqual([]);

      // Verify User A's cart items remain intact
      const checkA = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      expect(checkA.body.data.items.length).toBeGreaterThan(0);
    });

    it("User B checkout cannot checkout User A's cart", async () => {
      // User B has empty cart -> 422 CART_EMPTY
      const res = await request("/api/v1/cart/checkout", {
        method: "POST",
        token: tokenBuyerB,
      });
      expect(res.statusCode).toBe(422);
      expect(res.body.error.code).toBe("CART_EMPTY");

      // User A's cart remains intact
      const checkA = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      expect(checkA.body.data.items.length).toBeGreaterThan(0);
    });
  });

  // ========================================
  // TEST 7 — UPDATE QUANTITY
  // ========================================
  describe("TEST 7 — Update Quantity", () => {
    it("updates item quantity, recalculates totals, and preserves Decimal serialization", async () => {
      const getRes = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      const itemId = getRes.body.data.items[0].id;

      const res = await request(`/api/v1/cart/items/${itemId}`, {
        method: "PATCH",
        token: tokenBuyerA,
        body: { quantityKg: 12 },
      });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      const updatedItem = res.body.data.items.find((it: any) => it.id === itemId);
      expect(updatedItem.quantityKg).toBe("12");
      expect(updatedItem.pricePerKg).toBe("20");
      expect(updatedItem.itemSubtotal).toBe("240");
      expect(res.body.data.subtotal).toBe("240");
      expect(res.body.data.total).toBe("240");
    });

    it("rejects updating to invalid quantity (0) with 422", async () => {
      const getRes = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      const itemId = getRes.body.data.items[0].id;

      const res = await request(`/api/v1/cart/items/${itemId}`, {
        method: "PATCH",
        token: tokenBuyerA,
        body: { quantityKg: 0 },
      });

      expect(res.statusCode).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("rejects updating to excessive quantity with 409", async () => {
      const getRes = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      const itemId = getRes.body.data.items[0].id;

      const res = await request(`/api/v1/cart/items/${itemId}`, {
        method: "PATCH",
        token: tokenBuyerA,
        body: { quantityKg: 999999 },
      });

      expect(res.statusCode).toBe(409);
      expect(res.body.error.code).toBe("CART_QUANTITY_UNAVAILABLE");
    });
  });

  // ========================================
  // TEST 8 — REMOVE ITEM
  // ========================================
  describe("TEST 8 — Remove Item", () => {
    it("removes item from cart and recalculates total", async () => {
      const getRes = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      const itemId = getRes.body.data.items[0].id;

      const res = await request(`/api/v1/cart/items/${itemId}`, {
        method: "DELETE",
        token: tokenBuyerA,
      });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items).toEqual([]);
      expect(res.body.data.subtotal).toBe("0");
      expect(res.body.data.total).toBe("0");
    });

    it("returns 404 when trying to remove nonexistent or already removed item", async () => {
      const res = await request(`/api/v1/cart/items/nonexistent-${suffix}`, {
        method: "DELETE",
        token: tokenBuyerA,
      });
      expect(res.statusCode).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    });
  });

  // ========================================
  // TEST 9 — CLEAR CART
  // ========================================
  describe("TEST 9 — Clear Cart", () => {
    it("authenticated owner can clear cart and result remains valid", async () => {
      // Add an item first
      await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listing1Id, quantityKg: 4 },
      });

      const clearRes = await request("/api/v1/cart", {
        method: "DELETE",
        token: tokenBuyerA,
      });

      expect(clearRes.statusCode).toBe(200);
      expect(clearRes.body.success).toBe(true);
      expect(clearRes.body.data.items).toEqual([]);
      expect(clearRes.body.data.total).toBe("0");

      // Clearing an already empty cart is also valid
      const secondClear = await request("/api/v1/cart", {
        method: "DELETE",
        token: tokenBuyerA,
      });
      expect(secondClear.statusCode).toBe(200);
      expect(secondClear.body.data.items).toEqual([]);
    });
  });

  // ========================================
  // TEST 10 — CHECKOUT
  // ========================================
  describe("TEST 10 — Checkout", () => {
    let checkoutOrderId: string | undefined;

    it("successfully checks out: creates Order, decrements listing, increments lot, and clears cart", async () => {
      // 1. Add item to cart: 10 kg from listing 1 (price 20)
      await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listing1Id, quantityKg: 10 },
      });

      const initialListing = await prisma.lotListing.findUniqueOrThrow({
        where: { id: listing1Id },
      });
      const initialLot = await prisma.produceLot.findUniqueOrThrow({ where: { id: lot1Id } });

      // 2. Perform checkout
      const res = await request("/api/v1/cart/checkout", {
        method: "POST",
        token: tokenBuyerA,
      });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("id");
      expect(res.body.data).toHaveProperty("orderNumber");
      expect(res.body.data.subtotal).toBe("200");
      expect(res.body.data.totalAmount).toBe("200");

      checkoutOrderId = res.body.data.id;

      // 3. Verify Order record in database
      const order = await prisma.order.findUnique({
        where: { id: checkoutOrderId },
        include: { items: true },
      });
      expect(order).toBeDefined();
      expect(order?.buyerId).toBe(buyerAId);
      expect(order?.farmerId).toBe(farmerUserId);
      expect(order?.totalAmount.toString()).toBe("200");
      expect(order?.status).toBe("PENDING");
      expect(order?.items).toHaveLength(1);
      const firstItem = order?.items[0];
      expect(firstItem?.lotId).toBe(lot1Id);
      expect(firstItem?.quantityKg.toString()).toBe("10");
      expect(firstItem?.pricePerKg.toString()).toBe("20");
      expect(firstItem?.totalAmount.toString()).toBe("200");

      // 4. Verify listing quantity was decremented
      const updatedListing = await prisma.lotListing.findUniqueOrThrow({
        where: { id: listing1Id },
      });
      expect(updatedListing.quantityKg.toString()).toBe(
        initialListing.quantityKg.minus(10).toString(),
      );

      // 5. Verify ProduceLot sold quantity was incremented
      const updatedLot = await prisma.produceLot.findUniqueOrThrow({ where: { id: lot1Id } });
      expect(updatedLot.soldQuantityKg.toString()).toBe(
        initialLot.soldQuantityKg.plus(10).toString(),
      );

      // 6. Verify cart is cleared
      const cartAfter = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      expect(cartAfter.body.data.items).toEqual([]);
    });

    it("works identically for FPO buyer role", async () => {
      // Add item to FPO cart
      await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenFpo,
        body: { listingId: listing2Id, quantityKg: 5 },
      });

      const res = await request("/api/v1/cart/checkout", {
        method: "POST",
        token: tokenFpo,
      });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalAmount).toBe("77.5"); // 5 * 15.5

      // Cart cleared
      const cartAfter = await request("/api/v1/cart", { method: "GET", token: tokenFpo });
      expect(cartAfter.body.data.items).toEqual([]);
    });
  });

  // ========================================
  // TEST 11 — FAILED CHECKOUT & TRANSACTION ROLLBACK
  // ========================================
  describe("TEST 11 — Failed Checkout & Transaction Rollback", () => {
    it("rolls back all changes and preserves cart when checkout fails due to unavailable lot inventory", async () => {
      // 1. Add item: 5 kg of listing 1
      await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listing1Id, quantityKg: 5 },
      });

      const listingBefore = await prisma.lotListing.findUniqueOrThrow({
        where: { id: listing1Id },
      });
      const lotBefore = await prisma.produceLot.findUniqueOrThrow({ where: { id: lot1Id } });
      const orderCountBefore = await prisma.order.count({ where: { buyerId: buyerAId } });

      // Artificially deplete produceLot so checkout validation fails (sold + reserved > current - requested)
      // Set soldQuantityKg = 100 so available is 0
      await prisma.produceLot.update({
        where: { id: lot1Id },
        data: { soldQuantityKg: 100 },
      });

      // 2. Attempt checkout -> must fail with 409
      const res = await request("/api/v1/cart/checkout", {
        method: "POST",
        token: tokenBuyerA,
      });

      expect(res.statusCode).toBe(409);
      expect(res.body.error.code).toBe("CART_QUANTITY_UNAVAILABLE");

      // 3. Verify Rollback: Order was NOT created
      const orderCountAfter = await prisma.order.count({ where: { buyerId: buyerAId } });
      expect(orderCountAfter).toBe(orderCountBefore);

      // 4. Listing quantity was NOT decremented
      const listingAfter = await prisma.lotListing.findUniqueOrThrow({ where: { id: listing1Id } });
      expect(listingAfter.quantityKg.toString()).toBe(listingBefore.quantityKg.toString());

      // 5. Restore lot soldQuantityKg back to previous
      await prisma.produceLot.update({
        where: { id: lot1Id },
        data: { soldQuantityKg: lotBefore.soldQuantityKg },
      });

      // 6. Cart items remain intact!
      const cartAfter = await request("/api/v1/cart", { method: "GET", token: tokenBuyerA });
      expect(cartAfter.body.data.items).toHaveLength(1);
      expect(cartAfter.body.data.items[0].quantityKg).toBe("5");

      // Clean up cart for subsequent tests
      await request("/api/v1/cart", { method: "DELETE", token: tokenBuyerA });
    });
  });

  // ========================================
  // TEST 12 — FINANCIAL INTEGRITY
  // ========================================
  describe("TEST 12 — Financial Integrity", () => {
    it("disregards client-injected amounts; order total strictly derives from server listing price", async () => {
      // Add item to cart
      await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listing1Id, quantityKg: 4 },
      });

      // Attempt checkout sending fake client body: { totalAmount: 1, subtotal: 1 }
      const res = await request("/api/v1/cart/checkout", {
        method: "POST",
        token: tokenBuyerA,
        body: { totalAmount: "1.00", subtotal: "1.00", pricePerKg: "0.10" },
      });

      expect(res.statusCode).toBe(201);
      // 4 kg * 20.00 = 80 (not client 1.00)
      expect(res.body.data.totalAmount).toBe("80");
      expect(res.body.data.subtotal).toBe("80");

      const createdOrder = await prisma.order.findUniqueOrThrow({
        where: { id: res.body.data.id },
      });
      expect(createdOrder.totalAmount.toString()).toBe("80");
    });
  });

  // ========================================
  // TEST 13 — CONCURRENCY / OVERSALE
  // ========================================
  describe("TEST 13 — Concurrency & Oversale Prevention", () => {
    it("prevents overselling when two users concurrently checkout the same remaining inventory", async () => {
      // listingConcurrencyId has exactly 10 kg available.
      // Buyer A adds 7 kg
      await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerA,
        body: { listingId: listingConcurrencyId, quantityKg: 7 },
      });

      // Buyer B adds 7 kg
      await request("/api/v1/cart/items", {
        method: "POST",
        token: tokenBuyerB,
        body: { listingId: listingConcurrencyId, quantityKg: 7 },
      });

      // Fire concurrent checkouts
      const [resA, resB] = await Promise.all([
        request("/api/v1/cart/checkout", { method: "POST", token: tokenBuyerA }),
        request("/api/v1/cart/checkout", { method: "POST", token: tokenBuyerB }),
      ]);

      const statuses = [resA.statusCode, resB.statusCode].sort();
      // Exactly one succeeds (201) and one fails (409)
      expect(statuses).toEqual([201, 409]);

      const successRes = resA.statusCode === 201 ? resA : resB;
      const failedRes = resA.statusCode === 409 ? resA : resB;

      expect(successRes.body.success).toBe(true);
      expect(failedRes.body.error.code).toBe("CART_QUANTITY_UNAVAILABLE");

      // Verify database state: inventory was decremented by exactly 7, leaving 3 kg (never negative)
      const listing = await prisma.lotListing.findUniqueOrThrow({
        where: { id: listingConcurrencyId },
      });
      expect(listing.quantityKg.toString()).toBe("3");

      const lot = await prisma.produceLot.findUniqueOrThrow({ where: { id: lotConcurrencyId } });
      expect(lot.soldQuantityKg.toString()).toBe("7");

      // Buyer whose checkout failed still has their cart intact
      const failedUserToken = resA.statusCode === 409 ? tokenBuyerA : tokenBuyerB;
      const failedCart = await request("/api/v1/cart", { method: "GET", token: failedUserToken });
      expect(failedCart.body.data.items).toHaveLength(1);

      // Clean up remaining cart
      await request("/api/v1/cart", { method: "DELETE", token: failedUserToken });
    });
  });
});
