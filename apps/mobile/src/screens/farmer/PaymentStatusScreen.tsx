import React from "react";
import { Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMyPaymentQuery } from "../../hooks/payments";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import {
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "PaymentStatus">;
export function PaymentStatusScreen({ route }: Props): React.ReactElement {
  const query = useMyPaymentQuery(route.params.paymentId);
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
  const payment = query.data;
  return (
    <FarmerScreen>
      <FarmerTitle title="Payment status" subtitle={payment.paymentNumber} />
      <Text>
        Amount: {payment.amount} {payment.currency}
      </Text>
      <Text>Status: {payment.status}</Text>
      <Text>Type: {payment.type}</Text>
    </FarmerScreen>
  );
}
