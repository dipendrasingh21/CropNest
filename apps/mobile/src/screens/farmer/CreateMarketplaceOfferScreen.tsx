import React, { useState } from "react";
import { Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCreateMarketplaceOfferMutation } from "../../hooks/offers";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import {
  FarmerButton,
  FarmerError,
  FarmerField,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "CreateMarketplaceOffer">;

export function CreateMarketplaceOfferScreen({ route, navigation }: Props): React.ReactElement {
  const mutation = useCreateMarketplaceOfferMutation();
  const [quantityKg, setQuantityKg] = useState("");
  const [offeredPricePerKg, setOfferedPricePerKg] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(): Promise<void> {
    try {
      const offer = await mutation.mutateAsync({
        listingId: route.params.listingId,
        quantityKg: Number(quantityKg),
        offeredPricePerKg: Number(offeredPricePerKg),
        message: message || undefined,
      });
      navigation.replace("MarketplaceOffer", { offerId: offer.id });
    } catch (requestError) {
      setError(farmerErrorMessage(requestError));
    }
  }
  return (
    <FarmerScreen>
      <FarmerTitle title="Make an offer" subtitle="Offers are proposals; no order is created." />
      <Text>Listing: {route.params.listingId}</Text>
      <FarmerField
        label="Quantity (kg)"
        keyboardType="decimal-pad"
        value={quantityKg}
        onChangeText={setQuantityKg}
      />
      <FarmerField
        label="Offered price per kg"
        keyboardType="decimal-pad"
        value={offeredPricePerKg}
        onChangeText={setOfferedPricePerKg}
      />
      <FarmerField label="Message (optional)" value={message} onChangeText={setMessage} />
      {error ? <FarmerError message={error} /> : null}
      <FarmerButton
        label="Submit offer"
        disabled={mutation.isPending}
        onPress={() => void submit()}
      />
    </FarmerScreen>
  );
}
