import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAuthStore } from "../../stores/auth.store";
import { useOwnerFacilitiesQuery, useOwnerBookingsQuery } from "../../hooks/storage";

type StorageOwnerStackParamList = {
  StorageOwnerProfile: undefined;
  OwnerFacilities: undefined;
  OwnerBookings: undefined;
  CreateFacility: undefined;
};

type NavigationProp = NativeStackNavigationProp<StorageOwnerStackParamList>;

export function StorageOwnerHomeScreen(): React.ReactElement {
  const user = useAuthStore((state) => state.user);
  const navigation = useNavigation<NavigationProp>();

  const { data: facilities, isLoading: facilitiesLoading } = useOwnerFacilitiesQuery();
  const { data: bookingsData, isLoading: bookingsLoading } = useOwnerBookingsQuery();

  const facilitiesCount = facilities?.length ?? 0;
  const activeBookingsCount =
    bookingsData?.items.filter((b) => b.status === "ACTIVE" || b.status === "CONFIRMED").length ??
    0;
  const totalCapacity =
    facilities?.reduce((sum, f) => sum + parseFloat(f.totalCapacityKg || "0"), 0) ?? 0;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>Welcome, {user?.name || "Storage Owner"}</Text>
        <Text style={styles.subtitleText}>Manage your cold storage facilities</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          {facilitiesLoading ? (
            <ActivityIndicator size="small" color="#4a90e2" />
          ) : (
            <Text style={styles.statValue}>{facilitiesCount}</Text>
          )}
          <Text style={styles.statLabel}>Facilities</Text>
        </View>
        <View style={styles.statCard}>
          {bookingsLoading ? (
            <ActivityIndicator size="small" color="#4a90e2" />
          ) : (
            <Text style={styles.statValue}>{activeBookingsCount}</Text>
          )}
          <Text style={styles.statLabel}>Active Bookings</Text>
        </View>
        <View style={styles.statCard}>
          {facilitiesLoading ? (
            <ActivityIndicator size="small" color="#4a90e2" />
          ) : (
            <Text style={styles.statValue}>
              {totalCapacity > 0 ? `${(totalCapacity / 1000).toFixed(1)}t` : "—"}
            </Text>
          )}
          <Text style={styles.statLabel}>Total Capacity</Text>
        </View>
      </View>

      <View style={styles.actionsContainer}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate("OwnerFacilities")}
        >
          <Text style={styles.actionTitle}>View My Facilities</Text>
          <Text style={styles.actionSubtitle}>Manage your storage facilities</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate("OwnerBookings")}
        >
          <Text style={styles.actionTitle}>View Bookings</Text>
          <Text style={styles.actionSubtitle}>Manage facility bookings</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate("CreateFacility")}
        >
          <Text style={styles.actionTitle}>Add New Facility</Text>
          <Text style={styles.actionSubtitle}>Register a new storage facility</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate("StorageOwnerProfile")}
        >
          <Text style={styles.actionTitle}>Profile</Text>
          <Text style={styles.actionSubtitle}>Manage your account settings</Text>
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
  header: {
    padding: 20,
    backgroundColor: "#4a90e2",
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#ffffff",
  },
  subtitleText: {
    fontSize: 16,
    color: "#e0e0e0",
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 20,
    marginTop: -20,
  },
  statCard: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
    width: "30%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#4a90e2",
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
  },
  actionsContainer: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 15,
  },
  actionCard: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  actionSubtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
});
