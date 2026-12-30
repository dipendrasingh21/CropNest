import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { authColors } from "../../screens/auth/AuthLayout";
import type { SmartRateAnalysisResponse } from "./types";

export function DecisionExplanation({
  result,
}: {
  result: SmartRateAnalysisResponse;
}): React.ReactElement {
  const quote = result.sellNow.marketQuote;
  const lossPercent = (Number(result.storeOption.expectedLoss.lossFraction) * 100).toFixed(2);
  const factors = [
    `Market: ${quote ? `₹${result.sellNow.marketPricePerKg}/kg (${result.sellNow.marketPricePerQuintal}/quintal) at ${quote.marketName}, ${quote.district ?? quote.state ?? "location not recorded"}${quote.locationMatch ? ` (${quote.locationMatch.toLowerCase()} match)` : ""}` : "no current quote available"}.`,
    `Storage: ${result.storeOption.storageCost.status === "AVAILABLE" ? `₹${result.storeOption.storageCost.value} (${result.storeOption.storageCost.unit})` : (result.storeOption.storageCost.reason ?? "unavailable")}.`,
    `Transport: ${result.storeOption.transportCost.status === "AVAILABLE" ? `₹${result.storeOption.transportCost.value}${result.storeOption.transportCost.vehicleType === "Manual quote" ? " from a manual quote" : ` for ${result.storeOption.transportCost.distanceKm} km via STEP 55`}` : (result.storeOption.transportCost.reason ?? "unavailable")}.`,
    `Loss: ${lossPercent}% estimated (${result.storeOption.expectedLoss.category.toLowerCase()} assumption).`,
    `Duration: ${result.storeOption.durationDays} days.`,
    `Forecast range: ${result.storeOption.futurePriceRangePerKg ? `₹${result.storeOption.futurePriceRangePerKg.low}–₹${result.storeOption.futurePriceRangePerKg.high}/kg` : "unavailable"}.`,
  ];

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>
        Why this result?
      </Text>
      {factors.map((factor) => (
        <Text key={factor} style={styles.factor}>
          • {factor}
        </Text>
      ))}
      {quote ? (
        <Text style={styles.freshness}>
          Market data: {quote.freshness.toLowerCase()} · {quote.ageDays} days old · {quote.source} ·{" "}
          {new Date(quote.recordedAt).toLocaleDateString()}
        </Text>
      ) : null}
      {result.storeOption.priceForecast.status === "ESTIMATED" ? (
        <Text style={styles.estimated}>ESTIMATED · {result.storeOption.priceForecast.basis}</Text>
      ) : (
        <Text style={styles.tip}>
          Not enough market history for a price estimate. Try again after more market prices are
          recorded.
        </Text>
      )}
      {result.decision.reasoning.map((reason, index) => (
        <Text key={`${index}-${reason}`} style={styles.reason}>
          {reason}
        </Text>
      ))}
      <Text style={styles.timestamp}>
        Analysis generated {new Date(result.generatedAt).toLocaleString()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: authColors.white,
    borderColor: authColors.border,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 18,
    padding: 16,
  },
  heading: { color: authColors.ink, fontSize: 18, fontWeight: "800", marginBottom: 10 },
  factor: { color: authColors.ink, fontSize: 14, lineHeight: 21, marginBottom: 5 },
  freshness: { color: authColors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 },
  estimated: { color: "#795600", fontSize: 13, lineHeight: 20, marginTop: 12 },
  tip: { color: authColors.muted, fontSize: 14, lineHeight: 21, marginTop: 12 },
  reason: { color: authColors.ink, fontSize: 14, lineHeight: 21, marginTop: 8 },
  timestamp: { color: authColors.muted, fontSize: 12, marginTop: 14 },
});
