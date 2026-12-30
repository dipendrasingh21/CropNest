import { type Server } from "node:http";
import { request as httpRequest } from "node:http";
import { app } from "../src/app";
import { getAllowedOrigins } from "../src/config/env";

type HttpResponse = {
  statusCode: number;
  headers: Record<string, string | string[] | undefined>;
  body: string;
};

function request(
  path: string,
  options: { origin?: string; body?: string } = {},
): Promise<HttpResponse> {
  return new Promise((resolve, reject) => {
    const serverAddress = testServer.address();
    if (!serverAddress || typeof serverAddress === "string") {
      reject(new Error("Test server is not listening"));
      return;
    }

    const request = httpRequest(
      {
        host: "127.0.0.1",
        port: serverAddress.port,
        path,
        method: options.body ? "POST" : "GET",
        headers: {
          ...(options.origin ? { Origin: options.origin } : {}),
          ...(options.body
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(options.body),
              }
            : {}),
        },
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () => {
          resolve({
            statusCode: response.statusCode ?? 0,
            headers: response.headers,
            body: Buffer.concat(chunks).toString("utf8"),
          });
        });
      },
    );

    request.on("error", reject);
    if (options.body) {
      request.write(options.body);
    }
    request.end();
  });
}

let testServer: Server;

beforeAll(async () => {
  testServer = app.listen(0);
  await new Promise<void>((resolve) => testServer.once("listening", resolve));
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    testServer.close((error) => (error ? reject(error) : resolve())),
  );
});

describe("API security hardening", () => {
  it("returns Helmet headers and allows the configured web-admin origin", async () => {
    const response = await request("/api/v1/auth/me", { origin: "http://localhost:5173" });

    expect(response.statusCode).toBe(401);
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
  });

  it("returns comprehensive Helmet security headers", async () => {
    const response = await request("/health");

    expect(response.statusCode).toBe(200);
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-dns-prefetch-control"]).toBeDefined();
    expect(response.headers["x-frame-options"]).toBeDefined();
    expect(response.headers["x-download-options"]).toBeDefined();
    expect(response.headers["x-xss-protection"]).toBeDefined();
  });

  it("rejects an unconfigured CORS origin without a permissive header", async () => {
    const response = await request("/api/v1/auth/me", { origin: "https://attacker.example" });

    expect(response.statusCode).toBe(403);
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("fails closed for missing or wildcard production CORS configuration", () => {
    expect(() => getAllowedOrigins("production", undefined)).toThrow("CORS_ORIGIN");
    expect(() => getAllowedOrigins("production", "*")).toThrow("must not contain");
    expect(getAllowedOrigins("production", "https://admin.example.com")).toEqual([
      "https://admin.example.com",
    ]);
  });

  it("allows comma-separated origins for production", () => {
    const origins = getAllowedOrigins(
      "production",
      "https://admin.example.com,https://app.example.com",
    );
    expect(origins).toEqual(["https://admin.example.com", "https://app.example.com"]);
  });

  it("limits repeated authentication attempts while allowing normal requests", async () => {
    const firstResponse = await request("/api/v1/auth/login", {
      body: JSON.stringify({}),
    });
    expect(firstResponse.statusCode).toBe(422);

    for (let attempt = 1; attempt < 20; attempt += 1) {
      await request("/api/v1/auth/login", { body: JSON.stringify({}) });
    }

    const limitedResponse = await request("/api/v1/auth/login", {
      body: JSON.stringify({}),
    });
    expect(limitedResponse.statusCode).toBe(429);
    expect(limitedResponse.body).toContain("RATE_LIMIT_EXCEEDED");
  });

  it("does not expose internal details for malformed JSON", async () => {
    const response = await request("/api/v1/auth/login", { body: '{"secret":' });

    expect(response.statusCode).toBe(400);
    expect(response.body).toContain("INVALID_JSON");
    expect(response.body).not.toMatch(/stack|node_modules|password|JWT_SECRET/i);
  });

  it("handles multiple origins in CORS configuration", () => {
    const origins = getAllowedOrigins(
      "development",
      "http://localhost:3000,http://localhost:5173,http://127.0.0.1:5173",
    );
    expect(origins).toEqual([
      "http://localhost:3000",
      "http://localhost:5173",
      "http://127.0.0.1:5173",
    ]);
    expect(getAllowedOrigins("development", undefined)).toEqual([
      "http://localhost:5173",
      "http://localhost:5174",
    ]);
    expect(getAllowedOrigins("development", "http://localhost:5173")).toEqual([
      "http://localhost:5173",
    ]);
    expect(getAllowedOrigins("production", "https://app.example.com")).not.toContain(
      "http://localhost:19006",
    );
  });
});
