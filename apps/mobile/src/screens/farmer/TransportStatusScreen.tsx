import React from "react";
import { Text, View, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useFarmerTransportQuery } from "../../hooks/transport";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import {
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "TransportStatus">;
export function TransportStatusScreen({ route }: Props): React.ReactElement {
  const query = useFarmerTransportQuery(route.params.transportId);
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
  const transport = query.data;
  return (
    <FarmerScreen>
      <FarmerTitle title="Transport status" subtitle={transport.status} />
      <View style={styles.section}>
        <Text style={styles.label}>Status:</Text>
        <Text style={styles.value}>{transport.status}</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.label}>Pickup Address:</Text>
        <Text style={styles.value}>{transport.pickupAddress}</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.label}>Delivery Address:</Text>
        <Text style={styles.value}>{transport.deliveryAddress}</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.label}>Quantity:</Text>
        <Text style={styles.value}>{transport.quantityKg} kg</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.label}>Price:</Text>
        <Text style={styles.value}>₹{transport.price}</Text>
      </View>
      {transport.pickupAt && (
        <View style={styles.section}>
          <Text style={styles.label}>Picked up at:</Text>
          <Text style={styles.value}>{new Date(transport.pickupAt).toLocaleString()}</Text>
        </View>
      )}
      {transport.deliveredAt && (
        <View style={styles.section}>
          <Text style={styles.label}>Delivered at:</Text>
          <Text style={styles.value}>{new Date(transport.deliveredAt).toLocaleString()}</Text>
        </View>
      )}
      <View style={styles.note}>
        <Text style={styles.noteText}>No live tracking is available.</Text>
      </View>
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
    color: "#000",
  },
  note: {
    marginTop: 20,
    padding: 12,
    backgroundColor: "#f0f0f0",
    borderRadius: 8,
  },
  noteText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
});
