export type StorageKind = "cold" | "dry";

export interface CropNestStorageFacility {
  id: string;
  name: string;
  city: string;
  state: string;
  distanceKm: number;
  kind: StorageKind;
  temperatureRange?: string;
  availableCapacityTonnes: number;
  totalCapacityTonnes: number;
  ratePerKgPerDay: number;
  rating: number;
  reviewCount: number;
  verified: boolean;
  highlights: string[];
}

export interface CropNestCropOption {
  id: string;
  name: string;
  availableTonnes: number;
}

export interface StorageBookingDraft {
  facilityId: string;
  cropId: string;
  quantityTonnes: number;
  startDate: string;
  endDate: string;
  durationDays: number;
  estimatedTotal: number;
}

export const mockStorageFacilities: [CropNestStorageFacility, ...CropNestStorageFacility[]] = [
  {
    id: "mathura-agri-cold-hub",
    name: "Mathura Agri Cold Hub",
    city: "Mathura",
    state: "Uttar Pradesh",
    distanceKm: 4.2,
    kind: "cold",
    temperatureRange: "2–8°C",
    availableCapacityTonnes: 420,
    totalCapacityTonnes: 600,
    ratePerKgPerDay: 0.85,
    rating: 4.8,
    reviewCount: 126,
    verified: true,
    highlights: ["24/7 monitoring", "Potato & onion"],
  },
  {
    id: "vrindavan-fresh-store",
    name: "Vrindavan Fresh Store",
    city: "Vrindavan",
    state: "Uttar Pradesh",
    distanceKm: 11.6,
    kind: "cold",
    temperatureRange: "0–10°C",
    availableCapacityTonnes: 180,
    totalCapacityTonnes: 350,
    ratePerKgPerDay: 0.72,
    rating: 4.6,
    reviewCount: 84,
    verified: true,
    highlights: ["Solar backup", "Flexible pickup"],
  },
  {
    id: "braj-grain-warehouse",
    name: "Braj Grain Warehouse",
    city: "Chhata",
    state: "Uttar Pradesh",
    distanceKm: 18.3,
    kind: "dry",
    availableCapacityTonnes: 260,
    totalCapacityTonnes: 500,
    ratePerKgPerDay: 0.42,
    rating: 4.5,
    reviewCount: 57,
    verified: true,
    highlights: ["Moisture controlled", "Wheat & mustard"],
  },
  {
    id: "govardhan-harvest-cold-store",
    name: "Govardhan Harvest Cold Store",
    city: "Govardhan",
    state: "Uttar Pradesh",
    distanceKm: 23.1,
    kind: "cold",
    temperatureRange: "2–6°C",
    availableCapacityTonnes: 95,
    totalCapacityTonnes: 240,
    ratePerKgPerDay: 0.68,
    rating: 4.7,
    reviewCount: 42,
    verified: false,
    highlights: ["Crate storage", "Easy truck access"],
  },
];

export const mockCropOptions: [CropNestCropOption, ...CropNestCropOption[]] = [
  { id: "potato", name: "Potato", availableTonnes: 3.5 },
  { id: "onion", name: "Onion", availableTonnes: 1.8 },
  { id: "peas", name: "Green peas", availableTonnes: 0.9 },
  { id: "mustard", name: "Mustard", availableTonnes: 2.2 },
];

export function formatInr(amount: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits,
  }).format(amount);
}
