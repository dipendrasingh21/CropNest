import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { Controller, useForm } from "react-hook-form";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { produceLotCreateSchema } from "@scs/validation";
import {
  useCreateProduceLotMutation,
  useFarmerCropsQuery,
  useFarmerCropVarietiesQuery,
  useFarmerGradesQuery,
  useFarmsQuery,
  useProduceLotQuery,
  useUpdateProduceLotMutation,
} from "../../hooks/farmer";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";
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
  | NativeStackScreenProps<FarmerStackParamList, "CreateProduceLot">
  | NativeStackScreenProps<FarmerStackParamList, "EditProduceLot">;
type FormValues = { originalQuantityKg: string; harvestDate: string; estimatedValue: string };

export function ProduceLotFormScreen({ navigation, route }: Props): React.ReactElement {
  const lotId = route.name === "EditProduceLot" ? route.params.lotId : undefined;
  const existing = useProduceLotQuery(lotId ?? "");
  const crops = useFarmerCropsQuery();
  const farms = useFarmsQuery();
  const grades = useFarmerGradesQuery();
  const [cropId, setCropId] = useState("");
  const [varietyId, setVarietyId] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [farmId, setFarmId] = useState("");
  const [error, setError] = useState("");
  const varieties = useFarmerCropVarietiesQuery(cropId);
  const create = useCreateProduceLotMutation();
  const update = useUpdateProduceLotMutation();
  const form = useForm<FormValues>({
    defaultValues: { originalQuantityKg: "", harvestDate: "", estimatedValue: "" },
  });

  useEffect(() => {
    if (!existing.data) return;
    setCropId(existing.data.cropId);
    setVarietyId(existing.data.varietyId ?? "");
    setGradeId(existing.data.gradeId ?? "");
    setFarmId(existing.data.farmId ?? "");
    form.reset({
      originalQuantityKg: existing.data.originalQuantityKg,
      harvestDate: existing.data.harvestDate?.toISOString().slice(0, 10) ?? "",
      estimatedValue: existing.data.estimatedValue ?? "",
    });
  }, [existing.data, form]);

  if (crops.isLoading || farms.isLoading || grades.isLoading || (lotId && existing.isLoading))
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  if (crops.isError || farms.isError || grades.isError || existing.isError)
    return (
      <FarmerScreen>
        <FarmerError
          message={farmerErrorMessage(crops.error ?? farms.error ?? grades.error ?? existing.error)}
        />
      </FarmerScreen>
    );
  async function submit(values: FormValues): Promise<void> {
    const parsed = produceLotCreateSchema.safeParse({
      cropId,
      varietyId: varietyId || undefined,
      gradeId: gradeId || undefined,
      farmId: farmId || undefined,
      originalQuantityKg: values.originalQuantityKg,
      harvestDate: values.harvestDate || undefined,
      estimatedValue: values.estimatedValue || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the lot details.");
      return;
    }
    setError("");
    try {
      if (lotId) {
        await update.mutateAsync({ lotId, input: parsed.data });
        navigation.replace("ProduceLotDetails", { lotId });
      } else {
        const lot = await create.mutateAsync(parsed.data);
        navigation.replace("ProduceLotDetails", { lotId: lot.id });
      }
    } catch (requestError) {
      setError(farmerErrorMessage(requestError));
    }
  }
  const saving = create.isPending || update.isPending;
  return (
    <FarmerScreen>
      <FarmerTitle
        title={lotId ? "Edit produce lot" : "Add produce lot"}
        subtitle="Record the produce before it enters storage."
      />
      <Text style={styles.label}>Crop</Text>
      {(crops.data ?? []).map((crop) => (
        <Choice
          key={crop.id}
          label={crop.name}
          selected={crop.id === cropId}
          onPress={() => {
            setCropId(crop.id);
            setVarietyId("");
          }}
        />
      ))}
      {cropId ? (
        <>
          <Text style={styles.label}>Variety</Text>
          {(varieties.data ?? []).map((item) => (
            <Choice
              key={item.id}
              label={item.name}
              selected={item.id === varietyId}
              onPress={() => setVarietyId(item.id)}
            />
          ))}
        </>
      ) : null}
      <Text style={styles.label}>Grade</Text>
      {(grades.data ?? []).map((item) => (
        <Choice
          key={item.id}
          label={item.name}
          selected={item.id === gradeId}
          onPress={() => setGradeId(item.id)}
        />
      ))}
      <Text style={styles.label}>Farm</Text>
      {(farms.data ?? []).map((item) => (
        <Choice
          key={item.id}
          label={item.name}
          selected={item.id === farmId}
          onPress={() => setFarmId(item.id)}
        />
      ))}
      <Controller
        control={form.control}
        name="originalQuantityKg"
        render={({ field: { onChange, value } }) => (
          <FarmerField
            keyboardType="decimal-pad"
            label="Quantity (kg)"
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      <Controller
        control={form.control}
        name="harvestDate"
        render={({ field: { onChange, value } }) => (
          <FarmerField label="Harvest date (YYYY-MM-DD)" onChangeText={onChange} value={value} />
        )}
      />
      <Controller
        control={form.control}
        name="estimatedValue"
        render={({ field: { onChange, value } }) => (
          <FarmerField
            keyboardType="decimal-pad"
            label="Estimated value (optional)"
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {error ? <FarmerError message={error} /> : null}
      <FarmerButton
        disabled={saving || !cropId}
        label={lotId ? "Save changes" : "Create lot"}
        onPress={() => void form.handleSubmit(submit)()}
      />
    </FarmerScreen>
  );
}

function Choice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}): React.ReactElement {
  return (
    <Pressable onPress={onPress} style={[styles.choice, selected ? styles.selected : undefined]}>
      <Text style={styles.choiceText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { color: authColors.ink, fontSize: 15, fontWeight: "700", marginBottom: 6, marginTop: 12 },
  choice: {
    backgroundColor: authColors.white,
    borderColor: "transparent",
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 6,
    padding: 11,
  },
  selected: { borderColor: authColors.teal, borderWidth: 2 },
  choiceText: { color: authColors.ink },
});
