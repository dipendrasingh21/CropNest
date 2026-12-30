import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { MarketPriceConfigDto, MarketPriceSource } from "@scs/shared-types";
import { AppError } from "../../common/errors";
import { prisma } from "../../lib/prisma";
import {
  marketPriceRepository,
  type MarketPriceObservationUpsert,
} from "./market-price.repository";

interface NormalizedMarketPriceRecord {
  cropSlug: string;
  cropName?: string | null;
  varietyName?: string | null;
  marketName: string;
  district?: string | null;
  state?: string | null;
  minimumPrice?: number | string | null;
  maximumPrice?: number | string | null;
  modalPrice?: number | string | null;
  unit?: string | null;
  unexpectedFields?: string[];
  priceDate: string;
}

export interface MarketPriceProviderPage {
  records: NormalizedMarketPriceRecord[];
  totalRecords: number | null;
}

export interface MarketPriceSyncPageResult {
  offset: number;
  pageSize: number;
  signature: string;
  rowsReceived: number;
  rowsValidated: number;
  rowsPersisted: number;
  rowsInserted: number;
  rowsUpdated: number;
  rowsRejected: number;
  rowsUnmatched: number;
  newCropsCreated: number;
  newVarietiesCreated: number;
  newMandisAdded: number;
  totalRecords: number | null;
  hasMore: boolean;
}

const DEFAULT_AGMARKNET_URL =
  "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070";
const DEFAULT_AGMARKNET_PAGE_SIZE = 500;
const HARD_MAX_AGMARKNET_PAGE_SIZE = 500;
const DEFAULT_MAX_AGMARKNET_PAGES = 200;
const HARD_MAX_AGMARKNET_PAGES = 2_000;
const MAX_RETRY_AFTER_MS = 5 * 60 * 1000;

// Canonical crop alias map. Keys are compact keys (lowercase, alphanumeric
// only) so regional spellings resolve to a single canonical crop slug. Only
// explicit, verified aliases are used - never fuzzy substring matching - so
// distinct commodities can never merge into one master record.
const AGMARKNET_CROP_ALIASES: Record<string, string> = {
  potato: "potato",
  aaloo: "potato",
  aalu: "potato",
  aloo: "potato",
  batata: "potato",
  tomato: "tomato",
  tamatar: "tomato",
  onion: "onion",
  pyaaz: "onion",
  pyaz: "onion",
  kanda: "onion",
  wheat: "wheat",
  gehun: "wheat",
  kanak: "wheat",
  rice: "rice",
  chawal: "rice",
  dhan: "rice",
  paddy: "rice",
  maize: "maize",
  makka: "maize",
  corn: "maize",
  mustard: "mustard",
  sarson: "mustard",
  rai: "mustard",
  sugarcane: "sugarcane",
  ganna: "sugarcane",
  pea: "pea",
  matar: "pea",
  cauliflower: "cauliflower",
  gobhi: "cauliflower",
  phoolgobhi: "cauliflower",
};

// Provenance tag written on every master record this pipeline auto-creates.
const AUTO_RESOLVE_SOURCE = "AGMARKNET_AUTO";
// Warn when a single sync auto-creates more crops than this. A high count is
// usually a sign the AGMARKNET commodity mapping needs attention.
export const NEW_CROP_WARNING_THRESHOLD = 50;

function getBoundedEnvironmentInteger(name: string, fallback: number, maximum: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw new AppError(`${name} must be an integer between 1 and ${maximum}`, {
      code: "INVALID_MARKET_PRICE_SYNC_CONFIGURATION",
      statusCode: 500,
    });
  }
  return value;
}

export function getMarketPriceSyncLimits() {
  return {
    pageSize: getBoundedEnvironmentInteger(
      "AGMARKNET_SYNC_PAGE_SIZE",
      DEFAULT_AGMARKNET_PAGE_SIZE,
      HARD_MAX_AGMARKNET_PAGE_SIZE,
    ),
    maxPages: getBoundedEnvironmentInteger(
      "MARKET_PRICE_SYNC_MAX_PAGES",
      DEFAULT_MAX_AGMARKNET_PAGES,
      HARD_MAX_AGMARKNET_PAGES,
    ),
  };
}

function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

// Strict normalization used for equality lookups: lowercased, accent-stripped,
// punctuation-free. Two different raw strings map to the same key only when
// they are genuinely the same name.
function normalizeKey(value: string): string {
  return collapseWhitespace(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Compact (space-free) key used for alias lookups and redundancy checks.
function compactKey(value: string): string {
  return normalizeKey(value).replace(/\s+/g, "");
}

function toTitleCase(value: string): string {
  const collapsed = collapseWhitespace(value);
  if (!collapsed) return "";
  return collapsed
    .toLocaleLowerCase()
    .split(" ")
    .map((word) => (word ? word.charAt(0).toLocaleUpperCase() + word.slice(1) : word))
    .join(" ");
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

interface PlannedCrop {
  slug: string;
  name: string;
}

// Resolves an AGMARKNET commodity to a canonical crop slug after alias mapping
// and normalization. Unknown commodities keep their own slug (created lazily on
// the first unmatched sync) with no fuzzy substring matching.
function planCrop(commodity: string): PlannedCrop {
  const aliasSlug = AGMARKNET_CROP_ALIASES[compactKey(commodity)];
  const slug = aliasSlug ?? slugify(commodity);
  return { slug, name: toTitleCase(slug.replace(/-/g, " ")) };
}

interface PlannedVariety {
  cropSlug: string;
  name: string;
  nameKey: string;
}

interface PlannedMandi {
  identity: string;
  name: string;
  district: string;
  state: string;
  nameKey: string;
  districtKey: string;
  stateKey: string;
}

// Normalizes a market into a (Name + District + State) identity so identically
// named markets in different regions remain distinct master records.
function planMandi(
  marketName: string,
  district?: string | null,
  state?: string | null,
): PlannedMandi {
  const name = collapseWhitespace(marketName);
  const districtName = collapseWhitespace(district ?? "");
  const stateName = collapseWhitespace(state ?? "");
  const nameKey = normalizeKey(name);
  const districtKey = normalizeKey(districtName);
  const stateKey = normalizeKey(stateName);
  return {
    identity: `${nameKey}\u0000${districtKey}\u0000${stateKey}`,
    name,
    district: districtName,
    state: stateName,
    nameKey,
    districtKey,
    stateKey,
  };
}

function normalizeProviderDate(value: unknown): string {
  const raw = String(value ?? "");
  const dayFirst = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(raw);
  if (dayFirst) {
    const day = dayFirst[1] ?? "";
    const month = dayFirst[2] ?? "";
    const year = dayFirst[3] ?? "";
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T00:00:00.000Z`;
  }
  return raw;
}

function getFeedRecords(
  payload: unknown,
  source: MarketPriceSource,
): NormalizedMarketPriceRecord[] {
  const records = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object" && "records" in payload
      ? (payload as { records: unknown }).records
      : undefined;
  if (!Array.isArray(records)) {
    throw new AppError("Market price provider response must contain a records array", {
      code: "INVALID_MARKET_PRICE_FEED",
      statusCode: 502,
    });
  }
  if (source !== "AGMARKNET") return records as NormalizedMarketPriceRecord[];
  const knownFields = new Set([
    "cropSlug",
    "commodity",
    "varietyName",
    "variety_name",
    "variety",
    "marketName",
    "market",
    "district",
    "state",
    "minimumPrice",
    "min_price",
    "maximumPrice",
    "max_price",
    "modalPrice",
    "modal_price",
    "priceDate",
    "arrival_date",
    "unit",
    "price_unit",
    "price_unit_name",
  ]);
  return records.map((record: unknown) => {
    if (!record || typeof record !== "object") return record as NormalizedMarketPriceRecord;
    const row = record as Record<string, unknown>;
    const commodity = row.cropSlug ?? row.commodity;
    const plannedCrop =
      typeof commodity === "string" && commodity.trim().length > 0 ? planCrop(commodity) : null;
    return {
      unexpectedFields: Object.keys(row).filter((key) => !knownFields.has(key)),
      cropSlug: plannedCrop?.slug ?? "",
      cropName: plannedCrop?.name ?? null,
      varietyName:
        typeof (row.varietyName ?? row.variety_name ?? row.variety) === "string"
          ? String(row.varietyName ?? row.variety_name ?? row.variety).trim() || null
          : null,
      marketName: String(row.marketName ?? row.market ?? ""),
      district: typeof row.district === "string" ? row.district : null,
      state: typeof row.state === "string" ? row.state : null,
      minimumPrice: (row.minimumPrice ?? row.min_price) as number | string | null | undefined,
      maximumPrice: (row.maximumPrice ?? row.max_price) as number | string | null | undefined,
      modalPrice: (row.modalPrice ?? row.modal_price) as number | string | null | undefined,
      unit:
        typeof (row.unit ?? row.price_unit ?? row.price_unit_name) === "string"
          ? String(row.unit ?? row.price_unit ?? row.price_unit_name).trim()
          : null,
      priceDate: normalizeProviderDate(row.priceDate ?? row.arrival_date),
    };
  });
}

function getFeedPage(payload: unknown, source: MarketPriceSource): MarketPriceProviderPage {
  const records = getFeedRecords(payload, source);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { records, totalRecords: null };
  }
  const total = (payload as Record<string, unknown>).total;
  const parsedTotal =
    typeof total === "number"
      ? total
      : typeof total === "string" && /^\d+$/.test(total)
        ? Number(total)
        : null;
  return {
    records,
    totalRecords:
      parsedTotal !== null && Number.isSafeInteger(parsedTotal) && parsedTotal >= 0
        ? parsedTotal
        : null,
  };
}

function parsePrice(value: unknown, field: string): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 1_000_000) {
    throw new AppError(`Market price provider returned an invalid ${field}`, {
      code: "INVALID_MARKET_PRICE_FEED",
      statusCode: 502,
    });
  }
  return parsed;
}

function validateRecord(record: NormalizedMarketPriceRecord): NormalizedMarketPriceRecord {
  if (
    !record ||
    typeof record.cropSlug !== "string" ||
    typeof record.marketName !== "string" ||
    typeof record.priceDate !== "string" ||
    record.cropSlug.trim().length === 0 ||
    record.marketName.trim().length === 0
  ) {
    throw new AppError(
      "Market price provider returned a record without cropSlug, marketName, or priceDate",
      {
        code: "INVALID_MARKET_PRICE_FEED",
        statusCode: 502,
      },
    );
  }
  if (record.unit && !/^(?:(?:rs\.?|inr)\s*(?:\/|per)\s*)?(?:qtl|quintal)s?$/i.test(record.unit)) {
    throw new AppError("Market price provider returned an unsupported price unit", {
      code: "INVALID_MARKET_PRICE_UNIT",
      statusCode: 502,
    });
  }
  const prices = [
    parsePrice(record.minimumPrice, "minimumPrice"),
    parsePrice(record.maximumPrice, "maximumPrice"),
    parsePrice(record.modalPrice, "modalPrice"),
  ];
  if (prices.every((price) => price === null)) {
    throw new AppError("Market price provider record must include at least one price", {
      code: "INVALID_MARKET_PRICE_FEED",
      statusCode: 502,
    });
  }
  if (prices[0] !== null && prices[1] !== null && prices[0]! > prices[1]!) {
    throw new AppError("Market price provider minimumPrice exceeds maximumPrice", {
      code: "INVALID_MARKET_PRICE_FEED",
      statusCode: 502,
    });
  }
  if (
    prices[2] !== null &&
    ((prices[0] !== null && prices[2]! < prices[0]!) ||
      (prices[1] !== null && prices[2]! > prices[1]!))
  ) {
    throw new AppError("Market price provider modalPrice is outside the min/max range", {
      code: "INVALID_MARKET_PRICE_FEED",
      statusCode: 502,
    });
  }
  const parsedDate = new Date(record.priceDate);
  const isoDate = /^(\d{4})-(\d{2})-(\d{2})/.exec(record.priceDate);
  const invalidCalendarDate =
    !!isoDate &&
    (parsedDate.getUTCFullYear() !== Number(isoDate[1]) ||
      parsedDate.getUTCMonth() + 1 !== Number(isoDate[2]) ||
      parsedDate.getUTCDate() !== Number(isoDate[3]));
  if (Number.isNaN(parsedDate.getTime()) || invalidCalendarDate) {
    throw new AppError("Market price provider returned an invalid priceDate", {
      code: "INVALID_MARKET_PRICE_FEED",
      statusCode: 502,
    });
  }
  return record;
}

function getRetryAfterMs(value: string | null): number | null {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;
  const retryAt = Date.parse(value);
  return Number.isFinite(retryAt) ? Math.max(0, retryAt - Date.now()) : null;
}

function redactProviderUrl(url: URL): string {
  const redacted = new URL(url);
  for (const key of redacted.searchParams.keys()) {
    if (/api[-_]?key|token|secret|password|credential/i.test(key)) {
      redacted.searchParams.set(key, "[REDACTED]");
    }
  }
  return redacted.toString();
}

async function fetchProviderRecords(
  config: MarketPriceConfigDto,
  offset = 0,
  pageSize = getMarketPriceSyncLimits().pageSize,
): Promise<MarketPriceProviderPage> {
  const customProviderUrl = config.customProviderUrl?.trim();
  const configuredBaseUrl =
    customProviderUrl ||
    config.baseUrl?.trim() ||
    (config.source === "AGMARKNET" ? DEFAULT_AGMARKNET_URL : undefined);
  if (!configuredBaseUrl) {
    throw new AppError("Configure a provider API URL before enabling external market price sync", {
      code: "MARKET_PRICE_PROVIDER_NOT_CONFIGURED",
      statusCode: 503,
    });
  }
  let url: URL;
  try {
    url = new URL(configuredBaseUrl);
  } catch {
    throw new AppError("Provider URL is invalid", {
      code: "INVALID_MARKET_PRICE_PROVIDER_URL",
      statusCode: 422,
    });
  }
  const host = url.hostname.toLowerCase();
  const isAgmarknetHost = host === "api.data.gov.in" || host === "data.gov.in";
  const isEnamHost = host === "enam.gov.in" || host.endsWith(".enam.gov.in");
  const isTrustedProviderHost =
    (config.source === "AGMARKNET" && isAgmarknetHost) || (config.source === "ENAM" && isEnamHost);
  if (
    url.protocol !== "https:" ||
    url.username.length > 0 ||
    url.password.length > 0 ||
    (url.port !== "" && url.port !== "443") ||
    !isTrustedProviderHost
  ) {
    throw new AppError(
      "Provider URL must use HTTPS and match the selected trusted provider domain and port. Government credentials cannot be sent to a custom proxy.",
      {
        code: "INVALID_MARKET_PRICE_PROVIDER_URL",
        statusCode: 422,
      },
    );
  }
  const apiKey =
    config.source === "AGMARKNET"
      ? process.env.AGMARKNET_API_KEY?.trim()
      : process.env.ENAM_API_KEY?.trim();
  if (config.source === "AGMARKNET" && (!apiKey || !/^[A-Za-z0-9_-]{20,}$/.test(apiKey))) {
    throw new AppError("AGMARKNET_API_KEY is required for Agmarknet", {
      code: "MARKET_PRICE_PROVIDER_NOT_CONFIGURED",
      statusCode: 503,
    });
  }
  if (config.source === "AGMARKNET") {
    url.searchParams.set("api-key", apiKey!);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", String(pageSize));
    url.searchParams.set("offset", String(offset));
  }
  const requestUrl = new URL(url);
  if (config.source === "AGMARKNET") requestUrl.searchParams.set("api-key", "[REDACTED]");
  const requestHeaders = {
    Accept: "application/json",
    ...(apiKey && config.source !== "AGMARKNET" ? { Authorization: "[REDACTED]" } : {}),
  };
  console.info("[MarketPriceSync] Provider request", {
    source: config.source,
    url: redactProviderUrl(requestUrl),
    headers: requestHeaders,
  });
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    const baseDelay = 250 * 2 ** attempt;
    let retryDelayMs = Math.round(baseDelay * (0.5 + Math.random()));
    try {
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          ...(apiKey && config.source !== "AGMARKNET" ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        signal: controller.signal,
        redirect: "error",
      });
      console.info("[MarketPriceSync] Provider response", {
        source: config.source,
        attempt: attempt + 1,
        status: response.status,
        ok: response.ok,
      });
      if (!response.ok) {
        console.error("[MarketPriceSync] Provider returned an HTTP error", {
          source: config.source,
          attempt: attempt + 1,
          status: response.status,
          url: redactProviderUrl(requestUrl),
        });
        const retryable = response.status === 429 || response.status >= 500;
        if (!retryable || attempt === 2) {
          const failureCategory =
            response.status === 401
              ? "AUTHENTICATION_REQUIRED"
              : response.status === 403
                ? "ACCESS_DENIED"
                : response.status === 404
                  ? "RESOURCE_NOT_FOUND"
                  : response.status === 429
                    ? "RATE_LIMITED"
                    : response.status >= 500
                      ? "PROVIDER_UNAVAILABLE"
                      : "REQUEST_REJECTED";
          const message =
            response.status === 403
              ? "Provider denied access (HTTP 403). The response does not distinguish an invalid key, resource permission, origin/IP restriction, or gateway policy; verify those with the provider."
              : response.status === 401
                ? "Provider requires valid authentication (HTTP 401). Verify the configured credential."
                : response.status === 404
                  ? "Configured provider resource was not found (HTTP 404). Verify the resource URL."
                  : response.status === 429
                    ? "Market price provider rate limit exceeded (HTTP 429)."
                    : `Market price provider returned HTTP ${response.status}`;
          throw new AppError(message, {
            code: `MARKET_PRICE_PROVIDER_${failureCategory}`,
            statusCode: 502,
            details: {
              providerStatus: response.status,
              providerFailureCategory: failureCategory,
            },
          });
        }
        if (response.status === 429) {
          const retryAfterMs = getRetryAfterMs(response.headers.get("Retry-After"));
          if (retryAfterMs !== null && retryAfterMs > MAX_RETRY_AFTER_MS) {
            throw new AppError(
              "Market price provider rate limit exceeds the supported retry window",
              {
                code: "MARKET_PRICE_RATE_LIMITED",
                statusCode: 503,
                details: { retryAfterMs },
              },
            );
          }
          if (retryAfterMs !== null) retryDelayMs = Math.max(retryDelayMs, retryAfterMs);
        }
      } else {
        return getFeedPage(await response.json(), config.source);
      }
    } catch (error) {
      if (error instanceof AppError) {
        if (error.code === "MARKET_PRICE_RATE_LIMITED") throw error;
        const providerStatus =
          typeof error.details === "object" &&
          error.details !== null &&
          "providerStatus" in error.details
            ? Number((error.details as { providerStatus?: unknown }).providerStatus)
            : undefined;
        if (
          attempt === 2 ||
          (providerStatus !== undefined && providerStatus < 500 && providerStatus !== 429)
        ) {
          throw error;
        }
      } else if (error instanceof Error && error.name === "AbortError") {
        console.error("[MarketPriceSync] Provider request timed out", {
          source: config.source,
          attempt: attempt + 1,
          timeoutSeconds: 30,
          url: redactProviderUrl(requestUrl),
        });
        if (attempt === 2) {
          throw new AppError(
            "Sync timed out after 30s. Try again or check your internet connection.",
            {
              code: "MARKET_PRICE_PROVIDER_TIMEOUT",
              statusCode: 504,
            },
          );
        }
      } else {
        console.error("[MarketPriceSync] Provider network or TLS request failed", {
          source: config.source,
          attempt: attempt + 1,
          url: redactProviderUrl(requestUrl),
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        if (attempt === 2) {
          throw new AppError("Market price provider request failed after 3 attempts", {
            code: "MARKET_PRICE_PROVIDER_ERROR",
            statusCode: 504,
          });
        }
      }
    } finally {
      clearTimeout(timeout);
    }
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
  }
  throw new AppError("Market price provider request failed after 3 attempts", {
    code: "MARKET_PRICE_PROVIDER_ERROR",
    statusCode: 504,
  });
}

function safeQuarantineRecord(value: unknown): Prisma.InputJsonValue {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { value: String(value ?? "").slice(0, 200) };
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([key]) => !/api[-_]?key|token|secret|password|credential/i.test(key))
    .slice(0, 30)
    .map(([key, item]) => [
      key.slice(0, 100),
      typeof item === "string"
        ? item.slice(0, 500)
        : typeof item === "number" || typeof item === "boolean" || item === null
          ? item
          : String(item).slice(0, 200),
    ]);
  return Object.fromEntries(entries) as Prisma.InputJsonObject;
}

export interface ProcessSyncPageOptions {
  offset: number;
  pageSize: number;
  maxPages: number;
  jobId?: string;
  workerId?: string;
  previousPageSignatures?: string[];
  previousStateCoverage?: string[];
  previousDistrictCoverage?: string[];
  // Cumulative crops auto-created earlier in this job, so the >50 warning can
  // fire even when a spike is spread across several pages.
  previousNewCropsCreated?: number;
}

async function processSyncPage(
  config: MarketPriceConfigDto,
  options: ProcessSyncPageOptions,
): Promise<MarketPriceSyncPageResult> {
  const providerPage = await fetchProviderRecords(config, options.offset, options.pageSize);
  const receivedRecords = providerPage.records;
  const unexpectedFields = [
    ...new Set(receivedRecords.flatMap((record) => record.unexpectedFields ?? [])),
  ];
  if (unexpectedFields.length > 0) {
    console.warn("[MarketPriceSync] Provider page contained unmapped fields", {
      source: config.source,
      offset: options.offset,
      fieldNames: unexpectedFields.slice(0, 50),
    });
  }
  const signature = createHash("sha256").update(JSON.stringify(receivedRecords)).digest("hex");
  if (receivedRecords.length > 0 && options.previousPageSignatures?.includes(signature)) {
    throw new AppError("Market price provider repeated a page; synchronization stopped", {
      code: "MARKET_PRICE_PROVIDER_REPEATED_PAGE",
      statusCode: 502,
      details: { offset: options.offset },
    });
  }

  const validRecords: Array<{ record: NormalizedMarketPriceRecord; recordIndex: number }> = [];
  const quarantined: Array<{
    recordIndex: number;
    errorCode: string;
    summary: string;
    record: Prisma.InputJsonValue;
  }> = [];
  for (const [index, rawRecord] of receivedRecords.entries()) {
    try {
      validRecords.push({ record: validateRecord(rawRecord), recordIndex: index });
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      quarantined.push({
        recordIndex: index,
        errorCode: error.code,
        summary: error.message.slice(0, 500),
        record: safeQuarantineRecord(rawRecord),
      });
    }
  }

  const pageWork = async (db: Prisma.TransactionClient | typeof prisma) => {
    let rowsUnmatched = 0;
    const observations: MarketPriceObservationUpsert[] = [];

    // ---- Pass 1: collect the unique master data this page needs. ----
    const plannedCrops = new Map<string, PlannedCrop>();
    for (const { record } of validRecords) {
      if (plannedCrops.has(record.cropSlug)) continue;
      plannedCrops.set(record.cropSlug, {
        slug: record.cropSlug,
        name: record.cropName?.trim() || toTitleCase(record.cropSlug.replace(/-/g, " ")),
      });
    }

    const plannedVarieties = new Map<string, PlannedVariety>();
    for (const { record } of validRecords) {
      const rawVariety = record.varietyName?.trim();
      if (!rawVariety) continue;
      // A variety identical to the commodity is redundant (e.g. commodity
      // "Potato" + variety "Potato"). Skip it instead of duplicating the crop
      // as its own variety.
      if (planCrop(rawVariety).slug === record.cropSlug) continue;
      const nameKey = normalizeKey(rawVariety);
      if (!nameKey) continue;
      const key = `${record.cropSlug}\u0000${nameKey}`;
      if (plannedVarieties.has(key)) continue;
      plannedVarieties.set(key, {
        cropSlug: record.cropSlug,
        name: toTitleCase(rawVariety),
        nameKey,
      });
    }

    const plannedMandis = new Map<string, PlannedMandi>();
    for (const { record } of validRecords) {
      const planned = planMandi(record.marketName, record.district, record.state);
      if (!planned.nameKey || plannedMandis.has(planned.identity)) continue;
      plannedMandis.set(planned.identity, planned);
    }

    // ---- Pass 2: resolve existing master rows, then bulk-create the rest. ----
    const requestedSlugs = [...plannedCrops.keys()];
    const existingCrops = requestedSlugs.length
      ? await db.crop.findMany({
          where: { slug: { in: requestedSlugs } },
          select: { id: true, slug: true },
        })
      : [];
    const cropBySlug = new Map(existingCrops.map((crop) => [crop.slug, crop]));
    const missingCrops = [...plannedCrops.values()].filter((crop) => !cropBySlug.has(crop.slug));
    let newCropsCreated = 0;
    if (missingCrops.length > 0) {
      // createMany + skipDuplicates keeps this safe if another page/worker raced
      // us to the same slug. Existing rows are never touched.
      const created = await db.crop.createMany({
        data: missingCrops.map((crop) => ({
          name: crop.name,
          slug: crop.slug,
          isActive: true,
          source: AUTO_RESOLVE_SOURCE,
          isAutoGenerated: true,
        })),
        skipDuplicates: true,
      });
      newCropsCreated = created.count;
      console.info("[MarketPriceSync] New Crop Created", {
        count: created.count,
        crops: missingCrops.slice(0, 20).map((crop) => crop.name),
      });
      const refetched = await db.crop.findMany({
        where: { slug: { in: missingCrops.map((crop) => crop.slug) } },
        select: { id: true, slug: true },
      });
      for (const crop of refetched) cropBySlug.set(crop.slug, crop);
    }

    const desiredVarieties = [...plannedVarieties.values()].flatMap((variety) => {
      const crop = cropBySlug.get(variety.cropSlug);
      return crop ? [{ ...variety, cropId: crop.id }] : [];
    });
    const varietyCropIds = [...new Set(desiredVarieties.map((variety) => variety.cropId))];
    const existingVarieties = varietyCropIds.length
      ? await db.cropVariety.findMany({
          where: { cropId: { in: varietyCropIds } },
          select: { id: true, cropId: true, name: true },
        })
      : [];
    const varietyByKey = new Map(
      existingVarieties.map((variety) => [
        `${variety.cropId}\u0000${normalizeKey(variety.name)}`,
        variety,
      ]),
    );
    const missingVarieties = desiredVarieties.filter(
      (variety) => !varietyByKey.has(`${variety.cropId}\u0000${variety.nameKey}`),
    );
    let newVarietiesCreated = 0;
    if (missingVarieties.length > 0) {
      const created = await db.cropVariety.createMany({
        data: missingVarieties.map((variety) => ({
          cropId: variety.cropId,
          name: variety.name,
          isActive: true,
          source: AUTO_RESOLVE_SOURCE,
          isAutoGenerated: true,
        })),
        skipDuplicates: true,
      });
      newVarietiesCreated = created.count;
      console.info("[MarketPriceSync] New Variety Created", { count: created.count });
      const refetched = await db.cropVariety.findMany({
        where: { cropId: { in: varietyCropIds } },
        select: { id: true, cropId: true, name: true },
      });
      for (const variety of refetched) {
        varietyByKey.set(`${variety.cropId}\u0000${normalizeKey(variety.name)}`, variety);
      }
    }

    const plannedMandiList = [...plannedMandis.values()];
    const mandiNameKeys = [...new Set(plannedMandiList.map((mandi) => mandi.nameKey))];
    const existingMandis = mandiNameKeys.length
      ? await db.mandi.findMany({
          where: { nameKey: { in: mandiNameKeys } },
          select: { id: true, nameKey: true, districtKey: true, stateKey: true },
        })
      : [];
    const mandiByIdentity = new Map(
      existingMandis.map((mandi) => [
        `${mandi.nameKey}\u0000${mandi.districtKey}\u0000${mandi.stateKey}`,
        mandi,
      ]),
    );
    const missingMandis = plannedMandiList.filter((mandi) => !mandiByIdentity.has(mandi.identity));
    let newMandisAdded = 0;
    if (missingMandis.length > 0) {
      const created = await db.mandi.createMany({
        data: missingMandis.map((mandi) => ({
          name: mandi.name,
          district: mandi.district,
          state: mandi.state,
          nameKey: mandi.nameKey,
          districtKey: mandi.districtKey,
          stateKey: mandi.stateKey,
          isActive: true,
          source: AUTO_RESOLVE_SOURCE,
          isAutoGenerated: true,
        })),
        skipDuplicates: true,
      });
      newMandisAdded = created.count;
      console.info("[MarketPriceSync] New Mandi Created", { count: created.count });
      const refetched = await db.mandi.findMany({
        where: { nameKey: { in: mandiNameKeys } },
        select: { id: true, nameKey: true, districtKey: true, stateKey: true },
      });
      for (const mandi of refetched) {
        mandiByIdentity.set(
          `${mandi.nameKey}\u0000${mandi.districtKey}\u0000${mandi.stateKey}`,
          mandi,
        );
      }
    }

    const cumulativeNewCrops = (options.previousNewCropsCreated ?? 0) + newCropsCreated;
    if (cumulativeNewCrops > NEW_CROP_WARNING_THRESHOLD) {
      console.warn("[MarketPriceSync] Excessive new crops auto-created", {
        jobNewCropsCreated: cumulativeNewCrops,
        threshold: NEW_CROP_WARNING_THRESHOLD,
        suggestion:
          "Review the AGMARKNET commodity alias map; a spike usually signals unmapped spellings.",
      });
    }

    // ---- Pass 3: map resolved ids and stage the market price observations. ----
    const source: MarketPriceSource = config.source;
    for (const { record, recordIndex } of validRecords) {
      const crop = cropBySlug.get(record.cropSlug);
      if (!crop) {
        rowsUnmatched += 1;
        quarantined.push({
          recordIndex,
          errorCode: "UNMAPPED_CROP",
          summary: `Provider commodity '${record.cropSlug}' could not be resolved to a crop.`,
          record: safeQuarantineRecord(record),
        });
        continue;
      }
      let varietyId: string | null = null;
      const rawVariety = record.varietyName?.trim();
      if (rawVariety && planCrop(rawVariety).slug !== record.cropSlug) {
        const variety = varietyByKey.get(`${crop.id}\u0000${normalizeKey(rawVariety)}`);
        if (!variety) {
          rowsUnmatched += 1;
          quarantined.push({
            recordIndex,
            errorCode: "UNMAPPED_VARIETY",
            summary: `Provider variety '${rawVariety}' could not be resolved for crop '${record.cropSlug}'.`,
            record: safeQuarantineRecord(record),
          });
          continue;
        }
        varietyId = variety.id;
      }
      const mandi = mandiByIdentity.get(
        planMandi(record.marketName, record.district, record.state).identity,
      );
      observations.push({
        cropId: crop.id,
        varietyId,
        mandiId: mandi?.id ?? null,
        marketName: record.marketName.trim(),
        district: record.district?.trim() || null,
        state: record.state?.trim() || null,
        minimumPrice: parsePrice(record.minimumPrice, "minimumPrice"),
        maximumPrice: parsePrice(record.maximumPrice, "maximumPrice"),
        modalPrice: parsePrice(record.modalPrice, "modalPrice"),
        priceDate: new Date(record.priceDate),
        source,
        isGovernmentData: true,
      });
    }

    const uniqueObservations = new Map<string, MarketPriceObservationUpsert>();
    for (const observation of observations) {
      const identity = [
        observation.cropId,
        observation.varietyId ?? "",
        observation.marketName.trim().toLocaleLowerCase(),
        observation.district?.trim().toLocaleLowerCase() ?? "",
        observation.state?.trim().toLocaleLowerCase() ?? "",
        observation.priceDate.toISOString().slice(0, 10),
        observation.source.toLocaleLowerCase(),
      ].join("\u0000");
      uniqueObservations.set(identity, observation);
    }
    const observationsToPersist = [...uniqueObservations.values()];
    const upsertResult =
      observationsToPersist.length === 0
        ? { inserted: 0, updated: 0, persisted: 0 }
        : options.jobId
          ? await marketPriceRepository.upsertObservations(observationsToPersist, db)
          : await marketPriceRepository.upsertObservations(observationsToPersist);
    const rowsPersisted = upsertResult.persisted;

    if (options.jobId && quarantined.length > 0) {
      await db.marketPriceSyncRejectedRecord.createMany({
        data: quarantined.map((rejected) => ({
          jobId: options.jobId!,
          offset: options.offset,
          recordIndex: rejected.recordIndex,
          errorCode: rejected.errorCode,
          summary: rejected.summary,
          record: rejected.record,
        })),
        skipDuplicates: true,
      });
    }

    const nextOffset = options.offset + receivedRecords.length;
    const stateCoverage = [
      ...new Set([
        ...(options.previousStateCoverage ?? []),
        ...receivedRecords.flatMap((record) => (record.state?.trim() ? [record.state.trim()] : [])),
      ]),
    ].sort();
    const districtCoverage = [
      ...new Set([
        ...(options.previousDistrictCoverage ?? []),
        ...receivedRecords.flatMap((record) =>
          record.district?.trim() ? [record.district.trim()] : [],
        ),
      ]),
    ].sort();
    const hasMore =
      config.source === "AGMARKNET" &&
      receivedRecords.length > 0 &&
      (providerPage.totalRecords !== null
        ? nextOffset < providerPage.totalRecords
        : receivedRecords.length >= options.pageSize);
    if (
      config.source === "AGMARKNET" &&
      receivedRecords.length === 0 &&
      providerPage.totalRecords !== null &&
      options.offset < providerPage.totalRecords
    ) {
      throw new AppError("Provider returned an empty page before its reported total was reached", {
        code: "MARKET_PRICE_PROVIDER_INCOMPLETE_PAGE",
        statusCode: 502,
        details: { offset: options.offset, totalRecords: providerPage.totalRecords },
      });
    }
    if (options.jobId) {
      const jobUpdate = await db.marketPriceSyncJob.updateMany({
        where: {
          id: options.jobId,
          status: "RUNNING",
          workerId: options.workerId,
        },
        data: {
          nextOffset,
          pagesFetched: { increment: 1 },
          recordsReceived: { increment: receivedRecords.length },
          recordsValidated: { increment: validRecords.length },
          recordsPersisted: { increment: rowsPersisted },
          recordsInserted: { increment: upsertResult.inserted },
          recordsUpdated: { increment: upsertResult.updated },
          recordsRejected: { increment: quarantined.length - rowsUnmatched },
          recordsUnmatched: { increment: rowsUnmatched },
          newCropsCreated: { increment: newCropsCreated },
          newVarietiesCreated: { increment: newVarietiesCreated },
          newMandisAdded: { increment: newMandisAdded },
          totalRecords: providerPage.totalRecords ?? undefined,
          lastPageSignature: signature,
          stateCoverage,
          districtCoverage,
          ...(receivedRecords.length > 0
            ? {
                pageSignatures: [...(options.previousPageSignatures ?? []), signature],
              }
            : {}),
          lastHeartbeatAt: new Date(),
          leaseExpiresAt: new Date(Date.now() + 60_000),
        },
      });
      if (jobUpdate.count !== 1) {
        throw new AppError("Market price sync job lease was lost before checkpointing", {
          code: "MARKET_PRICE_SYNC_LEASE_LOST",
          statusCode: 409,
        });
      }
    }
    return {
      offset: options.offset,
      pageSize: options.pageSize,
      signature,
      rowsReceived: receivedRecords.length,
      rowsValidated: validRecords.length,
      rowsPersisted,
      rowsInserted: upsertResult.inserted,
      rowsUpdated: upsertResult.updated,
      rowsRejected: quarantined.length - rowsUnmatched,
      rowsUnmatched,
      newCropsCreated,
      newVarietiesCreated,
      newMandisAdded,
      totalRecords: providerPage.totalRecords,
      hasMore,
    };
  };

  return options.jobId ? prisma.$transaction(pageWork, { timeout: 60_000 }) : pageWork(prisma);
}

export const marketPriceSyncService = {
  async syncPage(
    config: MarketPriceConfigDto,
    options: ProcessSyncPageOptions,
  ): Promise<MarketPriceSyncPageResult> {
    if (config.source === "LOCAL_DATASTORE") {
      throw new AppError("Local datastore mode does not require an external sync job", {
        code: "MARKET_PRICE_SYNC_NOT_REQUIRED",
        statusCode: 409,
      });
    }
    return processSyncPage(config, options);
  },

  async sync(config: MarketPriceConfigDto): Promise<number> {
    if (config.source === "LOCAL_DATASTORE") return prisma.marketPrice.count();
    const limits = getMarketPriceSyncLimits();
    let offset = 0;
    let pagesFetched = 0;
    let rowsReceived = 0;
    let rowsSynced = 0;
    const signatures: string[] = [];

    while (pagesFetched < limits.maxPages) {
      const page = await processSyncPage(config, {
        offset,
        pageSize: limits.pageSize,
        maxPages: limits.maxPages,
        previousPageSignatures: signatures,
      });
      pagesFetched += 1;
      rowsReceived += page.rowsReceived;
      rowsSynced += page.rowsPersisted;
      if (page.rowsReceived > 0) signatures.push(page.signature);
      console.info("[MarketPriceSync] Page processed", {
        source: config.source,
        ...page,
        pagesFetched,
      });
      if (!page.hasMore) {
        if (rowsReceived > 0 && rowsSynced === 0) {
          throw new AppError("No provider records could be mapped to active crops and varieties", {
            code: "MARKET_PRICE_SYNC_NO_USABLE_RECORDS",
            statusCode: 502,
            details: { rowsReceived },
          });
        }
        return rowsSynced;
      }
      offset += page.rowsReceived;
    }

    throw new AppError("Market price synchronization exceeded the maximum page limit", {
      code: "MARKET_PRICE_SYNC_PAGE_LIMIT",
      statusCode: 502,
      details: { maxPages: limits.maxPages, rowsSynced },
    });
  },
};
