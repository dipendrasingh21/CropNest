import type { ThresholdBoundsDto } from "@scs/shared-types";

type CommodityBand = {
  temperatureMin: number;
  temperatureMax: number;
  humidityMin: number;
  humidityMax: number;
};

export function normalizeCommodityKey(name: string): string | null {
  const normalized = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  const aliases: Record<string, string> = {
    potatoes: "potato",
    onions: "onion",
    apples: "apple",
    tomatoes: "tomato",
  };
  const key = aliases[normalized] ?? normalized;
  return ["potato", "tomato", "onion", "apple"].includes(key) ? key : null;
}

export function mergeCommodityBands(
  fallback: ThresholdBoundsDto,
  bands: CommodityBand[],
): ThresholdBoundsDto {
  if (bands.length === 0) return fallback;
  const maximum = (values: number[]) => Math.max(...values);
  const minimum = (values: number[]) => Math.min(...values);
  return {
    temperatureMin: maximum(bands.map((band) => band.temperatureMin)),
    temperatureMax: minimum(bands.map((band) => band.temperatureMax)),
    humidityMin: maximum(bands.map((band) => band.humidityMin)),
    humidityMax: minimum(bands.map((band) => band.humidityMax)),
  };
}
