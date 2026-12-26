import React from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMyOffersQuery } from "../../hooks/offers";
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

type Props = NativeStackScreenProps<FarmerStackParamList, "MyMarketplaceOffers">;

export function MyMarketplaceOffersScreen({ navigation }: Props): React.ReactElement {
  const query = useMyOffersQuery();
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
      <FarmerTitle title="My offers" subtitle="Track proposals you have submitted." />
      <FlatList
        data={query.data ?? []}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        ListEmptyComponent={<FarmerEmpty message="You have not submitted any offers." />}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => navigation.navigate("MarketplaceOffer", { offerId: item.id })}
          >
            <Text style={styles.title}>{item.listing.lot.crop.name}</Text>
            <Text style={styles.meta}>
              {item.quantityKg} kg · {item.offeredPricePerKg} / kg · {item.status}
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
