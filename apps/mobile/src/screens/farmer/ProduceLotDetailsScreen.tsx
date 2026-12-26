import React from "react";
import { Alert, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  useDeleteProduceLotMutation,
  useProduceLotQuery,
  useUpdateProduceLotStatusMutation,
} from "../../hooks/farmer";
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

type Props = NativeStackScreenProps<FarmerStackParamList, "ProduceLotDetails">;

export function ProduceLotDetailsScreen({ navigation, route }: Props): React.ReactElement {
  const query = useProduceLotQuery(route.params.lotId);
  const deletion = useDeleteProduceLotMutation();
  const statusUpdate = useUpdateProduceLotStatusMutation();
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
  const lot = query.data;
  function remove(): void {
    Alert.alert("Delete produce lot?", "Only a lot that has not entered storage can be deleted.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => void deletion.mutateAsync(lot.id).then(() => navigation.goBack()),
      },
    ]);
  }
  return (
    <FarmerScreen>
      <FarmerTitle title={lot.crop?.name ?? "Produce lot"} subtitle={lot.lotNumber} />
      <Text style={styles.value}>Quantity: {lot.currentQuantityKg} kg</Text>
      <Text style={styles.value}>Status: {lot.status}</Text>
      <Text style={styles.value}>Farm: {lot.farm?.name ?? "Not linked"}</Text>
      <Text style={styles.value}>Variety: {lot.variety?.name ?? "Not selected"}</Text>
      <Text style={styles.value}>Grade: {lot.grade?.name ?? "Not selected"}</Text>
      <FarmerButton
        label="Compare sell or store"
        onPress={() => navigation.navigate("SmartRateAnalysis", { lotId: lot.id })}
      />
      {lot.movements?.map((movement) => (
        <Text key={movement.id} style={styles.movement}>
          {movement.type} {movement.quantityKg ? `- ${movement.quantityKg} kg` : ""}
        </Text>
      ))}
      {lot.status === "CREATED" ? (
        <FarmerButton
          label="Mark as booked"
          disabled={statusUpdate.isPending}
          onPress={() =>
            void statusUpdate.mutateAsync({ lotId: lot.id, input: { status: "BOOKED" } })
          }
        />
      ) : null}
      {lot.status === "CREATED" ? (
        <>
          <FarmerButton
            label="Create marketplace listing"
            onPress={() =>
              navigation.navigate("CreateMarketplaceListing", { produceLotId: lot.id })
            }
          />
          <FarmerButton
            label="Edit lot"
            onPress={() => navigation.navigate("EditProduceLot", { lotId: lot.id })}
          />
          <FarmerButton label="Delete lot" disabled={deletion.isPending} onPress={remove} />
        </>
      ) : null}
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  value: {
    backgroundColor: authColors.white,
    borderRadius: 10,
    color: authColors.ink,
    fontSize: 16,
    marginBottom: 10,
    padding: 14,
  },
  movement: { color: authColors.muted, marginBottom: 6 },
});
