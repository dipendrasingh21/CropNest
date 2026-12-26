import React from "react";
import { Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useFarmPlotQuery } from "../../hooks/farmer";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import {
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "FarmPlotDetails">;

export function FarmPlotDetailsScreen({ route }: Props): React.ReactElement {
  const query = useFarmPlotQuery(route.params.farmId, route.params.plotId);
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
  return (
    <FarmerScreen>
      <FarmerTitle title={query.data.name ?? "Farm plot"} subtitle="Plot details" />
      <Text>
        {query.data.area ? `${query.data.area} ${query.data.areaUnit ?? ""}` : "Area not added"}
      </Text>
      <Text>{query.data.soilType ?? "Soil type not added"}</Text>
    </FarmerScreen>
  );
}
