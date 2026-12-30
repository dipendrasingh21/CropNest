import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useFpoOrganizationsQuery, useRequestFpoMembershipMutation } from "../../hooks/fpo";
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

type Props = NativeStackScreenProps<FarmerStackParamList, "FpoDirectory">;

export function FpoDirectoryScreen(_props: Props): React.ReactElement {
  const organizations = useFpoOrganizationsQuery();
  const requestMembership = useRequestFpoMembershipMutation();
  const [message, setMessage] = useState<string | null>(null);

  const request = async (fpoId: string) => {
    setMessage(null);
    try {
      await requestMembership.mutateAsync(fpoId);
      setMessage("Membership request submitted. The FPO will review it.");
    } catch (error) {
      setMessage(farmerErrorMessage(error));
    }
  };

  return (
    <FarmerScreen>
      <FarmerTitle
        title="Join an FPO"
        subtitle="Request membership in a verified Farmer Producer Organization."
      />
      {organizations.isLoading ? <FarmerLoading /> : null}
      {organizations.isError ? (
        <FarmerError message={farmerErrorMessage(organizations.error)} />
      ) : null}
      {organizations.data?.length === 0 ? (
        <FarmerEmpty message="No verified FPOs are available right now." />
      ) : null}
      {organizations.data?.map((organization) => (
        <View key={organization.id} style={styles.card}>
          <Text style={styles.name}>{organization.name}</Text>
          <Text style={styles.location}>
            {[organization.village, organization.district, organization.state]
              .filter(Boolean)
              .join(", ") || "Location not listed"}
          </Text>
          <FarmerButton
            label={requestMembership.isPending ? "Submitting..." : "Request membership"}
            disabled={requestMembership.isPending}
            onPress={() => void request(organization.id)}
          />
        </View>
      ))}
      {message ? (
        <Text accessibilityRole="alert" style={styles.message}>
          {message}
        </Text>
      ) : null}
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: authColors.white, borderRadius: 14, marginBottom: 14, padding: 18 },
  name: { color: authColors.ink, fontSize: 18, fontWeight: "800" },
  location: { color: authColors.muted, fontSize: 14, marginBottom: 14, marginTop: 6 },
  message: { color: authColors.ink, fontSize: 14, marginTop: 12 },
});
