import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useDisputeDetailQuery } from "../../hooks/disputes";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";

type Props = NativeStackScreenProps<FarmerStackParamList, "DisputeDetail">;

export function DisputeDetailScreen({ route }: Props): React.ReactElement {
  const { data: dispute, isLoading, error } = useDisputeDetailQuery(route.params.disputeId);

  if (isLoading) {
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  }

  if (error || !dispute) {
    return (
      <FarmerScreen>
        <FarmerError message={error ? farmerErrorMessage(error) : "Dispute not found"} />
      </FarmerScreen>
    );
  }

  return (
    <FarmerScreen>
      <ScrollView contentContainerStyle={styles.container}>
        <FarmerTitle
          title="Dispute Details"
          subtitle={dispute.orderNumber ? `Order #${dispute.orderNumber}` : undefined}
        />

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Status</Text>
            <View
              style={[
                styles.statusBadge,
                dispute.status === "RESOLVED"
                  ? styles.statusResolved
                  : dispute.status === "REJECTED"
                    ? styles.statusRejected
                    : dispute.status === "ESCALATED"
                      ? styles.statusEscalated
                      : styles.statusOpen,
              ]}
            >
              <Text style={styles.statusText}>{dispute.status.replace("_", " ")}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.section}>
            <Text style={styles.label}>Reason</Text>
            <Text style={styles.valueBold}>{dispute.reason}</Text>
          </View>

          {dispute.description ? (
            <View style={styles.section}>
              <Text style={styles.label}>Description</Text>
              <Text style={styles.value}>{dispute.description}</Text>
            </View>
          ) : null}

          {dispute.resolution ? (
            <View style={[styles.section, styles.resolutionBox]}>
              <Text style={styles.resolutionTitle}>Resolution</Text>
              <Text style={styles.resolutionText}>{dispute.resolution}</Text>
              {dispute.resolvedAt ? (
                <Text style={styles.dateText}>
                  Resolved on: {new Date(dispute.resolvedAt).toLocaleDateString()}
                </Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.divider} />

          {dispute.order ? (
            <View style={styles.section}>
              <Text style={styles.label}>Disputed Order</Text>
              <Text style={styles.value}>Order Number: {dispute.order.orderNumber}</Text>
              <Text style={styles.value}>Total Amount: ₹{dispute.order.totalAmount}</Text>
              <Text style={styles.value}>Order Status: {dispute.order.status}</Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.dateText}>
              Opened on: {new Date(dispute.createdAt).toLocaleString()}
            </Text>
          </View>
        </View>
      </ScrollView>
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 32,
  },
  card: {
    backgroundColor: authColors.white,
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: authColors.border,
    gap: 14,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  divider: {
    height: 1,
    backgroundColor: authColors.border,
    marginVertical: 4,
  },
  section: {
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: authColors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 15,
    color: authColors.ink,
    lineHeight: 22,
  },
  valueBold: {
    fontSize: 16,
    fontWeight: "700",
    color: authColors.ink,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  statusOpen: {
    backgroundColor: "#FEF3C7",
  },
  statusEscalated: {
    backgroundColor: "#FEE2E2",
  },
  statusResolved: {
    backgroundColor: "#D1FAE5",
  },
  statusRejected: {
    backgroundColor: "#F3F4F6",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "800",
    color: authColors.ink,
    letterSpacing: 0.5,
  },
  resolutionBox: {
    backgroundColor: "#F0FDF4",
    borderRadius: 8,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: authColors.teal,
  },
  resolutionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: authColors.tealDark,
    marginBottom: 4,
  },
  resolutionText: {
    fontSize: 14,
    color: authColors.ink,
    lineHeight: 20,
  },
  dateText: {
    fontSize: 12,
    color: authColors.muted,
    marginTop: 4,
  },
});
