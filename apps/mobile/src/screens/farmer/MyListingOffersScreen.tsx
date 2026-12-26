import React from "react";
import { FlatList, StyleSheet, Text } from "react-native";
import { useListingOffersQuery, useUpdateListingOfferStatusMutation } from "../../hooks/offers";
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

export function MyListingOffersScreen(): React.ReactElement {
  const query = useListingOffersQuery();
  const update = useUpdateListingOfferStatusMutation();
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
      <FarmerTitle title="Listing offers" subtitle="Review offers on your listings." />
      <FlatList
        data={query.data ?? []}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        ListEmptyComponent={<FarmerEmpty message="No offers received." />}
        renderItem={({ item }) => (
          <Text style={styles.card}>
            {item.listing.lot.crop.name} · {item.quantityKg} kg · {item.offeredPricePerKg} / kg ·{" "}
            {item.status}
            {item.status === "PENDING" ? (
              <>
                <FarmerButton
                  label="Accept"
                  disabled={update.isPending}
                  onPress={() => void update.mutateAsync({ offerId: item.id, status: "ACCEPTED" })}
                />
                <FarmerButton
                  label="Reject"
                  disabled={update.isPending}
                  onPress={() => void update.mutateAsync({ offerId: item.id, status: "REJECTED" })}
                />
              </>
            ) : null}
          </Text>
        )}
      />
    </FarmerScreen>
  );
}
const styles = StyleSheet.create({
  card: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    color: authColors.ink,
    marginTop: 14,
    padding: 16,
  },
});
