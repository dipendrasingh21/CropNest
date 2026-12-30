import React from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { TransportSummaryDto } from "@scs/shared-types";
import { useTransporterTransportsQuery } from "../../hooks/transport";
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

type Props = NativeStackScreenProps<TransporterStackParamList, "TransporterTransports">;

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

export function TransporterTransportsScreen({ navigation }: Props): React.ReactElement {
  const query = useTransporterTransportsQuery();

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

  return (
    <View style={styles.container}>
      <TransporterTitle
        title="My Transports"
        subtitle="View and manage your transport assignments."
      />
      <TransporterButton label="Refresh" onPress={() => void query.refetch()} />
      <FlatList
        data={query.data ?? []}
        keyExtractor={(transport) => transport.id}
        ListEmptyComponent={<TransporterEmpty message="You have no transport assignments yet." />}
        renderItem={({ item }) => (
          <TransportRow
            transport={item}
            onPress={() =>
              navigation.navigate("TransporterTransportDetail", { transportId: item.id })
            }
          />
        )}
        scrollEnabled={false}
      />
    </View>
  );
}

function TransportRow({
  transport,
  onPress,
}: {
  transport: TransportSummaryDto;
  onPress: () => void;
}): React.ReactElement {
  const statusStyle = getStatusStyle(transport.status);
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Text style={styles.orderId}>Order: {transport.orderId || "—"}</Text>
      <Text
        style={[
          styles.statusBadge,
          { backgroundColor: statusStyle.backgroundColor, color: statusStyle.color },
        ]}
      >
        {transport.status}
      </Text>
      <Text style={styles.meta}>Quantity: {transport.quantityKg} kg</Text>
      <Text style={styles.meta}>Price: ₹{transport.price}</Text>
      <Text style={styles.meta}>Pickup: {transport.pickupAddress}</Text>
      <Text style={styles.meta}>Delivery: {transport.deliveryAddress}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 20,
  },
  row: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    marginTop: 14,
    padding: 16,
  },
  orderId: { color: authColors.ink, fontSize: 16, fontWeight: "600" },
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
});
