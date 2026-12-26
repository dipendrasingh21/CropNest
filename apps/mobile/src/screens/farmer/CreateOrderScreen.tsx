import React, { useState } from "react";
import { Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCreateOrderFromOfferMutation } from "../../hooks/orders";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import {
  FarmerButton,
  FarmerError,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "CreateOrder">;
export function CreateOrderScreen({ route, navigation }: Props): React.ReactElement {
  const mutation = useCreateOrderFromOfferMutation();
  const [error, setError] = useState("");
  async function confirm(): Promise<void> {
    try {
      const order = await mutation.mutateAsync({ offerId: route.params.offerId });
      navigation.replace("OrderDetail", { orderId: order.id });
    } catch (requestError) {
      setError(farmerErrorMessage(requestError));
    }
  }
  return (
    <FarmerScreen>
      <FarmerTitle
        title="Create order"
        subtitle="This creates an order from the accepted offer. Payment is not included."
      />
      <Text>Accepted offer: {route.params.offerId}</Text>
      {error ? <FarmerError message={error} /> : null}
      <FarmerButton
        label="Confirm order"
        disabled={mutation.isPending}
        onPress={() => void confirm()}
      />
    </FarmerScreen>
  );
}
