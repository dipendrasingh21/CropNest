import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { CropDto } from "@scs/shared-types";
import { useFarmerCropsQuery } from "../../hooks/farmer";
import {
  useDistinctMarkets,
  useLatestMarketPrice,
  useMarketPriceHistory,
} from "../../hooks/marketPrices";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerEmpty,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "MarketPrices">;

export function MarketPricesScreen({ route }: Props): React.ReactElement {
  const initialCropId = route.params?.cropId;
  const cropsQuery = useFarmerCropsQuery();
  const marketsQuery = useDistinctMarkets();

  const [selectedCropId, setSelectedCropId] = useState<string | undefined>(initialCropId);
  const [selectedMarket, setSelectedMarket] = useState<string | undefined>(undefined);

  // Auto-select first crop if none selected and crops are loaded
  React.useEffect(() => {
    if (!selectedCropId && cropsQuery.data && cropsQuery.data.length > 0) {
      setSelectedCropId(cropsQuery.data[0]?.id);
    }
  }, [selectedCropId, cropsQuery.data]);

  const effectiveCropId = selectedCropId ?? "";
  const latestPriceQuery = useLatestMarketPrice(
    { cropId: effectiveCropId, marketName: selectedMarket },
    Boolean(effectiveCropId),
  );
  const historyQuery = useMarketPriceHistory(
    { cropId: effectiveCropId, marketName: selectedMarket, page: 1, pageSize: 15 },
    Boolean(effectiveCropId),
  );

  if (cropsQuery.isLoading) {
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  }

  if (cropsQuery.isError) {
    return (
      <FarmerScreen>
        <FarmerError message="Failed to load crops for market price discovery." />
      </FarmerScreen>
    );
  }

  const crops: CropDto[] = cropsQuery.data ?? [];
  const markets = marketsQuery.data ?? [];
  const selectedCrop = crops.find((c: CropDto) => c.id === selectedCropId);
  const summary = latestPriceQuery.data;
  const latest = summary?.latestPrice;
  const history = historyQuery.data?.items ?? [];

  return (
    <FarmerScreen>
      <FarmerTitle
        title="Market Price Intelligence"
        subtitle="Discover mandi benchmarks, modal rates, and historical crop price trends."
      />

      {/* Crop Selector Chips */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Select Crop</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
          {crops.map((crop: CropDto) => {
            const isSelected = crop.id === selectedCropId;
            return (
              <Pressable
                key={crop.id}
                onPress={() => setSelectedCropId(crop.id)}
                style={[styles.chip, isSelected && styles.chipActive]}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                  {crop.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Market Filter Chips (Optional) */}
      {markets.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Filter by Market</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsRow}>
            <Pressable
              onPress={() => setSelectedMarket(undefined)}
              style={[styles.chip, !selectedMarket && styles.chipActive]}
            >
              <Text style={[styles.chipText, !selectedMarket && styles.chipTextActive]}>
                All Mandis
              </Text>
            </Pressable>
            {markets.map((m) => {
              const isSelected = m.marketName === selectedMarket;
              return (
                <Pressable
                  key={m.marketName}
                  onPress={() => setSelectedMarket(m.marketName)}
                  style={[styles.chip, isSelected && styles.chipActive]}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                    {m.marketName}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Latest Benchmark Price Card */}
      {latestPriceQuery.isLoading ? (
        <FarmerLoading />
      ) : latestPriceQuery.isError ? (
        <FarmerError message="Failed to load market prices for this crop." />
      ) : !latest ? (
        <FarmerEmpty
          message={`No recent mandi prices registered for ${selectedCrop?.name ?? "this crop"}. Check back after next market session.`}
        />
      ) : (
        <>
          <View style={styles.benchmarkCard}>
            <View style={styles.badgeRow}>
              <View style={styles.mandiBadge}>
                <Text style={styles.mandiBadgeText}>
                  {latest.marketName}
                  {latest.state ? `, ${latest.state}` : ""}
                </Text>
              </View>
              <Text style={styles.dateText}>{new Date(latest.priceDate).toLocaleDateString()}</Text>
            </View>

            <Text style={styles.cropTitle}>
              {latest.cropName ?? selectedCrop?.name}
              {latest.varietyName ? ` (${latest.varietyName})` : ""}
            </Text>

            <View style={styles.priceRow}>
              <View style={styles.modalPriceContainer}>
                <Text style={styles.modalPriceLabel}>Modal Price</Text>
                <Text style={styles.modalPriceValue}>
                  {latest.modalPrice !== null && latest.modalPrice !== undefined
                    ? `₹${latest.modalPrice}`
                    : "N/A"}
                </Text>
                <Text style={styles.unitText}>per quintal</Text>
              </View>

              <View style={styles.rangeContainer}>
                <View style={styles.rangeItem}>
                  <Text style={styles.rangeLabel}>Min Rate</Text>
                  <Text style={styles.rangeValue}>
                    {latest.minimumPrice !== null && latest.minimumPrice !== undefined
                      ? `₹${latest.minimumPrice}`
                      : "--"}
                  </Text>
                </View>
                <View style={styles.rangeItem}>
                  <Text style={styles.rangeLabel}>Max Rate</Text>
                  <Text style={styles.rangeValue}>
                    {latest.maximumPrice !== null && latest.maximumPrice !== undefined
                      ? `₹${latest.maximumPrice}`
                      : "--"}
                  </Text>
                </View>
              </View>
            </View>

            {/* Source & Provenance Tag */}
            <View style={styles.sourceRow}>
              <Text style={styles.sourceText}>Source: {latest.source}</Text>
              {summary?.avgModalPrice && (
                <Text style={styles.avgText}>Recent Avg: ₹{summary.avgModalPrice}</Text>
              )}
            </View>
          </View>

          {/* Price History Timeline */}
          <View style={styles.historySection}>
            <Text style={styles.historyTitle}>Price History</Text>
            {history.length === 0 ? (
              <Text style={styles.noHistoryText}>No historical price data available.</Text>
            ) : (
              history.map((record) => (
                <View key={record.id} style={styles.historyItem}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyMarket}>{record.marketName}</Text>
                    <Text style={styles.historyDate}>
                      {new Date(record.priceDate).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={styles.historyPriceRow}>
                    <Text style={styles.historyModal}>
                      Modal:{" "}
                      <Text style={styles.historyModalVal}>
                        {record.modalPrice !== null && record.modalPrice !== undefined
                          ? `₹${record.modalPrice}`
                          : "N/A"}
                      </Text>
                    </Text>
                    <Text style={styles.historyRange}>
                      Range: ₹{record.minimumPrice ?? "--"} - ₹{record.maximumPrice ?? "--"}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </>
      )}

      <View style={styles.buttonContainer}>
        <FarmerButton
          label="Refresh Rates"
          onPress={() => {
            latestPriceQuery.refetch();
            historyQuery.refetch();
          }}
        />
      </View>
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 16,
  },
  sectionLabel: {
    color: authColors.ink,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: "row",
  },
  chip: {
    backgroundColor: authColors.white,
    borderColor: authColors.border,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: authColors.tealDark,
    borderColor: authColors.tealDark,
  },
  chipText: {
    color: authColors.ink,
    fontSize: 13,
    fontWeight: "600",
  },
  chipTextActive: {
    color: authColors.white,
  },
  benchmarkCard: {
    backgroundColor: authColors.white,
    borderColor: authColors.border,
    borderRadius: 14,
    borderWidth: 1,
    elevation: 2,
    marginBottom: 20,
    padding: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  badgeRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  mandiBadge: {
    backgroundColor: "#e6f4ea",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  mandiBadgeText: {
    color: "#137333",
    fontSize: 12,
    fontWeight: "700",
  },
  dateText: {
    color: authColors.muted,
    fontSize: 12,
    fontWeight: "500",
  },
  cropTitle: {
    color: authColors.ink,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 14,
  },
  priceRow: {
    alignItems: "center",
    borderBottomColor: authColors.border,
    borderBottomWidth: 1,
    borderTopColor: authColors.border,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  modalPriceContainer: {
    flex: 1,
  },
  modalPriceLabel: {
    color: authColors.muted,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  modalPriceValue: {
    color: authColors.ink,
    fontSize: 28,
    fontWeight: "900",
    marginVertical: 2,
  },
  unitText: {
    color: authColors.muted,
    fontSize: 12,
  },
  rangeContainer: {
    borderLeftColor: authColors.border,
    borderLeftWidth: 1,
    paddingLeft: 16,
  },
  rangeItem: {
    marginVertical: 2,
  },
  rangeLabel: {
    color: authColors.muted,
    fontSize: 11,
    fontWeight: "600",
  },
  rangeValue: {
    color: authColors.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  sourceRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  sourceText: {
    color: authColors.muted,
    fontSize: 11,
    fontStyle: "italic",
  },
  avgText: {
    color: authColors.tealDark,
    fontSize: 12,
    fontWeight: "700",
  },
  historySection: {
    backgroundColor: authColors.white,
    borderColor: authColors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 20,
    padding: 16,
  },
  historyTitle: {
    color: authColors.ink,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 12,
  },
  noHistoryText: {
    color: authColors.muted,
    fontSize: 14,
    fontStyle: "italic",
    paddingVertical: 8,
  },
  historyItem: {
    borderBottomColor: "#f1f3f4",
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  historyMarket: {
    color: authColors.ink,
    fontSize: 14,
    fontWeight: "700",
  },
  historyDate: {
    color: authColors.muted,
    fontSize: 12,
  },
  historyPriceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  historyModal: {
    color: authColors.muted,
    fontSize: 13,
  },
  historyModalVal: {
    color: authColors.ink,
    fontWeight: "700",
  },
  historyRange: {
    color: authColors.muted,
    fontSize: 12,
  },
  buttonContainer: {
    marginBottom: 24,
  },
});
