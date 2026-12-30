import React, { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useProduceLotsQuery } from "../../hooks/farmer";
import { useStorageFacilitiesQuery } from "../../hooks/storage";
import { DecisionExplanation } from "../../modules/smart-rate/DecisionExplanation";
import { SmartRateInputForm } from "../../modules/smart-rate/SmartRateInputForm";
import { SmartRateResultCard } from "../../modules/smart-rate/SmartRateResultCard";
import { StorageOptionList } from "../../modules/smart-rate/StorageOptionList";
import { useSmartRateAnalysis } from "../../modules/smart-rate/useSmartRateAnalysis";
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

type Props = NativeStackScreenProps<FarmerStackParamList, "SmartRateAnalysis">;

export function SmartRateAnalysisScreen({ route }: Props): React.ReactElement {
  const lotsQuery = useProduceLotsQuery();
  const facilitiesQuery = useStorageFacilitiesQuery({ page: 1, pageSize: 100 });
  const analysis = useSmartRateAnalysis();
  const [selectedLotId, setSelectedLotId] = useState(route.params?.lotId ?? "");
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null | undefined>();
  const [durationDays, setDurationDays] = useState("");
  const [manualTransportCost, setManualTransportCost] = useState("");
  const lots = lotsQuery.data?.items ?? [];
  const selectedLot = lots.find((lot) => lot.id === selectedLotId);
  const facilities =
    facilitiesQuery.data?.items.filter(
      (facility) => facility.status === "ACTIVE" && facility.verificationStatus === "VERIFIED",
    ) ?? [];

  useEffect(() => {
    if (route.params?.lotId) setSelectedLotId(route.params.lotId);
  }, [route.params?.lotId]);

  function selectLot(lotId: string): void {
    setSelectedLotId(lotId);
    setSelectedFacilityId(undefined);
    setManualTransportCost("");
    analysis.reset();
  }

  function submit(): void {
    if (!selectedLot || !/^[1-9]\d*$/.test(durationDays)) return;
    analysis.mutate({
      lotId: selectedLot.id,
      durationDays: Number(durationDays),
      ...(manualTransportCost.trim() ? { manualTransportCost: Number(manualTransportCost) } : {}),
      ...(selectedFacilityId !== undefined ? { storageFacilityId: selectedFacilityId } : {}),
    });
  }

  if (lotsQuery.isLoading) {
    return (
      <FarmerScreen>
        <FarmerLoading />
        <Text style={styles.loadingText}>Loading your produce lots...</Text>
      </FarmerScreen>
    );
  }
  if (lotsQuery.isError) {
    return (
      <FarmerScreen>
        <FarmerError message={farmerErrorMessage(lotsQuery.error)} />
        <FarmerButton label="Retry" onPress={() => void lotsQuery.refetch()} />
      </FarmerScreen>
    );
  }

  if (lots.length === 0) {
    return (
      <FarmerScreen>
        <FarmerTitle title="Smart Rate" subtitle="Compare selling now with storing your produce." />
        <FarmerEmpty message="Select a produce lot to analyze. Add a lot first to continue." />
      </FarmerScreen>
    );
  }

  const facilitiesError = facilitiesQuery.isError
    ? "Storage facilities could not be loaded. You can still compare sell-now value, but storage costs may be unavailable."
    : undefined;
  const apiErrorStatus = (analysis.error as { status?: number } | null)?.status;
  const apiErrorType = (analysis.error as { type?: string } | null)?.type;
  const analysisError = analysis.isError
    ? apiErrorStatus === 401
      ? "Your session has expired. Sign in again to analyze your produce."
      : apiErrorType === "network" || apiErrorStatus === 0
        ? "Unable to connect. Check your connection and try again."
        : apiErrorStatus === 400 || apiErrorStatus === 422
          ? "The server could not validate this analysis. Check the selected lot and duration."
          : "Something went wrong. Please try again."
    : undefined;

  return (
    <FarmerScreen>
      <FarmerTitle
        title="Smart Rate"
        subtitle="Review current market value against an estimated store option."
      />
      <SmartRateInputForm
        lots={lots}
        selectedLotId={selectedLotId}
        onSelectLot={selectLot}
        facilities={facilities}
        selectedFacilityId={selectedFacilityId}
        onSelectFacility={(facilityId) => {
          setSelectedFacilityId(facilityId);
          analysis.reset();
        }}
        durationDays={durationDays}
        onChangeDuration={(value) => {
          setDurationDays(value);
          analysis.reset();
        }}
        manualTransportCost={manualTransportCost}
        onChangeManualTransportCost={(value) => {
          setManualTransportCost(value);
          analysis.reset();
        }}
        onSubmit={submit}
        isSubmitting={analysis.isPending}
      />
      {facilitiesQuery.isLoading ? (
        <Text style={styles.loadingText}>Loading storage options...</Text>
      ) : null}
      {facilitiesError ? <Text style={styles.warning}>{facilitiesError}</Text> : null}
      {analysis.isPending ? (
        <>
          <FarmerLoading />
          <Text accessibilityRole="progressbar" style={styles.loadingText}>
            Calculating using market, storage and transport data...
          </Text>
        </>
      ) : null}
      {analysisError ? (
        <>
          <FarmerError message={analysisError} />
          {apiErrorStatus !== 401 ? <FarmerButton label="Retry analysis" onPress={submit} /> : null}
        </>
      ) : null}
      {analysis.data ? (
        <>
          {analysis.data.decision.recommendation === "INSUFFICIENT_DATA" ? (
            <FarmerError message="Not enough market/history data or complete costs for a reliable comparison. Try again after more market prices are recorded or select a verified storage facility." />
          ) : null}
          <SmartRateResultCard result={analysis.data} />
          <StorageOptionList result={analysis.data.storeOption} />
          <DecisionExplanation result={analysis.data} />
        </>
      ) : selectedLotId ? (
        <Text style={styles.emptyPrompt}>
          Choose a duration, then compare the current and estimated options.
        </Text>
      ) : (
        <FarmerEmpty message="Select a produce lot to analyze." />
      )}
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  loadingText: {
    color: authColors.muted,
    fontSize: 14,
    marginBottom: 14,
    marginTop: 10,
    textAlign: "center",
  },
  warning: {
    backgroundColor: "#FFF5DC",
    borderRadius: 8,
    color: "#795600",
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
    padding: 12,
  },
  emptyPrompt: { color: authColors.muted, fontSize: 14, lineHeight: 21, marginTop: 14 },
});
