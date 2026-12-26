import React, { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { farmPlotCreateSchema } from "@scs/validation";
import {
  useCreateFarmPlotMutation,
  useDeleteFarmPlotMutation,
  useFarmPlotsQuery,
} from "../../hooks/farmer";
import { authColors } from "../auth/AuthLayout";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import {
  FarmerButton,
  FarmerEmpty,
  FarmerError,
  FarmerField,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";
import { Alert } from "react-native";

type Props = NativeStackScreenProps<FarmerStackParamList, "FarmPlots">;

export function FarmerPlotsScreen({ route, navigation }: Props): React.ReactElement {
  const query = useFarmPlotsQuery(route.params.farmId);
  const createMutation = useCreateFarmPlotMutation();
  const deleteMutation = useDeleteFarmPlotMutation();
  const [name, setName] = useState("");
  const [area, setArea] = useState("");
  const [soilType, setSoilType] = useState("");
  const [error, setError] = useState("");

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

  async function addPlot(): Promise<void> {
    const parsed = farmPlotCreateSchema.safeParse({
      name: name || undefined,
      area: area || undefined,
      soilType: soilType || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the plot details.");
      return;
    }
    setError("");
    try {
      await createMutation.mutateAsync({ farmId: route.params.farmId, input: parsed.data });
      setName("");
      setArea("");
      setSoilType("");
    } catch (requestError) {
      setError(farmerErrorMessage(requestError));
    }
  }

  function confirmDelete(plotId: string): void {
    Alert.alert("Delete plot?", "This plot will be removed from the farm.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteMutation.mutate({ farmId: route.params.farmId, plotId }),
      },
    ]);
  }

  return (
    <FarmerScreen>
      <FarmerTitle title="Farm plots" subtitle="Add the basic areas that make up this farm." />
      <FlatList
        data={query.data}
        keyExtractor={(plot) => plot.id}
        ListEmptyComponent={<FarmerEmpty message="No plots added yet. Add your first plot." />}
        renderItem={({ item }) => (
          <Pressable
            onLongPress={() => confirmDelete(item.id)}
            onPress={() =>
              navigation.navigate("FarmPlotDetails", {
                farmId: route.params.farmId,
                plotId: item.id,
              })
            }
            style={styles.row}
          >
            <Text style={styles.name}>{item.name ?? "Unnamed plot"}</Text>
            <Text style={styles.meta}>
              {item.area ? `${item.area} ${item.areaUnit ?? ""}` : "Area not added"}
              {item.soilType ? ` • ${item.soilType}` : ""}
            </Text>
          </Pressable>
        )}
        scrollEnabled={false}
      />
      <Text style={styles.addTitle}>Add plot</Text>
      <FarmerField label="Plot name" onChangeText={setName} value={name} />
      <FarmerField keyboardType="decimal-pad" label="Area" onChangeText={setArea} value={area} />
      <FarmerField label="Soil type" onChangeText={setSoilType} value={soilType} />
      {error ? <FarmerError message={error} /> : null}
      <FarmerButton
        disabled={createMutation.isPending}
        label="Add plot"
        onPress={() => void addPlot()}
      />
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  row: { backgroundColor: authColors.white, borderRadius: 12, marginBottom: 10, padding: 16 },
  name: { color: authColors.ink, fontSize: 17, fontWeight: "800" },
  meta: { color: authColors.muted, fontSize: 14, marginTop: 6 },
  addTitle: {
    color: authColors.ink,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 16,
    marginTop: 22,
  },
});
