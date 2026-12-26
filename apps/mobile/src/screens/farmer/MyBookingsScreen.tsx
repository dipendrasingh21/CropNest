import React from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { BookingSummaryDto } from "@scs/shared-types";
import { useMyBookingsQuery } from "../../hooks/bookings";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerEmpty,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "MyBookings">;

const statusStyles: Record<string, { backgroundColor: string; color: string }> = {
  PENDING: { backgroundColor: "#FEF3C7", color: "#92400E" },
  CONFIRMED: { backgroundColor: "#DBEAFE", color: "#1E40AF" },
  ACTIVE: { backgroundColor: "#D1FAE5", color: "#065F46" },
  COMPLETED: { backgroundColor: "#E0E7FF", color: "#3730A3" },
  CANCELLED: { backgroundColor: "#FEE2E2", color: "#991B1B" },
  REJECTED: { backgroundColor: "#FEE2E2", color: "#991B1B" },
  EXPIRED: { backgroundColor: "#F3F4F6", color: "#374151" },
};

function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().slice(0, 10);
}

function getStatusStyle(status: string): { backgroundColor: string; color: string } {
  return statusStyles[status] ?? { backgroundColor: "#F3F4F6", color: "#374151" };
}

export function MyBookingsScreen({ navigation }: Props): React.ReactElement {
  const query = useMyBookingsQuery();

  if (query.isLoading)
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );

  if (query.isError)
    return (
      <FarmerScreen>
        <FarmerError message={farmerErrorMessage(query.error)} />
      </FarmerScreen>
    );

  const items = query.data?.items ?? [];
  return (
    <FarmerScreen>
      <FarmerTitle title="My bookings" subtitle="View and manage your cold storage bookings." />
      <FlatList
        data={items}
        keyExtractor={(booking) => booking.id}
        ListEmptyComponent={
          <FarmerEmpty message="You have no bookings yet. Browse storage facilities to create one." />
        }
        renderItem={({ item }) => (
          <BookingRow
            booking={item}
            onPress={() => navigation.navigate("BookingDetail", { bookingId: item.id })}
          />
        )}
        scrollEnabled={false}
      />
    </FarmerScreen>
  );
}

function BookingRow({
  booking,
  onPress,
}: {
  booking: BookingSummaryDto;
  onPress: () => void;
}): React.ReactElement {
  const statusStyle = getStatusStyle(booking.status);
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Text style={styles.bookingNumber}>{booking.bookingNumber}</Text>
      <Text
        style={[
          styles.statusBadge,
          { backgroundColor: statusStyle.backgroundColor, color: statusStyle.color },
        ]}
      >
        {booking.status}
      </Text>
      <Text style={styles.meta}>Facility ID: {booking.facilityId}</Text>
      <Text style={styles.meta}>
        {formatDate(booking.startDate)} → {formatDate(booking.expectedEndDate)}
      </Text>
      <Text style={styles.meta}>Quantity: {booking.quantityKg} kg</Text>
      <Text style={styles.total}>Total cost: {booking.totalCost}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    marginTop: 14,
    padding: 16,
  },
  bookingNumber: { color: authColors.ink, fontSize: 18, fontWeight: "800" },
  statusBadge: {
    alignSelf: "flex-start",
    borderRadius: 6,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 8,
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  meta: { color: authColors.muted, fontSize: 14, marginTop: 6 },
  total: {
    color: authColors.tealDark,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 12,
  },
});
