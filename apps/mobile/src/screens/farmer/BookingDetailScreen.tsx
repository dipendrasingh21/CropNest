import React, { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { BookingStatus } from "@scs/shared-types";
import { useBookingDetailQuery, useCancelBookingMutation } from "../../hooks/bookings";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerEmpty,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "BookingDetail">;

const statusStyles: Record<string, { backgroundColor: string; color: string }> = {
  PENDING: { backgroundColor: "#FEF3C7", color: "#92400E" },
  CONFIRMED: { backgroundColor: "#DBEAFE", color: "#1E40AF" },
  ACTIVE: { backgroundColor: "#D1FAE5", color: "#065F46" },
  COMPLETED: { backgroundColor: "#E0E7FF", color: "#3730A3" },
  CANCELLED: { backgroundColor: "#FEE2E2", color: "#991B1B" },
  REJECTED: { backgroundColor: "#FEE2E2", color: "#991B1B" },
  EXPIRED: { backgroundColor: "#F3F4F6", color: "#374151" },
};

const cancellableStatuses: BookingStatus[] = ["PENDING", "CONFIRMED", "ACTIVE"];

function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().slice(0, 10);
}

function getStatusStyle(status: string): { backgroundColor: string; color: string } {
  return statusStyles[status] ?? { backgroundColor: "#F3F4F6", color: "#374151" };
}

export function BookingDetailScreen({ navigation, route }: Props): React.ReactElement {
  const { bookingId } = route.params;
  const query = useBookingDetailQuery(bookingId);
  const cancelMutation = useCancelBookingMutation();
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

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

  if (!query.data)
    return (
      <FarmerScreen>
        <FarmerEmpty message="This booking is no longer available." />
      </FarmerScreen>
    );

  const booking = query.data;
  const statusStyle = getStatusStyle(booking.status);
  const canCancel = cancellableStatuses.includes(booking.status);

  async function handleCancel(): Promise<void> {
    setError("");
    setSuccess("");
    Alert.alert(
      "Cancel booking",
      `Are you sure you want to cancel booking ${booking.bookingNumber}? This action cannot be undone.`,
      [
        { text: "Keep booking", style: "cancel" },
        {
          text: "Cancel booking",
          style: "destructive",
          onPress: async () => {
            try {
              await cancelMutation.mutateAsync(bookingId);
              setSuccess("Booking cancelled successfully.");
              Alert.alert("Cancelled", "Your booking has been cancelled.", [
                { text: "OK", onPress: () => navigation.goBack() },
              ]);
            } catch (requestError) {
              setError(farmerErrorMessage(requestError));
            }
          },
        },
      ],
    );
  }

  return (
    <FarmerScreen>
      <FarmerTitle title={booking.bookingNumber} subtitle="Booking details" />

      <View style={[styles.card, styles.cardHeader]}>
        <Text
          style={[
            styles.statusBadge,
            { backgroundColor: statusStyle.backgroundColor, color: statusStyle.color },
          ]}
        >
          {booking.status}
        </Text>
        <Text style={styles.createdLabel}>Created</Text>
        <Text style={styles.createdValue}>{formatDate(booking.createdAt)}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Storage facility</Text>
        <Text style={styles.valueBold}>{booking.facility?.name ?? "Facility"}</Text>
        <Text style={styles.muted}>
          {[booking.facility?.address, booking.facility?.district, booking.facility?.state]
            .filter(Boolean)
            .join(", ")}
        </Text>
        {booking.chamber ? <Text style={styles.meta}>Chamber: {booking.chamber.name}</Text> : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Produce</Text>
        {booking.produceLot ? (
          <>
            <Text style={styles.valueBold}>Lot {booking.produceLot.lotNumber}</Text>
            <Text style={styles.meta}>
              Current quantity: {booking.produceLot.currentQuantityKg} kg
            </Text>
          </>
        ) : (
          <Text style={styles.muted}>No produce lot linked.</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Booking details</Text>
        <Text style={styles.label}>Quantity</Text>
        <Text style={styles.value}>{booking.quantityKg} kg</Text>
        <Text style={styles.label}>Start date</Text>
        <Text style={styles.value}>{formatDate(booking.startDate)}</Text>
        <Text style={styles.label}>Expected end date</Text>
        <Text style={styles.value}>{formatDate(booking.expectedEndDate)}</Text>
        <Text style={styles.label}>Storage cost</Text>
        <Text style={styles.value}>{booking.storageCost}</Text>
        <Text style={styles.label}>Total cost</Text>
        <Text style={styles.price}>{booking.totalCost}</Text>
      </View>

      {booking.pricing ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Pricing breakdown</Text>
          <Text style={styles.label}>Rate</Text>
          <Text style={styles.value}>
            {booking.pricing.unitPrice} / {booking.pricing.pricingUnit}
          </Text>
          <Text style={styles.label}>Duration</Text>
          <Text style={styles.value}>{booking.pricing.durationDays} days</Text>
          <Text style={styles.label}>Quantity billed</Text>
          <Text style={styles.value}>{booking.pricing.requestedQuantityKg} kg</Text>
          <Text style={styles.label}>Estimated total</Text>
          <Text style={styles.price}>{booking.pricing.estimatedTotal}</Text>
        </View>
      ) : null}

      {success ? (
        <View style={styles.cardSuccess}>
          <Text style={styles.textSuccess}>{success}</Text>
        </View>
      ) : null}
      {error ? <FarmerError message={error} /> : null}

      <View style={styles.actionBox}>
        <FarmerButton
          label="Live Chamber Conditions (IoT)"
          onPress={() =>
            navigation.navigate("ChamberTelemetry", {
              facilityId: booking.facilityId,
              chamberId: booking.chamberId ?? undefined,
              chamberName: booking.chamber?.name,
              facilityName: booking.facility?.name,
            })
          }
        />
      </View>

      {canCancel ? (
        <FarmerButton
          disabled={cancelMutation.isPending}
          label={cancelMutation.isPending ? "Cancelling..." : "Cancel booking"}
          onPress={handleCancel}
        />
      ) : null}
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  actionBox: {
    marginBottom: 12,
  },
  card: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    marginBottom: 18,
    padding: 16,
  },
  cardHeader: { alignItems: "center" },
  cardSuccess: {
    backgroundColor: "#ECFDF5",
    borderRadius: 12,
    marginBottom: 16,
    padding: 14,
  },
  statusBadge: {
    borderRadius: 8,
    fontSize: 13,
    fontWeight: "800",
    overflow: "hidden",
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  createdLabel: {
    color: authColors.muted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 14,
    textTransform: "uppercase",
  },
  createdValue: { color: authColors.ink, fontSize: 14, marginTop: 4 },
  sectionTitle: {
    color: authColors.ink,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 10,
  },
  label: {
    color: authColors.muted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 10,
    textTransform: "uppercase",
  },
  value: { color: authColors.ink, fontSize: 15, marginTop: 4 },
  valueBold: { color: authColors.ink, fontSize: 17, fontWeight: "800" },
  meta: { color: authColors.muted, fontSize: 13, marginTop: 6 },
  muted: { color: authColors.muted, fontSize: 14 },
  price: {
    color: authColors.tealDark,
    fontSize: 18,
    fontWeight: "800",
    marginTop: 4,
  },
  textSuccess: { color: authColors.tealDark, fontSize: 14, fontWeight: "700" },
});
