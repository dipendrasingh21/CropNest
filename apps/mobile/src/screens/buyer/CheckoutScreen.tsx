import React, { useState } from "react";
import { StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCartQuery, useCheckoutCartMutation } from "../../hooks/cart";
import type { BuyerStackParamList } from "../../navigation/BuyerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "../farmer/FarmerUi";

type Props = NativeStackScreenProps<BuyerStackParamList, "Checkout">;

export function CheckoutScreen({ navigation }: Props): React.ReactElement {
  const cartQuery = useCartQuery();
  const checkoutMutation = useCheckoutCartMutation();
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  if (cartQuery.isLoading)
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  if (cartQuery.isError)
    return (
      <FarmerScreen>
        <FarmerTitle title="Checkout" />
        <FarmerError message={farmerErrorMessage(cartQuery.error)} />
        <FarmerButton label="Retry" onPress={() => void cartQuery.refetch()} />
      </FarmerScreen>
    );
  if (orderNumber)
    return (
      <FarmerScreen>
        <FarmerTitle
          title="Order created"
          subtitle="Your order is now available in the existing order and payment flow."
        />
        <Text style={styles.confirmation}>Order {orderNumber}</Text>
        <FarmerButton
          label="Back to marketplace"
          onPress={() => navigation.navigate("Marketplace")}
        />
      </FarmerScreen>
    );
  const cart = cartQuery.data;
  if (!cart || cart.items.length === 0)
    return (
      <FarmerScreen>
        <FarmerTitle title="Checkout" />
        <FarmerError message="Your cart is empty." />
        <FarmerButton label="Back to cart" onPress={() => navigation.navigate("Cart")} />
      </FarmerScreen>
    );
  return (
    <FarmerScreen>
      <FarmerTitle
        title="Confirm order"
        subtitle="The server will recheck availability and calculate the final amount."
      />
      {cart.items.map((item) => (
        <Text key={item.id} style={styles.item}>
          {item.listing.crop.name} · {item.quantityKg} kg · ₹{item.itemSubtotal}
        </Text>
      ))}
      <Text style={styles.total}>Total: ₹{cart.total}</Text>
      {checkoutMutation.isError ? (
        <FarmerError message={farmerErrorMessage(checkoutMutation.error)} />
      ) : null}
      <FarmerButton
        label={checkoutMutation.isPending ? "Creating order..." : "Create Order"}
        disabled={checkoutMutation.isPending}
        onPress={() =>
          checkoutMutation.mutate(undefined, {
            onSuccess: (order) => setOrderNumber(order.orderNumber),
          })
        }
      />
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  item: {
    backgroundColor: authColors.white,
    borderRadius: 10,
    color: authColors.ink,
    fontSize: 16,
    marginBottom: 10,
    padding: 14,
  },
  total: { color: authColors.tealDark, fontSize: 22, fontWeight: "800", marginVertical: 20 },
  confirmation: { color: authColors.ink, fontSize: 18, fontWeight: "700", marginBottom: 24 },
});
