import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMyOrderQuery } from "../../hooks/orders";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "OrderDetail">;
export function OrderDetailScreen({ route, navigation }: Props): React.ReactElement {
  const query = useMyOrderQuery(route.params.orderId);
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
  const order = query.data;
  return (
    <FarmerScreen>
      <FarmerTitle title={`Order ${order.orderNumber}`} subtitle={order.cropName} />
      <View style={styles.card}>
        <Text style={styles.text}>Quantity: {order.quantityKg} kg</Text>
        <Text style={styles.text}>Agreed price: ₹{order.pricePerKg} / kg</Text>
        <Text style={styles.text}>Total: ₹{order.totalAmount}</Text>
        <Text style={styles.text}>Status: {order.status}</Text>
      </View>

      <Pressable
        style={styles.disputeButton}
        onPress={() => navigation.navigate("Disputes", { orderId: order.id })}
      >
        <Text style={styles.disputeButtonText}>Report Issue / Raise Dispute</Text>
      </Pressable>
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: authColors.border,
    gap: 8,
    marginBottom: 16,
  },
  text: {
    fontSize: 14,
    color: authColors.ink,
  },
  disputeButton: {
    backgroundColor: "#FEE2E2",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FCA5A5",
  },
  disputeButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#991B1B",
  },
});
