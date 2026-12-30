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
import type { BookingSummaryDto } from "@scs/shared-types";
import { useOwnerBookingsQuery } from "../../hooks/storage";

type StorageOwnerStackParamList = {
  OwnerBookingDetail: { bookingId: string };
};

type NavigationProp = NativeStackNavigationProp<StorageOwnerStackParamList>;

export function OwnerBookingsScreen(): React.ReactElement {
  const navigation = useNavigation<NavigationProp>();
  const { data: bookingsData, isLoading, error, refetch } = useOwnerBookingsQuery();

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No Bookings Yet</Text>
      <Text style={styles.emptyText}>There are no storage bookings for your facilities.</Text>
    </View>
  );

  const renderErrorState = () => (
    <View style={styles.errorContainer}>
      <Text style={styles.errorTitle}>Unable to Load Bookings</Text>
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

  const renderBookingCard = (booking: BookingSummaryDto) => (
    <TouchableOpacity
      key={booking.id}
      style={styles.bookingCard}
      onPress={() => navigation.navigate("OwnerBookingDetail", { bookingId: booking.id })}
    >
      <View style={styles.bookingHeader}>
        <View>
          <Text style={styles.bookingNumber}>{booking.bookingNumber}</Text>
          <Text style={styles.bookingDate}>
            {new Date(booking.startDate).toLocaleDateString()} -{" "}
            {new Date(booking.expectedEndDate).toLocaleDateString()}
          </Text>
        </View>
        <View
          style={[styles.statusBadge, { backgroundColor: `${getStatusColor(booking.status)}20` }]}
        >
          <Text style={[styles.statusText, { color: getStatusColor(booking.status) }]}>
            {booking.status}
          </Text>
        </View>
      </View>
      <View style={styles.bookingDetails}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Quantity</Text>
          <Text style={styles.detailValue}>
            {(parseFloat(booking.quantityKg) / 1000).toFixed(1)}t
          </Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Cost</Text>
          <Text style={styles.detailValue}>₹{parseFloat(booking.totalCost).toFixed(0)}</Text>
        </View>
      </View>
      {booking.facilityId && (
        <Text style={styles.facilityName}>Facility: {booking.facilityId}</Text>
      )}
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4a90e2" />
        <Text style={styles.loadingText}>Loading bookings...</Text>
      </View>
    );
  }

  if (error) {
    return renderErrorState();
  }

  if (!bookingsData?.items || bookingsData.items.length === 0) {
    return renderEmptyState();
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Bookings</Text>
        <Text style={styles.subtitle}>{bookingsData.items.length} bookings</Text>
      </View>
      <View style={styles.bookingsList}>{bookingsData.items.map(renderBookingCard)}</View>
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
  },
  bookingsList: {
    padding: 16,
  },
  bookingCard: {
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
  bookingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  bookingNumber: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  bookingDate: {
    fontSize: 14,
    color: "#666",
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
  bookingDetails: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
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
  facilityName: {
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
