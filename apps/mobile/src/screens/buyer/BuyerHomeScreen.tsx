import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuthStore } from "../../stores/auth.store";
import { useCartQuery } from "../../hooks/cart";
import type { BuyerStackParamList } from "../../navigation/BuyerNavigator";
import { authColors } from "../auth/AuthLayout";
import { FarmerButton, FarmerScreen, FarmerTitle } from "../farmer/FarmerUi";

type Props = NativeStackScreenProps<BuyerStackParamList, "BuyerHome">;

export function BuyerHomeScreen({ navigation }: Props): React.ReactElement {
  const user = useAuthStore((state) => state.user);
  const cartQuery = useCartQuery();
  const itemCount = cartQuery.data?.items.length ?? 0;

  return (
    <FarmerScreen>
      <FarmerTitle
        title={`Hello, ${user?.name ?? "buyer"}`}
        subtitle="Source fresh produce from active marketplace listings."
      />
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your marketplace</Text>
        <Text style={styles.cardCopy}>
          Browse listings, keep your cart current, and confirm orders when you are ready.
        </Text>
        <FarmerButton
          label="Browse marketplace"
          onPress={() => navigation.navigate("Marketplace")}
        />
        <FarmerButton
          label={`Cart${itemCount ? ` (${itemCount})` : ""}`}
          onPress={() => navigation.navigate("Cart")}
        />
      </View>
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: authColors.white, borderRadius: 14, padding: 20 },
  cardTitle: { color: authColors.ink, fontSize: 19, fontWeight: "800" },
  cardCopy: {
    color: authColors.muted,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
    marginTop: 8,
  },
});
