import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useStorageFacilityQuery } from "../../hooks/storage";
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
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";

type Props = NativeStackScreenProps<FarmerStackParamList, "StorageFacilityDetails">;

export function StorageFacilityDetailsScreen({ route, navigation }: Props): React.ReactElement {
  const { facilityId } = route.params;
  const query = useStorageFacilityQuery(facilityId);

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

  if (!query.data)
    return (
      <FarmerScreen>
        <FarmerEmpty message="This storage facility is no longer available." />
      </FarmerScreen>
    );

  const facility = query.data;

  return (
    <FarmerScreen>
      <FarmerTitle
        title={facility.name}
        subtitle={facility.storageType?.name ?? "Storage details"}
      />
      <View style={styles.card}>
        <Text style={styles.label}>Location</Text>
        <Text style={styles.value}>
          {[facility.village, facility.district, facility.state].filter(Boolean).join(", ")}
        </Text>
        <Text style={styles.label}>Status</Text>
        <Text style={styles.value}>{facility.status}</Text>
        <Text style={styles.label}>Capacity</Text>
        <Text style={styles.value}>
          {facility.availableCapacityKg} kg available / {facility.totalCapacityKg} kg total
        </Text>
        <Text style={styles.label}>Rating & Reviews</Text>
        <Text style={styles.value}>
          {facility.rating != null ? `★ ${Number(facility.rating).toFixed(1)}` : "No ratings yet"} (
          {facility.reviewCount} {facility.reviewCount === 1 ? "review" : "reviews"})
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Chambers</Text>
        {facility.chambers.length === 0 ? (
          <Text style={styles.muted}>No chamber records available.</Text>
        ) : (
          facility.chambers.map((chamber) => (
            <View key={chamber.id} style={styles.itemRow}>
              <Text style={styles.itemName}>{chamber.name}</Text>
              <Text style={styles.itemMeta}>Capacity: {chamber.capacityKg} kg</Text>
              <Text style={styles.itemMeta}>Status: {chamber.status}</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Features</Text>
        {facility.features.length === 0 ? (
          <Text style={styles.muted}>No facility features listed.</Text>
        ) : (
          facility.features.map((item) => (
            <Text key={item.id} style={styles.listItem}>
              • {item.feature?.name ?? "Feature"}
            </Text>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Compatible crops</Text>
        {facility.storageType?.cropCompatibility &&
        facility.storageType.cropCompatibility.length > 0 ? (
          facility.storageType.cropCompatibility.map((compatibility) => (
            <Text key={compatibility.id} style={styles.listItem}>
              • {compatibility.crop?.name ?? "Crop"}
            </Text>
          ))
        ) : (
          <Text style={styles.muted}>No crop compatibility data.</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>Pricing</Text>
        {facility.prices.length === 0 ? (
          <Text style={styles.muted}>No pricing is currently published.</Text>
        ) : (
          facility.prices.map((price) => (
            <Text key={price.id} style={styles.listItem}>
              • {price.name ?? "Standard rate"}: {price.price} / {price.unit}
            </Text>
          ))
        )}
      </View>

      <View style={styles.reviewButtonBox}>
        <FarmerButton
          label={`View & Write Reviews (${facility.reviewCount})`}
          onPress={() =>
            navigation.navigate("FacilityReviews", {
              facilityId,
              facilityName: facility.name,
            })
          }
        />
      </View>

      <FarmerButton
        disabled={facility.status !== "ACTIVE"}
        label={facility.status === "ACTIVE" ? "Book Now" : "Not available for booking"}
        onPress={() => navigation.navigate("BookStorage", { facilityId })}
      />
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  reviewButtonBox: {
    marginBottom: 12,
  },
  card: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    marginBottom: 18,
    padding: 16,
  },
  label: {
    color: authColors.muted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 8,
    textTransform: "uppercase",
  },
  value: { color: authColors.ink, fontSize: 15, marginTop: 4 },
  section: { color: authColors.ink, fontSize: 18, fontWeight: "800", marginBottom: 8 },
  listItem: { color: authColors.ink, fontSize: 14, marginTop: 6 },
  muted: { color: authColors.muted, fontSize: 14 },
  itemRow: {
    borderBottomColor: authColors.surface,
    borderBottomWidth: 1,
    paddingBottom: 10,
    marginBottom: 10,
  },
  itemName: { color: authColors.ink, fontSize: 16, fontWeight: "700" },
  itemMeta: { color: authColors.muted, fontSize: 13, marginTop: 4 },
});
