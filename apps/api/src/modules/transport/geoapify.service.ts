import { AppError } from "../../common/errors";

export interface Coordinates {
  lat: number;
  lng: number;
}

type GeoapifyGeocodeResponse = {
  results?: Array<{ lat?: number; lon?: number }>;
};

type GeoapifyRouteResponse = {
  features?: Array<{ properties?: { distance?: number } }>;
};

function serviceError(message: string, code: string, statusCode: number): AppError {
  return new AppError(message, { code, statusCode });
}

async function requestJson<T>(url: URL): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  } catch {
    throw serviceError("Geoapify is temporarily unavailable", "GEOAPIFY_UNAVAILABLE", 502);
  }

  if (!response.ok) {
    throw serviceError("Geoapify could not process the location request", "GEOAPIFY_ERROR", 502);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw serviceError("Geoapify returned an invalid response", "GEOAPIFY_INVALID_RESPONSE", 502);
  }
}

export class GeoapifyService {
  async getCoordinates(address: string): Promise<Coordinates> {
    const normalizedAddress = address.trim();
    if (!normalizedAddress) {
      throw serviceError("Address is required for geocoding", "INVALID_ADDRESS", 422);
    }

    const apiKey = process.env.GEOAPIFY_API_KEY;
    if (!apiKey) {
      throw serviceError("Geoapify API key is not configured", "GEOAPIFY_NOT_CONFIGURED", 503);
    }

    const url = new URL("https://api.geoapify.com/v1/geocode/search");
    url.searchParams.set("text", normalizedAddress);
    url.searchParams.set("format", "json");
    url.searchParams.set("apiKey", apiKey);
    const result = await requestJson<GeoapifyGeocodeResponse>(url);
    const coordinates = result.results?.[0];

    if (
      !coordinates ||
      !Number.isFinite(coordinates.lat) ||
      !Number.isFinite(coordinates.lon) ||
      coordinates.lat! < -90 ||
      coordinates.lat! > 90 ||
      coordinates.lon! < -180 ||
      coordinates.lon! > 180
    ) {
      throw serviceError("Address could not be geocoded", "ADDRESS_NOT_FOUND", 422);
    }

    return { lat: coordinates.lat!, lng: coordinates.lon! };
  }

  async getDistance(origin: Coordinates, destination: Coordinates): Promise<number> {
    const apiKey = process.env.GEOAPIFY_API_KEY;
    if (!apiKey) {
      throw serviceError("Geoapify API key is not configured", "GEOAPIFY_NOT_CONFIGURED", 503);
    }
    for (const coordinate of [origin, destination]) {
      if (
        !Number.isFinite(coordinate.lat) ||
        !Number.isFinite(coordinate.lng) ||
        coordinate.lat < -90 ||
        coordinate.lat > 90 ||
        coordinate.lng < -180 ||
        coordinate.lng > 180
      ) {
        throw serviceError("Coordinates are invalid", "INVALID_COORDINATES", 422);
      }
    }

    const url = new URL("https://api.geoapify.com/v1/routing");
    url.searchParams.set(
      "waypoints",
      `${origin.lat},${origin.lng}|${destination.lat},${destination.lng}`,
    );
    url.searchParams.set("mode", "drive");
    url.searchParams.set("apiKey", apiKey);
    const result = await requestJson<GeoapifyRouteResponse>(url);
    const distanceMeters = result.features?.[0]?.properties?.distance;
    if (!Number.isFinite(distanceMeters) || distanceMeters! < 0) {
      throw serviceError("A road route could not be found", "ROUTE_NOT_FOUND", 422);
    }

    return distanceMeters! / 1000;
  }
}

export const geoapifyService = new GeoapifyService();
