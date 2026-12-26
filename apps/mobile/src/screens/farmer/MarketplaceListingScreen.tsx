import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMarketplaceListingQuery } from "../../hooks/marketplace";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "MarketplaceListing">;

export function MarketplaceListingScreen({ route, navigation }: Props): React.ReactElement {
  const query = useMarketplaceListingQuery(route.params.listingId);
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
  return (
    <FarmerScreen>
      <FarmerTitle title={listing.lot.crop.name} subtitle={`Lot ${listing.lot.lotNumber}`} />
      <View style={styles.card}>
        <Text style={styles.value}>Available: {listing.quantityKg} kg</Text>
        <Text style={styles.value}>Price: {listing.pricePerKg} / kg</Text>
        <Text style={styles.value}>Grade: {listing.lot.grade?.name ?? "Not listed"}</Text>
        <Text style={styles.value}>Variety: {listing.lot.variety?.name ?? "Not listed"}</Text>
        <Text style={styles.value}>Location: {listing.lot.farm?.district ?? "Not listed"}</Text>
      </View>
      <FarmerButton
        label="Make an offer"
        onPress={() => navigation.navigate("CreateMarketplaceOffer", { listingId: listing.id })}
      />
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: authColors.white, borderRadius: 12, padding: 16 },
  value: { color: authColors.ink, fontSize: 16, marginBottom: 12 },
});
