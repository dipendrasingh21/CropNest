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
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { StorageFacilityDto } from "@scs/shared-types";
import { useOwnerFacilitiesQuery } from "../../hooks/storage";

type StorageOwnerStackParamList = {
  OwnerFacilityDetails: { facilityId: string };
  CreateFacility: undefined;
};

type NavigationProp = NativeStackNavigationProp<StorageOwnerStackParamList>;

export function OwnerFacilitiesScreen(): React.ReactElement {
  const navigation = useNavigation<NavigationProp>();
  const { data: facilities, isLoading, error, refetch } = useOwnerFacilitiesQuery();

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No Facilities Yet</Text>
      <Text style={styles.emptyText}>You haven't registered any storage facilities.</Text>
      <TouchableOpacity
        style={styles.emptyButton}
        onPress={() => navigation.navigate("CreateFacility")}
      >
        <Text style={styles.emptyButtonText}>Add Your First Facility</Text>
      </TouchableOpacity>
    </View>
  );

  const renderErrorState = () => (
    <View style={styles.errorContainer}>
      <Text style={styles.errorTitle}>Unable to Load Facilities</Text>
      <Text style={styles.errorText}>
        {error instanceof Error ? error.message : "Something went wrong"}
      </Text>
      <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
        <Text style={styles.retryButtonText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );

  const renderFacilityCard = (facility: StorageFacilityDto) => (
    <TouchableOpacity
      key={facility.id}
      style={styles.facilityCard}
      onPress={() => navigation.navigate("OwnerFacilityDetails", { facilityId: facility.id })}
    >
      <View style={styles.facilityHeader}>
        <Text style={styles.facilityName}>{facility.name}</Text>
        <View
          style={[
            styles.statusBadge,
            facility.status === "ACTIVE" ? styles.statusActive : styles.statusInactive,
          ]}
        >
          <Text style={styles.statusText}>{facility.status}</Text>
        </View>
      </View>
      <Text style={styles.facilityAddress}>
        {facility.address}, {facility.district}
      </Text>
      <View style={styles.facilityStats}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Capacity</Text>
          <Text style={styles.statValue}>
            {(parseFloat(facility.totalCapacityKg) / 1000).toFixed(1)}t
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Available</Text>
          <Text style={styles.statValue}>
            {(parseFloat(facility.availableCapacityKg) / 1000).toFixed(1)}t
          </Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Chambers</Text>
          <Text style={styles.statValue}>{facility.chambers?.length || 0}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4a90e2" />
        <Text style={styles.loadingText}>Loading facilities...</Text>
      </View>
    );
  }

  if (error) {
    return renderErrorState();
  }

  if (!facilities || facilities.length === 0) {
    return renderEmptyState();
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>My Facilities</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate("CreateFacility")}
        >
          <Text style={styles.addButtonText}>+ Add Facility</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.facilitiesList}>{facilities.map(renderFacilityCard)}</View>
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
  facilitiesList: {
    padding: 16,
  },
  facilityCard: {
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
  facilityHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  facilityName: {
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
  facilityAddress: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
  },
  facilityStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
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
