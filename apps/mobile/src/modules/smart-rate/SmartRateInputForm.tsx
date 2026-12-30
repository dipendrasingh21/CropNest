import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ProduceLotDto, StorageFacilityDto } from "@scs/shared-types";
import { authColors } from "../../screens/auth/AuthLayout";
import { FarmerButton, FarmerField } from "../../screens/farmer/FarmerUi";
import { StorageOptionList } from "./StorageOptionList";

interface Props {
  lots: ProduceLotDto[];
  selectedLotId: string;
  onSelectLot: (lotId: string) => void;
  facilities: StorageFacilityDto[];
  selectedFacilityId?: string | null;
  onSelectFacility: (facilityId?: string | null) => void;
  durationDays: string;
  onChangeDuration: (value: string) => void;
  manualTransportCost: string;
  onChangeManualTransportCost: (value: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
}

export function SmartRateInputForm({
  lots,
  selectedLotId,
  onSelectLot,
  facilities,
  selectedFacilityId,
  onSelectFacility,
  durationDays,
  onChangeDuration,
  manualTransportCost,
  onChangeManualTransportCost,
  onSubmit,
  isSubmitting,
}: Props): React.ReactElement {
  const selectedLot = lots.find((lot) => lot.id === selectedLotId);
  const validDuration = /^\d+$/.test(durationDays) && Number(durationDays) > 0;

  return (
    <View>
      <Text style={styles.sectionTitle}>Choose a produce lot</Text>
      {lots.length === 0 ? (
        <Text style={styles.hint}>No produce lots are available on your account.</Text>
      ) : (
        lots.map((lot) => {
          const selected = lot.id === selectedLotId;
          return (
            <Pressable
              key={lot.id}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onSelectLot(lot.id)}
              style={[styles.lotRow, selected ? styles.selectedRow : undefined]}
            >
              <Text style={styles.lotName}>{lot.crop?.name ?? "Produce"}</Text>
              <Text style={styles.hint}>
                {lot.currentQuantityKg} kg · {lot.lotNumber}
              </Text>
            </Pressable>
          );
        })
      )}

      {selectedLot ? (
        <View style={styles.lotSummary}>
          <Text style={styles.summaryTitle}>Lot details</Text>
          <SummaryLine label="Crop" value={selectedLot.crop?.name ?? "Not recorded"} />
          <SummaryLine label="Variety" value={selectedLot.variety?.name ?? "Not selected"} />
          <SummaryLine label="Quantity" value={`${selectedLot.currentQuantityKg} kg`} />
          <SummaryLine label="Grade" value={selectedLot.grade?.name ?? "Not recorded"} />
        </View>
      ) : null}

      <FarmerField
        label="Storage duration (days)"
        value={durationDays}
        onChangeText={(value) => onChangeDuration(value.replace(/[^0-9]/g, ""))}
        keyboardType="number-pad"
        placeholder="Enter days"
        accessibilityLabel="Storage duration in days"
      />
      {durationDays.length > 0 && !validDuration ? (
        <Text accessibilityRole="alert" style={styles.validation}>
          Duration must be greater than zero.
        </Text>
      ) : null}

      <StorageOptionList
        facilities={facilities}
        selectedFacilityId={selectedFacilityId}
        onSelect={onSelectFacility}
      />
      {selectedFacilityId ? (
        <FarmerField
          label="Manual transport quote (INR, optional)"
          value={manualTransportCost}
          onChangeText={(value) =>
            onChangeManualTransportCost(value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1"))
          }
          keyboardType="decimal-pad"
          placeholder="Used only if live estimate is unavailable"
          accessibilityLabel="Manual transport quote in rupees"
        />
      ) : null}
      <FarmerButton
        label="Compare sell or store"
        accessibilityLabel="Compare sell or store"
        disabled={!selectedLot || !validDuration || isSubmitting}
        onPress={onSubmit}
      />
    </View>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    color: authColors.ink,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 10,
    marginTop: 8,
  },
  lotRow: {
    backgroundColor: authColors.white,
    borderColor: authColors.border,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
    padding: 14,
  },
  selectedRow: { borderColor: authColors.teal, borderWidth: 2 },
  lotName: { color: authColors.ink, fontSize: 16, fontWeight: "700" },
  hint: { color: authColors.muted, fontSize: 14, lineHeight: 20 },
  lotSummary: {
    backgroundColor: authColors.tealLight,
    borderRadius: 10,
    marginBottom: 20,
    marginTop: 8,
    padding: 14,
  },
  summaryTitle: { color: authColors.ink, fontSize: 15, fontWeight: "800", marginBottom: 7 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  summaryLabel: { color: authColors.muted, fontSize: 14 },
  summaryValue: {
    color: authColors.ink,
    fontSize: 14,
    fontWeight: "600",
    maxWidth: "62%",
    textAlign: "right",
  },
  validation: { color: authColors.danger, fontSize: 13, marginBottom: 12, marginTop: -8 },
});
