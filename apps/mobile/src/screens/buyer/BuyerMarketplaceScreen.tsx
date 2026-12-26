import React, { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMarketplaceListingsQuery } from "../../hooks/marketplace";
import type { BuyerStackParamList } from "../../navigation/BuyerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerEmpty,
  FarmerError,
  FarmerField,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "../farmer/FarmerUi";

type Props = NativeStackScreenProps<BuyerStackParamList, "Marketplace">;

export function BuyerMarketplaceScreen({ navigation }: Props): React.ReactElement {
  const [search, setSearch] = useState("");
  const query = useMarketplaceListingsQuery({ page: 1, pageSize: 50 });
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
        <Pressable onPress={() => void query.refetch()}>
          <Text style={styles.retry}>Retry</Text>
        </Pressable>
      </FarmerScreen>
    );
  const listings = (query.data?.items ?? []).filter((listing) =>
    `${listing.lot.crop.name} ${listing.lot.lotNumber} ${listing.lot.farm?.district ?? ""}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <FarmerScreen>
      <FarmerTitle
        title="Marketplace"
        subtitle="Active produce listings with current seller pricing."
      />
      <FarmerField label="Search crop, lot, or district" value={search} onChangeText={setSearch} />
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        ListEmptyComponent={<FarmerEmpty message="No active produce listings found." />}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => navigation.navigate("MarketplaceListing", { listingId: item.id })}
          >
            <Text style={styles.title}>{item.lot.crop.name}</Text>
            <Text style={styles.meta}>
              Lot {item.lot.lotNumber} · {item.quantityKg} kg available
            </Text>
            <Text style={styles.meta}>{item.lot.farm?.district ?? "Location not listed"}</Text>
            <Text style={styles.price}>₹{item.pricePerKg} / kg</Text>
          </Pressable>
        )}
      />
      <Pressable onPress={() => navigation.navigate("Cart")}>
        <Text style={styles.cartLink}>View cart</Text>
      </Pressable>
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: authColors.white, borderRadius: 12, marginTop: 14, padding: 16 },
  title: { color: authColors.ink, fontSize: 18, fontWeight: "800" },
  meta: { color: authColors.muted, marginTop: 6 },
  price: { color: authColors.tealDark, fontSize: 16, fontWeight: "800", marginTop: 10 },
  retry: {
    color: authColors.tealDark,
    fontSize: 15,
    fontWeight: "700",
    padding: 16,
    textAlign: "center",
  },
  cartLink: {
    color: authColors.tealDark,
    fontSize: 15,
    fontWeight: "700",
    padding: 20,
    textAlign: "center",
  },
});
