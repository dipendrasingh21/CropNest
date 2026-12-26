import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAddCartItemMutation } from "../../hooks/cart";
import { useMarketplaceListingQuery } from "../../hooks/marketplace";
import type { BuyerStackParamList } from "../../navigation/BuyerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerError,
  FarmerField,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "../farmer/FarmerUi";

type Props = NativeStackScreenProps<BuyerStackParamList, "MarketplaceListing">;

export function BuyerListingScreen({ route, navigation }: Props): React.ReactElement {
  const query = useMarketplaceListingQuery(route.params.listingId);
  const addMutation = useAddCartItemMutation();
  const [quantity, setQuantity] = useState("1");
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
  const listing = query.data;
  const unavailable = listing.status !== "ACTIVE" || Number(listing.quantityKg) <= 0;
  const quantityNumber = Number(quantity);
  function addToCart(): void {
    if (!Number.isFinite(quantityNumber) || quantityNumber <= 0) return;
    addMutation.mutate(
      { listingId: listing.id, quantityKg: quantityNumber },
      { onSuccess: () => navigation.navigate("Cart") },
    );
  }
  return (
    <FarmerScreen>
      <FarmerTitle title={listing.lot.crop.name} subtitle={`Lot ${listing.lot.lotNumber}`} />
      <View style={styles.card}>
        <Text style={styles.value}>Available: {listing.quantityKg} kg</Text>
        <Text style={styles.value}>Current price: ₹{listing.pricePerKg} / kg</Text>
        <Text style={styles.value}>Grade: {listing.lot.grade?.name ?? "Not listed"}</Text>
        <Text style={styles.value}>Variety: {listing.lot.variety?.name ?? "Not listed"}</Text>
        <Text style={styles.value}>Location: {listing.lot.farm?.district ?? "Not listed"}</Text>
      </View>
      {unavailable ? (
        <FarmerError message="This listing is no longer available." />
      ) : (
        <>
          <FarmerField
            label="Quantity (kg)"
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
          />
          {addMutation.isError ? (
            <FarmerError message={farmerErrorMessage(addMutation.error)} />
          ) : null}
          <FarmerButton
            label={addMutation.isPending ? "Adding..." : "Add to Cart"}
            onPress={addToCart}
            disabled={
              addMutation.isPending || !Number.isFinite(quantityNumber) || quantityNumber <= 0
            }
          />
        </>
      )}
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: authColors.white, borderRadius: 12, padding: 16 },
  value: { color: authColors.ink, fontSize: 16, marginBottom: 12 },
});
