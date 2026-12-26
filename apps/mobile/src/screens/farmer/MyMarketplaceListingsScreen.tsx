import React from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  useMyMarketplaceListingsQuery,
  useUpdateMarketplaceListingStatusMutation,
} from "../../hooks/marketplace";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerEmpty,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "MyMarketplaceListings">;

export function MyMarketplaceListingsScreen({ navigation }: Props): React.ReactElement {
  const query = useMyMarketplaceListingsQuery();
  const statusMutation = useUpdateMarketplaceListingStatusMutation();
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
      <FarmerTitle title="My listings" subtitle="Manage your marketplace listings." />
      <FarmerButton label="Marketplace" onPress={() => navigation.navigate("Marketplace")} />
      <FlatList
        data={query.data ?? []}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        ListEmptyComponent={<FarmerEmpty message="You have no marketplace listings." />}
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() => navigation.navigate("MarketplaceListing", { listingId: item.id })}
          >
            <Text style={styles.title}>
              {item.lot.crop.name} · {item.quantityKg} kg
            </Text>
            <Text style={styles.meta}>
              {item.status} · {item.pricePerKg} / kg
            </Text>
            {item.status === "DRAFT" || item.status === "PAUSED" ? (
              <FarmerButton
                label="Publish"
                disabled={statusMutation.isPending}
                onPress={() =>
                  void statusMutation.mutateAsync({ listingId: item.id, status: "ACTIVE" })
                }
              />
            ) : null}
            {item.status === "ACTIVE" ? (
              <FarmerButton
                label="Pause"
                disabled={statusMutation.isPending}
                onPress={() =>
                  void statusMutation.mutateAsync({ listingId: item.id, status: "PAUSED" })
                }
              />
            ) : null}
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
