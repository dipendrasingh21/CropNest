import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  useCartQuery,
  useClearCartMutation,
  useRemoveCartItemMutation,
  useUpdateCartItemMutation,
} from "../../hooks/cart";
import type { BuyerStackParamList } from "../../navigation/BuyerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerEmpty,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "../farmer/FarmerUi";

type Props = NativeStackScreenProps<BuyerStackParamList, "Cart">;

export function CartScreen({ navigation }: Props): React.ReactElement {
  const query = useCartQuery();
  const updateMutation = useUpdateCartItemMutation();
  const removeMutation = useRemoveCartItemMutation();
  const clearMutation = useClearCartMutation();
  if (query.isLoading)
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  if (query.isError)
    return (
      <FarmerScreen>
        <FarmerTitle title="Cart" />
        <FarmerError message={farmerErrorMessage(query.error)} />
        <FarmerButton label="Retry" onPress={() => void query.refetch()} />
      </FarmerScreen>
    );
  const cart = query.data;
  if (!cart || cart.items.length === 0)
    return (
      <FarmerScreen>
        <FarmerTitle title="Cart" subtitle="Your selected produce will appear here." />
        <FarmerEmpty message="No items in your cart" />
        <FarmerButton
          label="Browse marketplace"
          onPress={() => navigation.navigate("Marketplace")}
        />
      </FarmerScreen>
    );
  const mutationError = updateMutation.error ?? removeMutation.error ?? clearMutation.error;
  return (
    <FarmerScreen>
      <FarmerTitle title="Cart" subtitle="Prices and totals are refreshed from the server." />
      {mutationError ? <FarmerError message={farmerErrorMessage(mutationError)} /> : null}
      {cart.items.map((item) => {
        const quantity = Number(item.quantityKg);
        return (
          <View key={item.id} style={styles.item}>
            <View style={styles.itemInfo}>
              <Text style={styles.name}>{item.listing.crop.name}</Text>
              <Text style={styles.meta}>
                ₹{item.pricePerKg} / kg · {item.listing.availableQuantityKg} kg available
              </Text>
              <Text style={styles.subtotal}>₹{item.itemSubtotal}</Text>
            </View>
            <View style={styles.actions}>
              <Pressable
                accessibilityLabel={`Decrease ${item.listing.crop.name} quantity`}
                style={styles.stepper}
                onPress={() =>
                  updateMutation.mutate({
                    itemId: item.id,
                    quantityKg: Math.max(0.001, quantity - 1),
                  })
                }
              >
                <Text style={styles.stepperText}>−</Text>
              </Pressable>
              <Text style={styles.quantity}>{item.quantityKg} kg</Text>
              <Pressable
                accessibilityLabel={`Increase ${item.listing.crop.name} quantity`}
                style={styles.stepper}
                onPress={() => updateMutation.mutate({ itemId: item.id, quantityKg: quantity + 1 })}
              >
                <Text style={styles.stepperText}>+</Text>
              </Pressable>
            </View>
            <Pressable onPress={() => removeMutation.mutate(item.id)}>
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          </View>
        );
      })}
      <View style={styles.totalBlock}>
        <Text style={styles.totalLabel}>Cart total</Text>
        <Text style={styles.total}>₹{cart.total}</Text>
      </View>
      <FarmerButton label="Proceed to Checkout" onPress={() => navigation.navigate("Checkout")} />
      <Pressable disabled={clearMutation.isPending} onPress={() => clearMutation.mutate()}>
        <Text style={styles.clear}>Clear cart</Text>
      </Pressable>
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  item: { backgroundColor: authColors.white, borderRadius: 12, marginBottom: 12, padding: 16 },
  itemInfo: { marginBottom: 14 },
  name: { color: authColors.ink, fontSize: 18, fontWeight: "800" },
  meta: { color: authColors.muted, marginTop: 6 },
  subtotal: { color: authColors.tealDark, fontSize: 16, fontWeight: "800", marginTop: 8 },
  actions: { alignItems: "center", flexDirection: "row" },
  stepper: {
    alignItems: "center",
    borderColor: authColors.border,
    borderRadius: 8,
    borderWidth: 1,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  stepperText: { color: authColors.tealDark, fontSize: 22, fontWeight: "700" },
  quantity: { color: authColors.ink, fontWeight: "700", marginHorizontal: 14 },
  remove: { color: authColors.danger, fontWeight: "700", marginTop: 12 },
  totalBlock: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 18,
  },
  totalLabel: { color: authColors.ink, fontSize: 18, fontWeight: "700" },
  total: { color: authColors.tealDark, fontSize: 22, fontWeight: "800" },
  clear: { color: authColors.danger, fontWeight: "700", padding: 18, textAlign: "center" },
});
