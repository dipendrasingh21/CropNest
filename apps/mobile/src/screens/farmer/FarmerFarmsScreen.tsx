import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { FarmDto } from "@scs/shared-types";
import { useFarmsQuery } from "../../hooks/farmer";
import {
  ScreenContainer,
  SectionHeader,
  Card,
  PrimaryButton,
  EmptyState,
  colors,
  typography,
} from "./FarmerDesignSystem";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";

type Props = NativeStackScreenProps<FarmerStackParamList, "FarmerFarms">;

export function FarmerFarmsScreen({ navigation }: Props): React.ReactElement {
  const query = useFarmsQuery();

  if (query.isLoading) {
    return (
      <ScreenContainer>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={typography.body}>Loading farms...</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (query.isError) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="⚠️"
          title="Unable to load farms"
          message="There was an issue loading your farm data. Please try again."
          action={() => query.refetch()}
          actionLabel="Try Again"
        />
      </ScreenContainer>
    );
  }

  const farms = query.data || [];

  return (
    <ScreenContainer>
      <SectionHeader
        title="Your Farms"
        subtitle="Manage and view all your registered farms"
      />

      {farms.length === 0 ? (
        <EmptyState
          icon="🌾"
          title="No farms yet"
          message="Start by adding your first farm to get started."
          action={() => navigation.navigate("CreateFarm")}
          actionLabel="Add Your First Farm"
        />
      ) : (
        <>
          <PrimaryButton
            label="🌾 Add a New Farm"
            onPress={() => navigation.navigate("CreateFarm")}
          />

          <View style={styles.farmsList}>
            {farms.map((farm) => (
              <FarmCard
                key={farm.id}
                farm={farm}
                onPress={() => navigation.navigate("FarmDetails", { farmId: farm.id })}
              />
            ))}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}

interface FarmCardProps {
  farm: FarmDto;
  onPress: () => void;
}

function FarmCard({ farm, onPress }: FarmCardProps): React.ReactElement {
  const location = [farm.village, farm.district, farm.state]
    .filter(Boolean)
    .join(", ") || "Location not added";

  return (
    <Pressable onPress={onPress}>
      <Card>
        <View style={styles.cardHeader}>
          <View style={styles.farmIcon}>
            <Text style={styles.icon}>🌾</Text>
          </View>
          <View style={styles.farmInfo}>
            <Text style={[typography.heading4, { color: colors.textPrimary }]}>
              {farm.name}
            </Text>
            <Text style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 4 }]}>
              📍 {location}
            </Text>
          </View>
        </View>
        <View style={styles.cardFooter}>
          <Text style={[typography.body, { color: colors.primary, fontWeight: "700" }]}>
            View Details →
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  farmsList: {
    marginTop: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  farmIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#D1FAE5",
    justifyContent: "center",
    alignItems: "center",
  },
  icon: {
    fontSize: 24,
  },
  farmInfo: {
    flex: 1,
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
