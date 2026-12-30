import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { authColors } from "../../screens/auth/AuthLayout";
import type { SmartRateAnalysisResponse } from "./types";

const decisionLabels: Record<SmartRateAnalysisResponse["decision"]["recommendation"], string> = {
  SELL_NOW: "Selling now may be better",
  STORE_MAY_BE_BETTER: "Storing may be better",
  TOO_CLOSE_TO_CALL: "The options are close",
  INSUFFICIENT_DATA: "Not enough information yet",
};

interface Props {
  result: SmartRateAnalysisResponse;
}

export function SmartRateResultCard({ result }: Props): React.ReactElement {
  const recommendation = result.decision.recommendation;
  const tone =
    recommendation === "SELL_NOW"
      ? styles.lossTone
      : recommendation === "STORE_MAY_BE_BETTER"
        ? styles.profitTone
        : styles.uncertainTone;
  const currentNet = result.sellNow.currentNetRealization;
  const futureRange = result.storeOption.futureNetRealizationRange;
  const difference = result.comparison.storeNetDifferenceRange;

  return (
    <View>
      <View style={[styles.decisionPanel, tone]}>
        <Text style={styles.kicker}>{recommendation.replaceAll("_", " ")}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {decisionLabels[recommendation]}
        </Text>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Current market
        </Text>
        <ValueBlock
          label={
            result.sellNow.marketQuote
              ? `Market rate · ${result.sellNow.marketQuote.marketName}`
              : "Current market rate"
          }
          value={
            result.sellNow.marketPricePerKg
              ? `₹${result.sellNow.marketPricePerKg}/kg`
              : "Unavailable"
          }
        />
        {result.sellNow.marketQuote ? (
          <Text style={styles.rangeNote}>
            {[result.sellNow.marketQuote.district, result.sellNow.marketQuote.state]
              .filter(Boolean)
              .join(", ")}{" "}
            ·{" "}
            {result.sellNow.marketQuote.ageDays === 0
              ? "Updated today"
              : `Updated ${result.sellNow.marketQuote.ageDays} days ago`}
          </Text>
        ) : null}
        <ValueBlock
          label="Estimated current gross"
          value={
            result.sellNow.currentGrossValue
              ? `₹${result.sellNow.currentGrossValue}`
              : "Unavailable"
          }
        />
        <ValueBlock
          label="Applicable current costs"
          value={
            result.sellNow.sellingCostsStatus === "NOT_CONFIGURED"
              ? "Not configured"
              : result.sellNow.sellingCostsTotal
                ? `₹${result.sellNow.sellingCostsTotal}`
                : "Unavailable"
          }
        />
        <ValueBlock
          label="Current value before unconfigured selling costs"
          value={currentNet ? `₹${currentNet}` : "Unavailable"}
        />
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Forecast
        </Text>
        <ValueBlock
          label="Expected future price range"
          value={
            result.storeOption.futurePriceRangePerKg
              ? `₹${result.storeOption.futurePriceRangePerKg.low}–₹${result.storeOption.futurePriceRangePerKg.high}/kg`
              : "Unavailable"
          }
        />
        <Text style={styles.rangeNote}>
          {result.storeOption.futurePriceRangePerKg
            ? `ESTIMATED for ${result.storeOption.durationDays} days; based on historical data, not guaranteed.`
            : "Not enough market history for a price range."}
        </Text>
      </View>

      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Net realization
        </Text>
        <ValueBlock
          label="Sell now · before unconfigured costs"
          value={currentNet ? `₹${currentNet}` : "Unavailable"}
        />
        <ValueBlock
          label={`Store · ${result.storeOption.durationDays} days · estimated net range`}
          value={futureRange ? `₹${futureRange.low}–₹${futureRange.high}` : "Unavailable"}
        />
        <ValueBlock
          label="Store transport cost"
          value={
            result.storeOption.transportCost.status === "AVAILABLE"
              ? `₹${result.storeOption.transportCost.value}${result.storeOption.transportCost.vehicleType === "Manual quote" ? " · manual quote" : " · STEP 55"}`
              : "Unavailable"
          }
        />
        <ValueBlock
          label="Difference · store minus sell"
          value={difference ? `₹${difference.low}–₹${difference.high}` : "Unavailable"}
        />
        <View style={styles.breakEven}>
          <Text style={styles.breakEvenLabel}>Break-even duration</Text>
          <Text style={styles.breakEvenValue}>
            {result.comparison.breakEvenDuration.status === "ESTIMATED" &&
            result.comparison.breakEvenDuration.days
              ? `${result.comparison.breakEvenDuration.days} days · ESTIMATED`
              : "Unavailable"}
          </Text>
        </View>
      </View>
    </View>
  );
}

function ValueBlock({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <View style={styles.valueBlock}>
      <Text style={styles.valueLabel}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  decisionPanel: { borderRadius: 12, marginBottom: 14, padding: 18 },
  profitTone: { backgroundColor: "#E7F5ED", borderColor: "#94C9A7", borderWidth: 1 },
  lossTone: { backgroundColor: "#FCEBE8", borderColor: "#E2A49B", borderWidth: 1 },
  uncertainTone: { backgroundColor: "#FFF5DC", borderColor: "#E7C875", borderWidth: 1 },
  kicker: { color: authColors.muted, fontSize: 11, fontWeight: "800", marginBottom: 5 },
  title: { color: authColors.ink, fontSize: 20, fontWeight: "800", lineHeight: 26 },
  section: {
    backgroundColor: authColors.white,
    borderColor: authColors.border,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
    padding: 16,
  },
  sectionTitle: { color: authColors.ink, fontSize: 17, fontWeight: "800", marginBottom: 12 },
  valueBlock: { marginBottom: 10 },
  valueLabel: { color: authColors.muted, fontSize: 13 },
  value: { color: authColors.ink, fontSize: 19, fontWeight: "800", marginTop: 3 },
  rangeNote: { color: authColors.muted, fontSize: 13, lineHeight: 19 },
  breakEven: {
    borderTopColor: "rgba(23,50,77,0.14)",
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 12,
  },
  breakEvenLabel: { color: authColors.ink, fontSize: 14, fontWeight: "600", maxWidth: "55%" },
  breakEvenValue: {
    color: authColors.tealDark,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right",
  },
});
