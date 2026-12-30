import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import type { StoragePriceDto } from "@scs/shared-types";
import { useOwnerFacilityPricingQuery, useOwnerFacilityQuery } from "../../hooks/storage";

type StorageOwnerStackParamList = {
  OwnerPricing: { facilityId: string };
  CreatePricing: { facilityId: string };
  EditPricing: { facilityId: string; priceId: string };
};

type NavigationProp = NativeStackNavigationProp<StorageOwnerStackParamList>;
type RouteProps = RouteProp<StorageOwnerStackParamList, "OwnerPricing">;

export function OwnerPricingScreen(): React.ReactElement {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavigationProp>();
  const { facilityId } = route.params;

  const { data: prices, isLoading, error, refetch } = useOwnerFacilityPricingQuery(facilityId);
  const { data: facility } = useOwnerFacilityQuery(facilityId);

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No Pricing Yet</Text>
      <Text style={styles.emptyText}>This facility doesn't have any pricing plans yet.</Text>
      <TouchableOpacity
        style={styles.emptyButton}
        onPress={() => navigation.navigate("CreatePricing", { facilityId })}
      >
        <Text style={styles.emptyButtonText}>Add Your First Pricing Plan</Text>
      </TouchableOpacity>
    </View>
  );

  const renderErrorState = () => (
    <View style={styles.errorContainer}>
      <Text style={styles.errorTitle}>Unable to Load Pricing</Text>
      <Text style={styles.errorText}>
        {error instanceof Error ? error.message : "Something went wrong"}
      </Text>
      <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
        <Text style={styles.retryButtonText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );

  const renderPriceCard = (price: StoragePriceDto) => (
    <TouchableOpacity
      key={price.id}
      style={styles.priceCard}
      onPress={() => navigation.navigate("EditPricing", { facilityId, priceId: price.id })}
    >
      <View style={styles.priceHeader}>
        <Text style={styles.priceName}>{price.name || "Pricing Plan"}</Text>
        <View
          style={[styles.statusBadge, price.isActive ? styles.statusActive : styles.statusInactive]}
        >
          <Text style={styles.statusText}>{price.isActive ? "Active" : "Inactive"}</Text>
        </View>
      </View>
      <View style={styles.priceDetails}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Price</Text>
          <Text style={styles.detailValue}>
            ₹{parseFloat(price.price).toFixed(2)}/{price.unit}
          </Text>
        </View>
        {price.minimumQuantityKg && (
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Min. Qty</Text>
            <Text style={styles.detailValue}>
              {(parseFloat(price.minimumQuantityKg) / 1000).toFixed(1)}t
            </Text>
          </View>
        )}
      </View>
      <Text style={styles.effectiveDate}>
        From: {new Date(price.effectiveFrom).toLocaleDateString()}
        {price.effectiveTo && ` To: ${new Date(price.effectiveTo).toLocaleDateString()}`}
      </Text>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4a90e2" />
        <Text style={styles.loadingText}>Loading pricing...</Text>
      </View>
    );
  }

  if (error) {
    return renderErrorState();
  }

  if (!prices || prices.length === 0) {
    return renderEmptyState();
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Pricing</Text>
          {facility && <Text style={styles.subtitle}>{facility.name}</Text>}
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate("CreatePricing", { facilityId })}
        >
          <Text style={styles.addButtonText}>+ Add Pricing</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.pricesList}>{prices.map(renderPriceCard)}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: "#666",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  addButton: {
    backgroundColor: "#4a90e2",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 14,
  },
  pricesList: {
    padding: 16,
  },
  priceCard: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  priceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  priceName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusActive: {
    backgroundColor: "#e8f5e9",
  },
  statusInactive: {
    backgroundColor: "#ffebee",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#333",
  },
  priceDetails: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 8,
  },
  detailItem: {
    alignItems: "center",
  },
  detailLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#4a90e2",
  },
  effectiveDate: {
    fontSize: 14,
    color: "#666",
    fontStyle: "italic",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    backgroundColor: "#f5f5f5",
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: "#4a90e2",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 32,
    backgroundColor: "#f5f5f5",
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#d32f2f",
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: "#4a90e2",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 16,
  },
});
