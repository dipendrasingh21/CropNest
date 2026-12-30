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
import type { StorageChamberDto } from "@scs/shared-types";
import { useOwnerFacilityChambersQuery, useOwnerFacilityQuery } from "../../hooks/storage";

type StorageOwnerStackParamList = {
  OwnerChambers: { facilityId: string };
  CreateChamber: { facilityId: string };
  OwnerChamberDetails: { facilityId: string; chamberId: string };
};

type NavigationProp = NativeStackNavigationProp<StorageOwnerStackParamList>;
type RouteProps = RouteProp<StorageOwnerStackParamList, "OwnerChambers">;

export function OwnerChambersScreen(): React.ReactElement {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavigationProp>();
  const { facilityId } = route.params;

  const { data: chambers, isLoading, error, refetch } = useOwnerFacilityChambersQuery(facilityId);
  const { data: facility } = useOwnerFacilityQuery(facilityId);

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No Chambers Yet</Text>
      <Text style={styles.emptyText}>This facility doesn't have any chambers yet.</Text>
      <TouchableOpacity
        style={styles.emptyButton}
        onPress={() => navigation.navigate("CreateChamber", { facilityId })}
      >
        <Text style={styles.emptyButtonText}>Add Your First Chamber</Text>
      </TouchableOpacity>
    </View>
  );

  const renderErrorState = () => (
    <View style={styles.errorContainer}>
      <Text style={styles.errorTitle}>Unable to Load Chambers</Text>
      <Text style={styles.errorText}>
        {error instanceof Error ? error.message : "Something went wrong"}
      </Text>
      <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
        <Text style={styles.retryButtonText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "AVAILABLE":
        return "#4caf50";
      case "PARTIALLY_OCCUPIED":
        return "#ff9800";
      case "FULL":
        return "#f44336";
      case "MAINTENANCE":
        return "#9e9e9e";
      default:
        return "#9e9e9e";
    }
  };

  const renderChamberCard = (chamber: StorageChamberDto) => (
    <TouchableOpacity
      key={chamber.id}
      style={styles.chamberCard}
      onPress={() =>
        navigation.navigate("OwnerChamberDetails", { facilityId, chamberId: chamber.id })
      }
    >
      <View style={styles.chamberHeader}>
        <Text style={styles.chamberName}>{chamber.name}</Text>
        <View
          style={[styles.statusBadge, { backgroundColor: `${getStatusColor(chamber.status)}20` }]}
        >
          <Text style={[styles.statusText, { color: getStatusColor(chamber.status) }]}>
            {chamber.status}
          </Text>
        </View>
      </View>
      <View style={styles.chamberStats}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Capacity</Text>
          <Text style={styles.statValue}>
            {(parseFloat(chamber.capacityKg) / 1000).toFixed(1)}t
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Occupied</Text>
          <Text style={styles.statValue}>
            {(parseFloat(chamber.occupiedKg) / 1000).toFixed(1)}t
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Available</Text>
          <Text style={styles.statValue}>
            {((parseFloat(chamber.capacityKg) - parseFloat(chamber.occupiedKg)) / 1000).toFixed(1)}t
          </Text>
        </View>
      </View>
      {(chamber.temperatureMin || chamber.temperatureMax) && (
        <Text style={styles.temperatureInfo}>
          Temp: {chamber.temperatureMin}°C - {chamber.temperatureMax}°C
        </Text>
      )}
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4a90e2" />
        <Text style={styles.loadingText}>Loading chambers...</Text>
      </View>
    );
  }

  if (error) {
    return renderErrorState();
  }

  if (!chambers || chambers.length === 0) {
    return renderEmptyState();
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} />}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Chambers</Text>
          {facility && <Text style={styles.subtitle}>{facility.name}</Text>}
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate("CreateChamber", { facilityId })}
        >
          <Text style={styles.addButtonText}>+ Add Chamber</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.chambersList}>{chambers.map(renderChamberCard)}</View>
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
  chambersList: {
    padding: 16,
  },
  chamberCard: {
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
  chamberHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  chamberName: {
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
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  chamberStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 8,
  },
  statItem: {
    alignItems: "center",
  },
  statLabel: {
    fontSize: 12,
    color: "#999",
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#4a90e2",
  },
  temperatureInfo: {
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
