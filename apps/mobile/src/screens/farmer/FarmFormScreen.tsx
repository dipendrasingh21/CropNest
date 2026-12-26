import React, { useEffect, useState } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { farmCreateSchema } from "@scs/validation";
import { useCreateFarmMutation, useFarmQuery, useUpdateFarmMutation } from "../../hooks/farmer";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import {
  FarmerButton,
  FarmerError,
  FarmerField,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props =
  | NativeStackScreenProps<FarmerStackParamList, "CreateFarm">
  | NativeStackScreenProps<FarmerStackParamList, "EditFarm">;

export function FarmFormScreen({ navigation, route }: Props): React.ReactElement {
  const farmId = route.name === "EditFarm" ? route.params.farmId : undefined;
  const existing = useFarmQuery(farmId ?? "");
  const create = useCreateFarmMutation();
  const update = useUpdateFarmMutation();
  const [name, setName] = useState("");
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [totalArea, setTotalArea] = useState("");
  const [areaUnit, setAreaUnit] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!existing.data) return;
    setName(existing.data.name);
    setVillage(existing.data.village ?? "");
    setDistrict(existing.data.district ?? "");
    setState(existing.data.state ?? "");
    setTotalArea(existing.data.totalArea ?? "");
    setAreaUnit(existing.data.areaUnit ?? "");
  }, [existing.data]);

  if (farmId && existing.isLoading)
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  if (farmId && existing.isError)
    return (
      <FarmerScreen>
        <FarmerError message={farmerErrorMessage(existing.error)} />
      </FarmerScreen>
    );

  async function submit(): Promise<void> {
    const parsed = farmCreateSchema.safeParse({
      name,
      village: village || undefined,
      district: district || undefined,
      state: state || undefined,
      totalArea: totalArea || undefined,
      areaUnit: areaUnit || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the farm details.");
      return;
    }
    setError("");
    try {
      const farm = farmId
        ? await update.mutateAsync({ farmId, input: parsed.data })
        : await create.mutateAsync(parsed.data);
      navigation.replace("FarmDetails", { farmId: farm.id });
    } catch (requestError) {
      setError(farmerErrorMessage(requestError));
    }
  }

  return (
    <FarmerScreen>
      <FarmerTitle title={farmId ? "Edit farm" : "Add a farm"} />
      <FarmerField label="Farm name" onChangeText={setName} value={name} />
      <FarmerField label="Village" onChangeText={setVillage} value={village} />
      <FarmerField label="District" onChangeText={setDistrict} value={district} />
      <FarmerField label="State" onChangeText={setState} value={state} />
      <FarmerField
        keyboardType="decimal-pad"
        label="Total area"
        onChangeText={setTotalArea}
        value={totalArea}
      />
      <FarmerField label="Area unit" onChangeText={setAreaUnit} value={areaUnit} />
      {error ? <FarmerError message={error} /> : null}
      <FarmerButton
        disabled={create.isPending || update.isPending}
        label={farmId ? "Save changes" : "Create farm"}
        onPress={() => void submit()}
      />
    </FarmerScreen>
  );
}
