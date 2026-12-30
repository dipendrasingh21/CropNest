export interface SmartRateAnalyzeRequest {
  lotId: string;
  durationDays: number;
  storageFacilityId?: string | null;
  manualTransportCost?: number;
}

export interface SmartRateAnalysisResponse {
  lotId: string;
  sellNow: {
    status: "AVAILABLE" | "INSUFFICIENT_DATA";
    crop: { id: string; name: string; gradeName: string | null };
    quantityKg: string;
    marketPricePerQuintal: string | null;
    marketPricePerKg: string | null;
    currentGrossValue: string | null;
    marketQuote: {
      marketName: string;
      district: string | null;
      state: string | null;
      locationMatch: "DISTRICT" | "STATE" | "UNAVAILABLE";
      source: string;
      recordedAt: string;
      ageDays: number;
      freshness: "FRESH" | "STALE";
    } | null;
    currentNetRealization: string | null;
    sellingCostsApplied: string[];
    sellingCostsTotal: string | null;
    sellingCostsStatus: "NOT_CONFIGURED";
    reasoning: string[];
  };
  storeOption: {
    status: "ESTIMATED" | "INSUFFICIENT_DATA";
    durationDays: number;
    futurePriceRangePerKg: { low: string; high: string } | null;
    futureNetRealizationRange: { low: string; high: string } | null;
    priceForecast: {
      status: "ESTIMATED" | "UNAVAILABLE";
      lowPerQuintal: string | null;
      highPerQuintal: string | null;
      medianPerQuintal: string | null;
      trendPerDayPerQuintal: string | null;
      observations: number;
      basis: string;
    };
    storageCost: {
      status: "AVAILABLE" | "UNAVAILABLE";
      value: string | null;
      unit: string | null;
      reason: string | null;
    };
    capacityAvailability: {
      status: "AVAILABLE" | "UNAVAILABLE" | "NOT_CHECKED";
      availableCapacityKg: string | null;
      reason: string | null;
    };
    transportCost: {
      status: "AVAILABLE" | "UNAVAILABLE";
      value: string | null;
      distanceKm: string | null;
      vehicleType: string;
      reason: string | null;
    };
    selectedFacility: {
      id: string;
      name: string;
      address: string;
      cropCompatibility: "COMPATIBLE" | "UNCONFIRMED";
    } | null;
    expectedLoss: {
      status: "ESTIMATED";
      category: string;
      rate: string;
      ratePer30Days: string;
      lossFraction: string;
      source: "RULE_BASED_ASSUMPTION";
      assumption: string;
      reason: null;
    };
    reasoning: string[];
  };
  comparison: {
    sellNowNet: string | null;
    storeNetDifferenceRange: { low: string; high: string } | null;
    breakEvenDuration: {
      status: "ESTIMATED" | "UNAVAILABLE";
      days: number | null;
      reason: string;
    };
  };
  decision: {
    recommendation: "SELL_NOW" | "STORE_MAY_BE_BETTER" | "TOO_CLOSE_TO_CALL" | "INSUFFICIENT_DATA";
    reasoning: string[];
  };
  generatedAt: string;
}
