import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { StorageFacilityDto } from "@scs/shared-types";
import { authColors } from "../../screens/auth/AuthLayout";
import type { SmartRateAnalysisResponse } from "./types";

interface Props {
  facilities?: StorageFacilityDto[];
  selectedFacilityId?: string | null;
  onSelect?: (facilityId?: string | null) => void;
  result?: SmartRateAnalysisResponse["storeOption"];
}

export function StorageOptionList({
  facilities = [],
  selectedFacilityId,
  onSelect,
  result,
}: Props): React.ReactElement {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>
        {result ? "Storage and transport costs" : "Storage facility (optional)"}
      </Text>
      {!result ? (
        <>
          <FacilityRow
            testID="use-linked-facility"
            name="Use the lot's linked facility, if any"
            detail="If no facility is linked, storage will not be included."
            selected={selectedFacilityId === undefined}
            onPress={() => onSelect?.(undefined)}
          />
          <FacilityRow
            testID="skip-storage-facility"
            name="Do not include a facility"
            detail="Storage and transport costs may be unavailable."
            selected={selectedFacilityId === null}
            onPress={() => onSelect?.(null)}
          />
          {facilities.map((facility) => (
            <FacilityRow
              key={facility.id}
              testID={`facility-${facility.id}`}
              name={facility.name}
              detail={`${facility.district}, ${facility.state}`}
              selected={facility.id === selectedFacilityId}
              onPress={() => onSelect?.(facility.id)}
            />
          ))}
        </>
      ) : (
        <View style={styles.resultBlock}>
          {result.selectedFacility ? (
            <>
              <Text style={styles.name}>{result.selectedFacility.name}</Text>
              <Text style={styles.detail}>{result.selectedFacility.address}</Text>
              <CostLine
                label="Crop compatibility"
                value={
                  result.selectedFacility.cropCompatibility === "COMPATIBLE"
                    ? "Compatible"
                    : "Unconfirmed"
                }
              />
            </>
          ) : null}
          <CostLine
            label="Capacity for selected duration"
            value={
              result.capacityAvailability.status === "AVAILABLE"
                ? `${result.capacityAvailability.availableCapacityKg} kg available`
                : result.capacityAvailability.status === "UNAVAILABLE"
                  ? "Not available for this duration"
                  : "Not checked"
            }
          />
          <CostLine
            label="Storage"
            value={
              result.storageCost.status === "AVAILABLE"
                ? `₹${result.storageCost.value}`
                : "Unavailable"
            }
          />
          {result.storageCost.unit ? (
            <Text style={styles.detail}>Rate unit: {result.storageCost.unit}</Text>
          ) : null}
          <CostLine
            label={`Transport · ${result.transportCost.distanceKm ?? "--"} km`}
            value={
              result.transportCost.status === "AVAILABLE"
                ? `₹${result.transportCost.value}`
                : "Unavailable"
            }
          />
          <CostLine
            label="Estimated produce loss"
            value={`${(Number(result.expectedLoss.lossFraction) * 100).toFixed(2)}%`}
          />
          {result.storageCost.reason ? (
            <Text style={styles.detail}>{result.storageCost.reason}</Text>
          ) : null}
          {result.capacityAvailability.reason ? (
            <Text style={styles.detail}>{result.capacityAvailability.reason}</Text>
          ) : null}
          {result.transportCost.reason ? (
            <Text style={styles.detail}>{result.transportCost.reason}</Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

function FacilityRow({
  testID,
  name,
  detail,
  selected,
  onPress,
}: {
  testID?: string;
  name: string;
  detail: string;
  selected: boolean;
  onPress: () => void;
}): React.ReactElement {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.facility, selected ? styles.facilitySelected : undefined]}
    >
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.detail}>{detail}</Text>
    </Pressable>
  );
}

function CostLine({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <View style={styles.costLine}>
      <Text style={styles.detail}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 20 },
  heading: { color: authColors.ink, fontSize: 18, fontWeight: "800", marginBottom: 10 },
  facility: {
    backgroundColor: authColors.white,
    borderColor: authColors.border,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
    padding: 14,
  },
  facilitySelected: { borderColor: authColors.teal, borderWidth: 2 },
  resultBlock: {
    backgroundColor: authColors.white,
    borderColor: authColors.border,
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
  },
  name: { color: authColors.ink, fontSize: 15, fontWeight: "700" },
  detail: { color: authColors.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  costLine: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 7,
  },
  value: {
    color: authColors.ink,
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 12,
    textAlign: "right",
  },
});
