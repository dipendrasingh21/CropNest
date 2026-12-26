import React from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { ProduceLotDto } from "@scs/shared-types";
import { useProduceLotsQuery } from "../../hooks/farmer";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerEmpty,
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "FarmerProduceLots">;

export function FarmerProduceLotsScreen({ navigation }: Props): React.ReactElement {
  const query = useProduceLotsQuery();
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
  return (
    <FarmerScreen>
      <FarmerTitle title="Produce lots" subtitle="Track produce currently owned by your account." />
      <FarmerButton
        label="Add produce lot"
        onPress={() => navigation.navigate("CreateProduceLot")}
      />
      <FlatList
        data={query.data?.items ?? []}
        keyExtractor={(lot) => lot.id}
        ListEmptyComponent={<FarmerEmpty message="No produce lots yet. Add your first lot." />}
        renderItem={({ item }) => (
          <LotRow
            lot={item}
            onPress={() => navigation.navigate("ProduceLotDetails", { lotId: item.id })}
          />
        )}
        scrollEnabled={false}
      />
    </FarmerScreen>
  );
}

function LotRow({ lot, onPress }: { lot: ProduceLotDto; onPress: () => void }): React.ReactElement {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Text style={styles.name}>{lot.crop?.name ?? "Crop"}</Text>
      <Text style={styles.meta}>
        {lot.originalQuantityKg} kg | {lot.status}
      </Text>
      <Text style={styles.open}>Open lot {lot.lotNumber}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { backgroundColor: authColors.white, borderRadius: 12, marginTop: 14, padding: 16 },
  name: { color: authColors.ink, fontSize: 18, fontWeight: "800" },
  meta: { color: authColors.muted, marginTop: 6 },
  open: { color: authColors.tealDark, fontWeight: "700", marginTop: 12 },
});
