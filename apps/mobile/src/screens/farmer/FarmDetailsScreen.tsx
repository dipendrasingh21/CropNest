import React from "react";
import { Alert, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useDeleteFarmMutation, useFarmQuery } from "../../hooks/farmer";
import {
  FarmerButton,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";

type Props = NativeStackScreenProps<FarmerStackParamList, "FarmDetails">;

export function FarmDetailsScreen({ route, navigation }: Props): React.ReactElement {
  const query = useFarmQuery(route.params.farmId);
  const deleteMutation = useDeleteFarmMutation();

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

  function confirmDelete(): void {
    Alert.alert("Delete farm?", "This will also remove its plots. This action cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteMutation.mutate(route.params.farmId, { onSuccess: () => navigation.goBack() });
        },
      },
    ]);
  }

  return (
    <FarmerScreen>
      <FarmerTitle title={query.data.name} subtitle="Farm details" />
      <Text style={{ color: authColors.muted, fontSize: 16, lineHeight: 24 }}>
        {[query.data.village, query.data.district, query.data.state].filter(Boolean).join(", ") ||
          "Location not added"}
      </Text>
      {query.data.totalArea ? (
        <Text style={{ color: authColors.muted, fontSize: 16, marginTop: 8 }}>
          Area: {query.data.totalArea} {query.data.areaUnit ?? ""}
        </Text>
      ) : null}
      <FarmerButton
        label="View plots"
        onPress={() => navigation.navigate("FarmPlots", { farmId: query.data.id })}
      />
      <FarmerButton
        label="Edit farm"
        onPress={() => navigation.navigate("EditFarm", { farmId: query.data.id })}
      />
      <Text style={{ color: authColors.muted, fontSize: 13, marginTop: 14 }}>
        Only your own farm records can be opened here.
      </Text>
      <Text
        onPress={confirmDelete}
        style={{
          color: authColors.danger,
          fontSize: 15,
          fontWeight: "700",
          marginTop: 28,
          paddingVertical: 14,
          textAlign: "center",
        }}
      >
        Delete farm
      </Text>
    </FarmerScreen>
  );
}
