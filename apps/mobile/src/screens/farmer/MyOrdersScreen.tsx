import React from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMyOrdersQuery } from "../../hooks/orders";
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

type Props = NativeStackScreenProps<FarmerStackParamList, "MyOrders">;
export function MyOrdersScreen({ navigation }: Props): React.ReactElement {
  const query = useMyOrdersQuery();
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
  return (
    <FarmerScreen>
      <FarmerTitle title="My orders" subtitle="Orders created from accepted offers." />
      <FlatList
        data={query.data?.items ?? []}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        ListEmptyComponent={<FarmerEmpty message="No orders yet." />}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => navigation.navigate("OrderDetail", { orderId: item.id })}
          >
            <Text style={styles.title}>
              {item.orderNumber} · {item.cropName}
            </Text>
            <Text style={styles.meta}>
              {item.quantityKg} kg · {item.totalAmount} · {item.status}
            </Text>
          </Pressable>
        )}
      />
    </FarmerScreen>
  );
}
const styles = StyleSheet.create({
  card: { backgroundColor: authColors.white, borderRadius: 12, marginTop: 14, padding: 16 },
  title: { color: authColors.ink, fontSize: 17, fontWeight: "800" },
  meta: { color: authColors.muted, marginTop: 6 },
});
