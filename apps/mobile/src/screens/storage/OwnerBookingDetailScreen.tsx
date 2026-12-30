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
import type { BookingStatus } from "@scs/shared-types";
import { useOwnerBookingQuery, useUpdateOwnerBookingStatusMutation } from "../../hooks/storage";

type StorageOwnerStackParamList = {
  OwnerBookingDetail: { bookingId: string };
  OwnerBookings: undefined;
};

type NavigationProp = NativeStackNavigationProp<StorageOwnerStackParamList>;
type RouteProps = RouteProp<StorageOwnerStackParamList, "OwnerBookingDetail">;

export function OwnerBookingDetailScreen(): React.ReactElement {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavigationProp>();
  const { bookingId } = route.params;

  const { data: booking, isLoading, error } = useOwnerBookingQuery(bookingId);
  const updateStatusMutation = useUpdateOwnerBookingStatusMutation();

  const handleStatusUpdate = (newStatus: BookingStatus) => {
    updateStatusMutation.mutate(
      { bookingId, data: { status: newStatus } },
      {
        onSuccess: () => {
          navigation.goBack();
        },
      },
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "CONFIRMED":
      case "ACTIVE":
        return "#4caf50";
      case "PENDING":
        return "#ff9800";
      case "COMPLETED":
        return "#2196f3";
      case "CANCELLED":
      case "REJECTED":
        return "#f44336";
      default:
        return "#9e9e9e";
    }
  };

  const getAvailableActions = (
    currentStatus: string,
  ): { label: string; status: BookingStatus; color: string }[] => {
    switch (currentStatus) {
      case "PENDING":
        return [
          { label: "Confirm", status: "CONFIRMED", color: "#4caf50" },
          { label: "Reject", status: "REJECTED", color: "#f44336" },
        ];
      case "CONFIRMED":
        return [
          { label: "Start Storage", status: "ACTIVE", color: "#4caf50" },
          { label: "Cancel", status: "CANCELLED", color: "#f44336" },
        ];
      case "ACTIVE":
        return [{ label: "Complete", status: "COMPLETED", color: "#2196f3" }];
      default:
        return [];
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4a90e2" />
        <Text style={styles.loadingText}>Loading booking details...</Text>
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Unable to Load Booking</Text>
        <Text style={styles.errorText}>
          {error instanceof Error ? error.message : "Booking not found"}
        </Text>
      </View>
    );
  }

  const availableActions = getAvailableActions(booking.status);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.bookingNumber}>{booking.bookingNumber}</Text>
        <View
          style={[styles.statusBadge, { backgroundColor: `${getStatusColor(booking.status)}20` }]}
        >
          <Text style={[styles.statusText, { color: getStatusColor(booking.status) }]}>
            {booking.status}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Booking Details</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Quantity</Text>
          <Text style={styles.detailValue}>
            {(parseFloat(booking.quantityKg) / 1000).toFixed(1)}t
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Start Date</Text>
          <Text style={styles.detailValue}>{new Date(booking.startDate).toLocaleDateString()}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Expected End</Text>
          <Text style={styles.detailValue}>
            {new Date(booking.expectedEndDate).toLocaleDateString()}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Storage Cost</Text>
          <Text style={styles.detailValue}>₹{parseFloat(booking.storageCost).toFixed(2)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Total Cost</Text>
          <Text style={[styles.detailValue, styles.totalCost]}>
            ₹{parseFloat(booking.totalCost).toFixed(2)}
          </Text>
        </View>
      </View>

      {booking.facility && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Facility</Text>
          <Text style={styles.facilityName}>{booking.facility.name}</Text>
          <Text style={styles.facilityAddress}>
            {booking.facility.address}, {booking.facility.district}
          </Text>
        </View>
      )}

      {booking.chamber && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Chamber</Text>
          <Text style={styles.chamberName}>{booking.chamber.name}</Text>
        </View>
      )}

      {availableActions.length > 0 && (
        <View style={styles.actions}>
          <Text style={styles.actionsTitle}>Available Actions</Text>
          {availableActions.map((action) => (
            <TouchableOpacity
              key={action.status}
              style={[styles.actionButton, { backgroundColor: action.color }]}
              onPress={() => handleStatusUpdate(action.status)}
              disabled={updateStatusMutation.isPending}
            >
              <Text style={styles.actionButtonText}>
                {updateStatusMutation.isPending ? "Processing..." : action.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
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
  bookingNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 14,
    fontWeight: "600",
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
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 16,
    color: "#666",
  },
  detailValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  totalCost: {
    fontSize: 18,
    color: "#4a90e2",
  },
  facilityName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  facilityAddress: {
    fontSize: 14,
    color: "#666",
  },
  chamberName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  actions: {
    padding: 16,
    marginTop: 12,
  },
  actionsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  actionButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 12,
  },
  actionButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
});
