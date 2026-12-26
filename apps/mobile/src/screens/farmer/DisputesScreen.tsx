import React, { useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { DisputeSummaryDto } from "@scs/shared-types";
import { useCreateDisputeMutation, useDisputesQuery } from "../../hooks/disputes";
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
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";

type Props = NativeStackScreenProps<FarmerStackParamList, "Disputes">;

export function DisputesScreen({ route, navigation }: Props): React.ReactElement {
  const initialOrderId = route.params?.orderId ?? "";
  const [showCreate, setShowCreate] = useState<boolean>(Boolean(initialOrderId));
  const [orderId, setOrderId] = useState<string>(initialOrderId);
  const [reason, setReason] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const { data, isLoading, error, refetch, isRefetching } = useDisputesQuery();
  const createMutation = useCreateDisputeMutation();

  const handleCreateDispute = async () => {
    setFormError(null);
    setSuccessMessage(null);

    const trimmedOrderId = orderId.trim();
    const trimmedReason = reason.trim();
    const trimmedDesc = description.trim();

    if (!trimmedOrderId) {
      setFormError("Order ID is required.");
      return;
    }
    if (trimmedReason.length < 3) {
      setFormError("Reason must be at least 3 characters.");
      return;
    }

    try {
      await createMutation.mutateAsync({
        orderId: trimmedOrderId,
        reason: trimmedReason,
        description: trimmedDesc || undefined,
      });
      setSuccessMessage("Dispute raised successfully. Under review by support.");
      setReason("");
      setDescription("");
      if (!initialOrderId) {
        setOrderId("");
      }
      setShowCreate(false);
      void refetch();
    } catch (err: unknown) {
      setFormError(farmerErrorMessage(err));
    }
  };

  if (isLoading) {
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  }

  if (error) {
    return (
      <FarmerScreen>
        <FarmerError message={farmerErrorMessage(error)} />
      </FarmerScreen>
    );
  }

  const disputes = data?.items ?? [];

  return (
    <FarmerScreen>
      <FarmerTitle
        title="Disputes & Resolutions"
        subtitle="Track open and resolved order disputes"
      />

      <Pressable
        style={styles.toggleButton}
        onPress={() => {
          setShowCreate((prev) => !prev);
          setFormError(null);
          setSuccessMessage(null);
        }}
      >
        <Text style={styles.toggleButtonText}>
          {showCreate ? "Cancel Dispute Creation" : "+ Raise New Dispute"}
        </Text>
      </Pressable>

      {successMessage ? (
        <View style={styles.successBanner}>
          <Text style={styles.successText}>{successMessage}</Text>
        </View>
      ) : null}

      {showCreate ? (
        <View style={styles.createCard}>
          <Text style={styles.createTitle}>Raise an Order Dispute</Text>

          {formError ? <FarmerError message={formError} /> : null}

          <FarmerField
            label="Order ID *"
            value={orderId}
            onChangeText={setOrderId}
            placeholder="e.g. order-id"
            autoCapitalize="none"
          />

          <FarmerField
            label="Reason *"
            value={reason}
            onChangeText={setReason}
            placeholder="e.g. Quality mismatch, quantity missing"
          />

          <FarmerField
            label="Description (Optional)"
            value={description}
            onChangeText={setDescription}
            placeholder="Detailed explanation of the issue"
            multiline
            numberOfLines={3}
          />

          <FarmerButton
            label={createMutation.isPending ? "Submitting..." : "Submit Dispute"}
            disabled={createMutation.isPending || !orderId.trim() || !reason.trim()}
            onPress={handleCreateDispute}
          />
        </View>
      ) : null}

      {disputes.length === 0 ? (
        <FarmerEmpty message="No disputes found. Orders are in good standing." />
      ) : (
        <FlatList
          data={disputes}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
          renderItem={({ item }) => (
            <DisputeItem
              dispute={item}
              onPress={() => navigation.navigate("DisputeDetail", { disputeId: item.id })}
            />
          )}
          contentContainerStyle={styles.listContainer}
        />
      )}
    </FarmerScreen>
  );
}

function DisputeItem({
  dispute,
  onPress,
}: {
  dispute: DisputeSummaryDto;
  onPress: () => void;
}): React.ReactElement {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.orderNumber}>
          {dispute.orderNumber ? `Order: ${dispute.orderNumber}` : "Order Dispute"}
        </Text>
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

      <Text style={styles.reason} numberOfLines={2}>
        {dispute.reason}
      </Text>

      {dispute.description ? (
        <Text style={styles.description} numberOfLines={2}>
          {dispute.description}
        </Text>
      ) : null}

      <Text style={styles.date}>
        {new Date(dispute.createdAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toggleButton: {
    backgroundColor: authColors.teal,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    marginBottom: 16,
  },
  toggleButtonText: {
    color: authColors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  successBanner: {
    backgroundColor: "#D1FAE5",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: authColors.teal,
  },
  successText: {
    color: "#065F46",
    fontSize: 14,
    fontWeight: "600",
  },
  createCard: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: authColors.border,
    marginBottom: 20,
    gap: 12,
  },
  createTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: authColors.ink,
    marginBottom: 4,
  },
  listContainer: {
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: authColors.border,
    gap: 8,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderNumber: {
    fontSize: 15,
    fontWeight: "700",
    color: authColors.ink,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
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
    fontSize: 11,
    fontWeight: "800",
    color: authColors.ink,
    letterSpacing: 0.5,
  },
  reason: {
    fontSize: 14,
    fontWeight: "600",
    color: authColors.ink,
  },
  description: {
    fontSize: 13,
    color: authColors.muted,
  },
  date: {
    fontSize: 12,
    color: authColors.muted,
    marginTop: 4,
  },
});
