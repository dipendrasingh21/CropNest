import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  useTransporterTransportQuery,
  useUpdateTransportStatusMutation,
} from "../../hooks/transport";
import { authColors } from "../auth/AuthLayout";
import {
  TransporterButton,
  TransporterEmpty,
  TransporterError,
  TransporterLoading,
  TransporterTitle,
  transporterErrorMessage,
} from "./TransporterUi";
import type { TransporterStackParamList } from "../../navigation/TransporterNavigator";

type Props = NativeStackScreenProps<TransporterStackParamList, "TransporterTransportDetail">;

const statusStyles: Record<string, { backgroundColor: string; color: string }> = {
  PENDING: { backgroundColor: "#FEF3C7", color: "#92400E" },
  ASSIGNED: { backgroundColor: "#DBEAFE", color: "#1E40AF" },
  ACCEPTED: { backgroundColor: "#D1FAE5", color: "#065F46" },
  PICKUP_STARTED: { backgroundColor: "#E0E7FF", color: "#3730A3" },
  PICKED_UP: { backgroundColor: "#F3F4F6", color: "#374151" },
  IN_TRANSIT: { backgroundColor: "#FCE7F3", color: "#9D174D" },
  DELIVERED: { backgroundColor: "#D1FAE5", color: "#065F46" },
  CANCELLED: { backgroundColor: "#FEE2E2", color: "#991B1B" },
};

function getStatusStyle(status: string): { backgroundColor: string; color: string } {
  return statusStyles[status] ?? { backgroundColor: "#F3F4F6", color: "#374151" };
}

function formatDate(date: Date | string | null): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().slice(0, 10);
}

// Valid transitions from backend state machine
const validTransitions: Record<string, string[]> = {
  ASSIGNED: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["PICKUP_STARTED", "CANCELLED"],
  PICKUP_STARTED: ["PICKED_UP", "CANCELLED"],
  PICKED_UP: ["IN_TRANSIT"],
  IN_TRANSIT: ["DELIVERED"],
};

function getNextValidStatus(currentStatus: string): string[] {
  return validTransitions[currentStatus] || [];
}

export function TransporterTransportDetailScreen({ route }: Props): React.ReactElement {
  const { transportId } = route.params;
  const query = useTransporterTransportQuery(transportId);
  const updateStatus = useUpdateTransportStatusMutation();

  if (query.isLoading)
    return (
      <View style={styles.container}>
        <TransporterLoading />
      </View>
    );

  if (query.isError)
    return (
      <View style={styles.container}>
        <TransporterError message={transporterErrorMessage(query.error)} />
        <TransporterButton label="Retry" onPress={() => void query.refetch()} />
      </View>
    );

  const transport = query.data;

  if (!transport)
    return (
      <View style={styles.container}>
        <TransporterEmpty message="Transport not found." />
      </View>
    );

  const statusStyle = getStatusStyle(transport.status);
  const nextStatuses = getNextValidStatus(transport.status);

  async function handleStatusUpdate(newStatus: string): Promise<void> {
    try {
      await updateStatus.mutateAsync({ transportId, status: newStatus as any });
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  }

  return (
    <View style={styles.container}>
      <TransporterTitle title="Transport Details" subtitle={`Transport ID: ${transport.id}`} />
      <ScrollView style={styles.scrollContainer}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Status</Text>
          <Text
            style={[
              styles.statusBadge,
              { backgroundColor: statusStyle.backgroundColor, color: statusStyle.color },
            ]}
          >
            {transport.status}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Information</Text>
          <Text style={styles.label}>Order ID</Text>
          <Text style={styles.value}>{transport.orderId || "—"}</Text>
          <Text style={styles.label}>Quantity</Text>
          <Text style={styles.value}>{transport.quantityKg} kg</Text>
          <Text style={styles.label}>Price</Text>
          <Text style={styles.value}>₹{transport.price}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pickup Information</Text>
          <Text style={styles.label}>Pickup Address</Text>
          <Text style={styles.value}>{transport.pickupAddress}</Text>
          <Text style={styles.label}>Pickup Time</Text>
          <Text style={styles.value}>{formatDate(transport.pickupAt)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Information</Text>
          <Text style={styles.label}>Delivery Address</Text>
          <Text style={styles.value}>{transport.deliveryAddress}</Text>
          <Text style={styles.label}>Delivery Time</Text>
          <Text style={styles.value}>{formatDate(transport.deliveredAt)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Vehicle Information</Text>
          <Text style={styles.label}>Vehicle ID</Text>
          <Text style={styles.value}>{transport.vehicleId || "—"}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          <Text style={styles.label}>Created</Text>
          <Text style={styles.value}>{formatDate(transport.createdAt)}</Text>
          <Text style={styles.label}>Last Updated</Text>
          <Text style={styles.value}>{formatDate(transport.updatedAt)}</Text>
        </View>
      </ScrollView>

      {nextStatuses.length > 0 && (
        <>
          {nextStatuses.map((status) => (
            <TransporterButton
              key={status}
              disabled={updateStatus.isPending}
              label={`Mark as ${status.replace(/_/g, " ")}`}
              onPress={() => void handleStatusUpdate(status)}
            />
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 20,
  },
  scrollContainer: {
    flex: 1,
    marginBottom: 20,
  },
  section: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    color: authColors.ink,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  label: {
    color: authColors.muted,
    fontSize: 14,
    marginTop: 8,
    fontWeight: "600",
  },
  value: {
    color: authColors.ink,
    fontSize: 15,
    marginTop: 4,
  },
  statusBadge: {
    alignSelf: "flex-start",
    borderRadius: 6,
    fontSize: 14,
    fontWeight: "700",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
