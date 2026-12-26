import React, { useState } from "react";
import { View, StyleSheet, Pressable, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMarketplaceListingsQuery } from "../../hooks/marketplace";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import {
  ScreenContainer,
  SectionHeader,
  Card,
  InputField,
  EmptyState,
  colors,
  typography,
} from "./FarmerDesignSystem";

type Props = NativeStackScreenProps<FarmerStackParamList, "Marketplace">;

export function MarketplaceScreen({ navigation }: Props): React.ReactElement {
  const [search, setSearch] = useState("");
  const query = useMarketplaceListingsQuery({ page: 1, pageSize: 50 });

  if (query.isLoading) {
    return (
      <ScreenContainer>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }} />
      </ScreenContainer>
    );
  }

  if (query.isError) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="⚠️"
          title="Unable to load marketplace"
          message="There was an issue loading marketplace listings. Please try again."
          action={() => query.refetch()}
          actionLabel="Try Again"
        />
      </ScreenContainer>
    );
  }

  const listings = (query.data?.items ?? []).filter((listing) =>
    `${listing.lot.crop.name} ${listing.lot.lotNumber} ${listing.lot.farm?.district ?? ""}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  return (
    <ScreenContainer>
      <SectionHeader
        title="Marketplace"
        subtitle="Browse and buy fresh produce from farmers"
      />

      <InputField
        label="Search listings"
        placeholder="Search by crop, lot, or district..."
        value={search}
        onChangeText={setSearch}
        icon="🔍"
      />

      {listings.length === 0 ? (
        <EmptyState
          icon="🛍️"
          title="No listings found"
          message={
            search
              ? "Try adjusting your search criteria."
              : "No active produce listings available right now."
          }
        />
      ) : (
        <View style={styles.listingsList}>
          {listings.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              onPress={() => navigation.navigate("MarketplaceListing", { listingId: item.id })}
            />
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}

interface ListingCardProps {
  listing: any;
  onPress: () => void;
}

function ListingCard({ listing, onPress }: ListingCardProps): React.ReactElement {
  const cropName = listing.lot.crop.name;
  const lotNumber = listing.lot.lotNumber;
  const quantity = listing.quantityKg;
  const pricePerKg = listing.pricePerKg;
  const district = listing.lot.farm?.district ?? "Location not listed";

  return (
    <Pressable onPress={onPress}>
      <Card>
        <View style={styles.cardHeader}>
          <View style={styles.cropIconBox}>
            <Text style={styles.cropIcon}>🥬</Text>
          </View>
          <View style={styles.listingInfo}>
            <Text style={[typography.heading4, { color: colors.textPrimary }]}>
              {cropName}
            </Text>
            <Text style={[typography.bodySmall, { color: colors.textSecondary, marginTop: 4 }]}>
              Lot #{lotNumber} · {quantity} kg available
            </Text>
          </View>
        </View>

        <View style={styles.locationRow}>
          <Text style={[typography.bodySmall, { color: colors.textSecondary }]}>
            📍 {district}
          </Text>
        </View>

        <View style={styles.priceRow}>
          <View>
            <Text style={[typography.caption, { color: colors.textMuted }]}>Price per kg</Text>
            <Text style={[typography.heading3, { color: colors.primary, marginTop: 4 }]}>
              ₹{pricePerKg}
            </Text>
          </View>
          <Text style={[typography.body, { color: colors.primary, fontWeight: "700" }]}>
            View Offer →
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  listingsList: {
    marginTop: 16,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 12,
  },
  cropIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#D1FAE5",
    justifyContent: "center",
    alignItems: "center",
  },
  cropIcon: {
    fontSize: 24,
  },
  listingInfo: {
    flex: 1,
  },
  locationRow: {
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
