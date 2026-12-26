import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View, Alert } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { ProduceLotDto } from "@scs/shared-types";
import { useProduceLotsQuery } from "../../hooks/farmer";
import { useStorageFacilityChambersQuery, useStorageFacilityQuery } from "../../hooks/storage";
import {
  useCreateBookingMutation,
  useStorageAvailability,
  useStoragePricingEstimate,
} from "../../hooks/bookings";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerButton,
  FarmerEmpty,
  FarmerError,
  FarmerField,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

type Props = NativeStackScreenProps<FarmerStackParamList, "BookStorage">;

export function BookStorageScreen({ navigation, route }: Props): React.ReactElement {
  const { facilityId, chamberId: initialChamberId } = route.params;
  const facility = useStorageFacilityQuery(facilityId);
  const chambers = useStorageFacilityChambersQuery(facilityId);
  const produceLots = useProduceLotsQuery();
  const createBooking = useCreateBookingMutation();

  const [chamberId, setChamberId] = useState<string | undefined>(initialChamberId);
  const [produceLotId, setProduceLotId] = useState<string>("");
  const [quantityKg, setQuantityKg] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  const selectedLot = useMemo(
    () => (produceLots.data?.items ?? []).find((lot) => lot.id === produceLotId),
    [produceLots.data, produceLotId],
  );

  const quantityNum = Number(quantityKg);
  const availabilityParams =
    facilityId && startDate && endDate && quantityNum > 0
      ? { facilityId, chamberId, startAt: startDate, endAt: endDate, quantity: quantityNum }
      : null;

  const availability = useStorageAvailability(
    availabilityParams?.facilityId ?? "",
    availabilityParams
      ? {
          chamberId: availabilityParams.chamberId,
          startAt: availabilityParams.startAt,
          endAt: availabilityParams.endAt,
          quantity: availabilityParams.quantity,
        }
      : { startAt: "", endAt: "", quantity: 0 },
  );
  const pricing = useStoragePricingEstimate(
    availabilityParams?.facilityId ?? "",
    availabilityParams
      ? {
          chamberId: availabilityParams.chamberId,
          startAt: availabilityParams.startAt,
          endAt: availabilityParams.endAt,
          quantity: availabilityParams.quantity,
        }
      : { startAt: "", endAt: "", quantity: 0 },
  );

  if (facility.isLoading || chambers.isLoading || produceLots.isLoading)
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );

  if (facility.isError || chambers.isError || produceLots.isError)
    return (
      <FarmerScreen>
        <FarmerError
          message={farmerErrorMessage(facility.error ?? chambers.error ?? produceLots.error)}
        />
      </FarmerScreen>
    );

  if (!facility.data)
    return (
      <FarmerScreen>
        <FarmerEmpty message="This storage facility is no longer available." />
      </FarmerScreen>
    );

  async function submit(): Promise<void> {
    setError("");
    setSuccess("");
    if (!produceLotId) {
      setError("Please select a produce lot.");
      return;
    }
    if (!quantityNum || quantityNum <= 0) {
      setError("Please enter a valid quantity.");
      return;
    }
    if (!startDate || !endDate) {
      setError("Please enter both start and end dates.");
      return;
    }
    if (!selectedLot) {
      setError("Please select a valid produce lot.");
      return;
    }
    try {
      const result = await createBooking.mutateAsync({
        facilityId,
        chamberId: chamberId || undefined,
        produceLotId,
        cropId: selectedLot.cropId,
        varietyId: selectedLot.varietyId ?? undefined,
        quantityKg: quantityNum,
        startDate,
        endDate,
      });
      setSuccess(`Booking ${result.bookingNumber} created successfully!`);
      Alert.alert("Booking created", `Booking ${result.bookingNumber} created successfully.`, [
        {
          text: "View booking",
          onPress: () => navigation.replace("BookingDetail", { bookingId: result.id }),
        },
        { text: "Back to facility", onPress: () => navigation.goBack(), style: "cancel" },
      ]);
    } catch (requestError) {
      setError(farmerErrorMessage(requestError));
    }
  }

  const submitting = createBooking.isPending;
  const canSubmit =
    !submitting && facilityId && produceLotId && quantityNum > 0 && startDate && endDate;

  return (
    <FarmerScreen>
      <FarmerTitle
        title="Book storage"
        subtitle={`Reserve cold storage at ${facility.data.name}.`}
      />

      <View style={styles.card}>
        <Text style={styles.label}>Facility</Text>
        <Text style={styles.value}>{facility.data.name}</Text>
        <Text style={styles.muted}>
          {[facility.data.village, facility.data.district, facility.data.state]
            .filter(Boolean)
            .join(", ")}
        </Text>
        <Text style={styles.meta}>
          Available: {facility.data.availableCapacityKg} kg / {facility.data.totalCapacityKg} kg
        </Text>
      </View>

      <Text style={styles.sectionLabel}>Chamber</Text>
      {(chambers.data ?? []).length === 0 ? (
        <Text style={styles.muted}>No chambers available.</Text>
      ) : (
        (chambers.data ?? []).map((chamber) => (
          <Choice
            key={chamber.id}
            label={`${chamber.name} — ${chamber.capacityKg} kg (${chamber.status})`}
            selected={chamber.id === chamberId}
            onPress={() => setChamberId(chamber.id === chamberId ? undefined : chamber.id)}
          />
        ))
      )}

      <Text style={styles.sectionLabel}>Produce lot</Text>
      {(produceLots.data?.items ?? []).length === 0 ? (
        <Text style={styles.muted}>No produce lots. Create one before booking storage.</Text>
      ) : (
        (produceLots.data?.items ?? []).map((lot: ProduceLotDto) => (
          <Choice
            key={lot.id}
            label={`${lot.crop?.name ?? "Crop"} — Lot ${lot.lotNumber} (${lot.originalQuantityKg} kg)`}
            selected={lot.id === produceLotId}
            onPress={() => setProduceLotId(lot.id)}
          />
        ))
      )}

      <FarmerField
        label="Quantity (kg)"
        keyboardType="numeric"
        onChangeText={setQuantityKg}
        value={quantityKg}
        placeholder="e.g. 500"
      />
      <FarmerField
        label="Start date (YYYY-MM-DD)"
        onChangeText={setStartDate}
        value={startDate}
        placeholder="e.g. 2026-09-10"
      />
      <FarmerField
        label="End date (YYYY-MM-DD)"
        onChangeText={setEndDate}
        value={endDate}
        placeholder="e.g. 2026-12-10"
      />

      {availability.data ? (
        <View
          style={[
            styles.card,
            availability.data.availabilityStatus === "AVAILABLE"
              ? styles.cardAvailable
              : styles.cardUnavailable,
          ]}
        >
          <Text style={styles.label}>Availability</Text>
          <Text
            style={[
              styles.value,
              availability.data.availabilityStatus === "AVAILABLE"
                ? styles.textAvailable
                : styles.textUnavailable,
            ]}
          >
            {availability.data.availabilityStatus === "AVAILABLE"
              ? "Available for the requested period"
              : "Not enough capacity available"}
          </Text>
          <Text style={styles.meta}>
            Available: {availability.data.availableQuantityKg} kg /{" "}
            {availability.data.totalCapacityKg} kg
          </Text>
        </View>
      ) : null}

      {pricing.data ? (
        <View style={styles.card}>
          <Text style={styles.label}>Estimated pricing</Text>
          <Text style={styles.value}>
            {pricing.data.unitPrice} / {pricing.data.pricingUnit}
          </Text>
          <Text style={styles.meta}>Duration: {pricing.data.durationDays} days</Text>
          <Text style={styles.price}>Estimated total: {pricing.data.estimatedTotal}</Text>
        </View>
      ) : null}

      {success ? (
        <View style={styles.cardSuccess}>
          <Text style={styles.textSuccess}>{success}</Text>
        </View>
      ) : null}
      {error ? <FarmerError message={error} /> : null}
      <FarmerButton
        disabled={!canSubmit}
        label={submitting ? "Creating booking..." : "Submit booking"}
        onPress={submit}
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
  card: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    marginBottom: 18,
    padding: 16,
  },
  cardAvailable: { borderLeftColor: authColors.teal, borderLeftWidth: 4 },
  cardUnavailable: { borderLeftColor: authColors.danger, borderLeftWidth: 4 },
  cardSuccess: {
    backgroundColor: "#ECFDF5",
    borderRadius: 12,
    marginBottom: 16,
    padding: 14,
  },
  sectionLabel: {
    color: authColors.ink,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 6,
    marginTop: 4,
  },
  label: {
    color: authColors.muted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
    textTransform: "uppercase",
  },
  value: { color: authColors.ink, fontSize: 16, fontWeight: "700", marginTop: 4 },
  meta: { color: authColors.muted, fontSize: 13, marginTop: 6 },
  muted: { color: authColors.muted, fontSize: 14, marginTop: 6 },
  price: {
    color: authColors.tealDark,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 10,
  },
  textAvailable: { color: authColors.tealDark },
  textUnavailable: { color: authColors.danger },
  textSuccess: { color: authColors.tealDark, fontSize: 14, fontWeight: "700" },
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
