import React, { useState } from "react";
import { Pressable, View, StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { StorageFacilityDto } from "@scs/shared-types";
import { useStorageFacilitiesQuery } from "../../hooks/storage";
import {
  ScreenContainer,
  SectionHeader,
  Card,
  PrimaryButton,
  SecondaryButton,
  InputField,
  EmptyState,
  colors,
  typography,
} from "./FarmerDesignSystem";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";

type Props = NativeStackScreenProps<FarmerStackParamList, "StorageFacilities">;

export function StorageFacilitiesScreen({ navigation }: Props): React.ReactElement {
  const [search, setSearch] = useState("");
  const query = useStorageFacilitiesQuery({ page: 1, pageSize: 50 });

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
          title="Unable to load storage facilities"
          message="There was an issue loading storage facilities. Please try again."
          action={() => query.refetch()}
          actionLabel="Try Again"
        />
      </ScreenContainer>
    );
  }

  const facilities = (query.data?.items ?? []).filter((facility) =>
    `${facility.name} ${facility.village ?? ""} ${facility.district} ${facility.state}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  return (
    <ScreenContainer>
      <SectionHeader
        title="Cold Storage Facilities"
        subtitle="Browse and book available cold storage"
      />

      <View style={styles.controls}>
        <PrimaryButton
          label="📅 My Bookings"
          onPress={() => navigation.navigate("MyBookings")}
        />
        <SecondaryButton
          label="🔄 Refresh"
          onPress={() => void query.refetch()}
        />
      </View>

      <InputField
        label="Search facilities"
        placeholder="Search by name or location..."
        value={search}
        onChangeText={setSearch}
        icon="🔍"
      />

      {facilities.length === 0 ? (
        <EmptyState
          icon="🏢"
          title="No facilities found"
          message={search ? "Try adjusting your search criteria." : "No storage facilities available right now."}
        />
      ) : (
        <View style={styles.facilitiesList}>
          {facilities.map((facility) => (
            <FacilityCard
              key={facility.id}
              facility={facility}
              onPress={() => navigation.navigate("StorageFacilityDetails", { facilityId: facility.id })}
            />
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}

interface FacilityCardProps {
  facility: StorageFacilityDto;
  onPress: () => void;
}

function FacilityCard({ facility, onPress }: FacilityCardProps): React.ReactElement {
  const features = facility.features
    .slice(0, 3)
    .map((feature) => feature.feature?.name ?? "Feature")
    .join(" • ");

  const location = [facility.village, facility.district, facility.state]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable onPress={onPress}>
      <Card>
        <View style={styles.cardHeader}>
          <View style={styles.facilityIcon}>
            <Text style={styles.icon}>🏢</Text>
          </View>
          <View style={styles.facilityInfo}>
            <Text style={[typography.heading4, { color: colors.textPrimary }]}>
              {facility.name}
            </Text>
            <Text style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 4 }]}>
              {facility.storageType?.name ?? "Storage type"}
            </Text>
          </View>
        </View>

        <View style={styles.locationRow}>
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            📍 {location}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBadge}>
            <Text style={[typography.caption, { color: colors.success }]}>
              Available: {facility.availableCapacityKg} kg
            </Text>
          </View>
          <View style={styles.statBadge}>
            <Text style={[typography.caption, { color: colors.info }]}>
              Status: {facility.status}
            </Text>
          </View>
        </View>

        {features && (
          <View style={styles.featuresRow}>
            <Text style={[typography.bodySmall, { color: colors.textPrimary }]}>
              ✨ {features}
            </Text>
          </View>
        )}

        <View style={styles.priceRow}>
          <Text style={[typography.heading4, { color: colors.primary }]}>
            From ₹{facility.prices[0]?.price ?? "—"}
          </Text>
          <Text style={[typography.body, { color: colors.primary, fontWeight: "700" }]}>
            View Details →
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  controls: {
    flexDirection: "row",
    gap: 12,
    marginVertical: 16,
  },
  facilitiesList: {
    marginTop: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 12,
  },
  facilityIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#DBEAFE",
    justifyContent: "center",
    alignItems: "center",
  },
  icon: {
    fontSize: 24,
  },
  facilityInfo: {
    flex: 1,
  },
  locationRow: {
    marginVertical: 8,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    marginVertical: 8,
  },
  statBadge: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  featuresRow: {
    marginVertical: 8,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
