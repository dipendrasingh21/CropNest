import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useOwnerFacilityQuery, useOwnerFacilityChambersQuery } from "../../hooks/storage";

type StorageOwnerStackParamList = {
  OwnerFacilityDetails: { facilityId: string };
  OwnerChambers: { facilityId: string };
  OwnerPricing: { facilityId: string };
  EditFacility: { facilityId: string };
};

type NavigationProp = NativeStackNavigationProp<StorageOwnerStackParamList>;
type RouteProps = RouteProp<StorageOwnerStackParamList, "OwnerFacilityDetails">;

export function OwnerFacilityDetailsScreen(): React.ReactElement {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavigationProp>();
  const { facilityId } = route.params;

  const { data: facility, isLoading, error } = useOwnerFacilityQuery(facilityId);
  const { data: chambers } = useOwnerFacilityChambersQuery(facilityId);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4a90e2" />
        <Text style={styles.loadingText}>Loading facility details...</Text>
      </View>
    );
  }

  if (error || !facility) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Unable to Load Facility</Text>
        <Text style={styles.errorText}>
          {error instanceof Error ? error.message : "Facility not found"}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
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

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location</Text>
        <Text style={styles.address}>{facility.address}</Text>
        {facility.village && <Text style={styles.address}>{facility.village}</Text>}
        <Text style={styles.address}>
          {facility.district}, {facility.state}
        </Text>
        {facility.pincode && <Text style={styles.address}>PIN: {facility.pincode}</Text>}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Capacity</Text>
        <View style={styles.capacityGrid}>
          <View style={styles.capacityItem}>
            <Text style={styles.capacityLabel}>Total</Text>
            <Text style={styles.capacityValue}>
              {(parseFloat(facility.totalCapacityKg) / 1000).toFixed(1)}t
            </Text>
          </View>
          <View style={styles.capacityItem}>
            <Text style={styles.capacityLabel}>Available</Text>
            <Text style={styles.capacityValue}>
              {(parseFloat(facility.availableCapacityKg) / 1000).toFixed(1)}t
            </Text>
          </View>
          <View style={styles.capacityItem}>
            <Text style={styles.capacityLabel}>Chambers</Text>
            <Text style={styles.capacityValue}>{chambers?.length || 0}</Text>
          </View>
        </View>
      </View>

      {facility.description && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.description}>{facility.description}</Text>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Features</Text>
        <View style={styles.featuresGrid}>
          {facility.powerBackup && <Text style={styles.feature}>✓ Power Backup</Text>}
          {facility.solarPower && <Text style={styles.feature}>✓ Solar Power</Text>}
          {facility.insurance && <Text style={styles.feature}>✓ Insurance</Text>}
          {facility.loadingFacility && <Text style={styles.feature}>✓ Loading Facility</Text>}
          {facility.unloadingFacility && <Text style={styles.feature}>✓ Unloading Facility</Text>}
          {facility.preCooling && <Text style={styles.feature}>✓ Pre-cooling</Text>}
          {facility.grading && <Text style={styles.feature}>✓ Grading</Text>}
          {facility.packing && <Text style={styles.feature}>✓ Packing</Text>}
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate("OwnerChambers", { facilityId })}
        >
          <Text style={styles.actionButtonText}>Manage Chambers</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate("OwnerPricing", { facilityId })}
        >
          <Text style={styles.actionButtonText}>Manage Pricing</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => navigation.navigate("EditFacility", { facilityId })}
        >
          <Text style={styles.editButtonText}>Edit Facility</Text>
        </TouchableOpacity>
      </View>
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
  facilityName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusActive: {
    backgroundColor: "#e8f5e9",
  },
  statusInactive: {
    backgroundColor: "#ffebee",
  },
  statusText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
  section: {
    backgroundColor: "#ffffff",
    padding: 16,
    marginTop: 12,
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  address: {
    fontSize: 16,
    color: "#666",
    marginBottom: 4,
  },
  capacityGrid: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  capacityItem: {
    alignItems: "center",
  },
  capacityLabel: {
    fontSize: 14,
    color: "#999",
    marginBottom: 4,
  },
  capacityValue: {
    fontSize: 20,
    fontWeight: "600",
    color: "#4a90e2",
  },
  description: {
    fontSize: 16,
    color: "#666",
    lineHeight: 24,
  },
  featuresGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  feature: {
    fontSize: 16,
    color: "#4caf50",
    marginRight: 16,
    marginBottom: 8,
  },
  actions: {
    padding: 16,
    marginTop: 12,
  },
  actionButton: {
    backgroundColor: "#4a90e2",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 12,
  },
  editButton: {
    backgroundColor: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#4a90e2",
  },
  actionButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  editButtonText: {
    color: "#4a90e2",
    fontSize: 16,
    fontWeight: "600",
  },
});
