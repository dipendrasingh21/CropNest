import React, { useState } from "react";
import { Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCreateMarketplaceListingMutation } from "../../hooks/marketplace";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerError,
  FarmerField,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "CreateMarketplaceListing">;

export function CreateMarketplaceListingScreen({ route, navigation }: Props): React.ReactElement {
  const mutation = useCreateMarketplaceListingMutation();
  const [quantityKg, setQuantityKg] = useState("");
  const [pricePerKg, setPricePerKg] = useState("");
  const [error, setError] = useState("");
  async function submit(): Promise<void> {
    setError("");
    try {
      const listing = await mutation.mutateAsync({
        produceLotId: route.params.produceLotId,
        quantityKg: Number(quantityKg),
        pricePerKg: Number(pricePerKg),
      });
      navigation.replace("MarketplaceListing", { listingId: listing.id });
    } catch (requestError) {
      setError(farmerErrorMessage(requestError));
    }
  }
  return (
    <FarmerScreen>
      <FarmerTitle title="Create listing" subtitle={`Produce lot ${route.params.produceLotId}`} />
      <Text style={{ color: authColors.muted, marginBottom: 12 }}>
        The listing starts as a draft.
      </Text>
      <FarmerField
        label="Quantity (kg)"
        keyboardType="decimal-pad"
        value={quantityKg}
        onChangeText={setQuantityKg}
      />
      <FarmerField
        label="Price per kg"
        keyboardType="decimal-pad"
        value={pricePerKg}
        onChangeText={setPricePerKg}
      />
      {error ? <FarmerError message={error} /> : null}
      <FarmerButton
        label="Create draft listing"
        disabled={mutation.isPending}
        onPress={() => void submit()}
      />
    </FarmerScreen>
  );
}
