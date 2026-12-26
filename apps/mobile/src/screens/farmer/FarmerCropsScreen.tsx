import React from "react";
import { View, StyleSheet, Pressable, Text } from "react-native";
import { useFarmerCropsQuery } from "../../hooks/farmer";
import {
  ScreenContainer,
  SectionHeader,
  Card,
  EmptyState,
  colors,
  typography,
} from "./FarmerDesignSystem";

export function FarmerCropsScreen(): React.ReactElement {
  const query = useFarmerCropsQuery();

  if (query.isLoading) {
    return (
      <ScreenContainer>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          {/* Loading indicator */}
        </View>
      </ScreenContainer>
    );
  }

  if (query.isError) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="⚠️"
          title="Unable to load crops"
          message="There was an issue loading crop data. Please try again."
          action={() => query.refetch()}
          actionLabel="Try Again"
        />
      </ScreenContainer>
    );
  }

  const crops = query.data || [];

  return (
    <ScreenContainer>
      <SectionHeader
        title="Crop Catalog"
        subtitle="Available crops for your produce lots"
      />

      {crops.length === 0 ? (
        <EmptyState
          icon="🌾"
          title="No crops available"
          message="No crops are available right now. Please check back later."
        />
      ) : (
        <View style={styles.cropsList}>
          {crops.map((crop) => (
            <CropCard key={crop.id} crop={crop} />
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}

interface CropCardProps {
  crop: any;
}

function CropCard({ crop }: CropCardProps): React.ReactElement {
  return (
    <Pressable>
      <Card>
        <View style={styles.cardContent}>
          <View style={styles.cropIconContainer}>
            <Text style={styles.cropIcon}>🌾</Text>
          </View>
          <View style={styles.cropInfo}>
            <Text style={[typography.heading4, { color: colors.textPrimary }]}>
              {crop.name}
            </Text>
            {crop.nameHindi && (
              <Text style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 4 }]}>
                {crop.nameHindi}
              </Text>
            )}
            {crop.slug && (
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                {crop.slug}
              </Text>
            )}
          </View>
        </View>
        <View style={styles.cardFooter}>
          <Text style={[typography.body, { color: colors.primary, fontWeight: "700" }]}>
            Select →
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cropsList: {
    marginTop: 16,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  cropIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#FEF3C7",
    justifyContent: "center",
    alignItems: "center",
  },
  cropIcon: {
    fontSize: 24,
  },
  cropInfo: {
    flex: 1,
  },
  cardFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
