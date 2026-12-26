import React from "react";
import { FlatList, Text, TouchableOpacity, View, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useFarmerTransportsQuery } from "../../hooks/transport";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import {
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";
import type { TransportSummaryDto } from "@scs/shared-types";

type Props = NativeStackScreenProps<FarmerStackParamList, "MyTransports">;
export function MyTransportsScreen({ navigation }: Props): React.ReactElement {
  const query = useFarmerTransportsQuery();
  if (query.isLoading)
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  if (query.isError || !query.data)
    return (
      <FarmerScreen>
        <FarmerError message={farmerErrorMessage(query.error)} />
      </FarmerScreen>
    );
  const transports = query.data;
  return (
    <FarmerScreen>
      <FarmerTitle title="My Transports" subtitle={`${transports.length} transports`} />
      <FlatList
        data={transports}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TransportCard
            transport={item}
            onPress={() => navigation.navigate("TransportStatus", { transportId: item.id })}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No transports yet</Text>
          </View>
        }
      />
    </FarmerScreen>
  );
}

function TransportCard({
  transport,
  onPress,
}: {
  transport: TransportSummaryDto;
  onPress: () => void;
}): React.ReactElement {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.header}>
        <Text style={styles.status}>{transport.status}</Text>
        <Text style={styles.quantity}>{transport.quantityKg} kg</Text>
      </View>
      <Text style={styles.address} numberOfLines={1}>
        From: {transport.pickupAddress}
      </Text>
      <Text style={styles.address} numberOfLines={1}>
        To: {transport.deliveryAddress}
      </Text>
      <Text style={styles.date}>{new Date(transport.createdAt).toLocaleDateString()}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  status: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2563eb",
  },
  quantity: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  address: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
  empty: {
    padding: 32,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#999",
  },
});
