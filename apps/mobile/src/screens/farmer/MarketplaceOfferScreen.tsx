import React from "react";
import { Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCancelMarketplaceOfferMutation, useMyOfferQuery } from "../../hooks/offers";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import {
  FarmerButton,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "MarketplaceOffer">;

export function MarketplaceOfferScreen({ route, navigation }: Props): React.ReactElement {
  const query = useMyOfferQuery(route.params.offerId);
  const cancel = useCancelMarketplaceOfferMutation();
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
  const offer = query.data;
  return (
    <FarmerScreen>
      <FarmerTitle title="Offer" subtitle={offer.listing.lot.crop.name} />
      <Text>Quantity: {offer.quantityKg} kg</Text>
      <Text>Offered price: {offer.offeredPricePerKg} / kg</Text>
      <Text>Status: {offer.status}</Text>
      {offer.status === "PENDING" ? (
        <FarmerButton
          label="Withdraw offer"
          disabled={cancel.isPending}
          onPress={() => void cancel.mutateAsync(offer.id)}
        />
      ) : null}
      {offer.status === "ACCEPTED" ? (
        <FarmerButton
          label="Create order"
          onPress={() => navigation.navigate("CreateOrder", { offerId: offer.id })}
        />
      ) : null}
    </FarmerScreen>
  );
}
