import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  useFpoMembersQuery,
  useFpoPayoutsQuery,
  useRequestFpoPayoutMutation,
  useReviewFpoMembershipMutation,
} from "../../hooks/fpo";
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
} from "../farmer/FarmerUi";

export function FpoManagementScreen(): React.ReactElement {
  const members = useFpoMembersQuery();
  const payouts = useFpoPayoutsQuery();
  const review = useReviewFpoMembershipMutation();
  const payoutRequest = useRequestFpoPayoutMutation();
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const reviewMember = async (membershipId: string, status: "APPROVED" | "REJECTED") => {
    setMessage(null);
    try {
      await review.mutateAsync({ membershipId, status });
    } catch (error) {
      setMessage(farmerErrorMessage(error));
    }
  };

  const requestPayout = async () => {
    if (!selectedMember || !amount || !reason.trim()) return;
    setMessage(null);
    try {
      await payoutRequest.mutateAsync({
        memberUserId: selectedMember,
        amount: Number(amount),
        reason: reason.trim(),
      });
      setMessage("Payout request submitted for admin review. No transfer has been initiated.");
      setSelectedMember(null);
      setAmount("");
      setReason("");
    } catch (error) {
      setMessage(farmerErrorMessage(error));
    }
  };

  return (
    <FarmerScreen>
      <FarmerTitle
        title="FPO operations"
        subtitle="Review member requests and submit manual payout requests for admin approval."
      />

      <Text style={styles.sectionTitle}>Membership requests</Text>
      {members.isLoading ? <FarmerLoading /> : null}
      {members.isError ? <FarmerError message={farmerErrorMessage(members.error)} /> : null}
      {members.data?.length === 0 ? (
        <FarmerEmpty message="No members or pending requests yet." />
      ) : null}
      {members.data?.map((member) => (
        <View key={member.id} style={styles.card}>
          <Text style={styles.name}>{member.user.name}</Text>
          <Text style={styles.meta}>
            {member.user.phone ?? member.user.email ?? "Contact details unavailable"}
          </Text>
          <Text style={styles.meta}>Status: {member.status}</Text>
          {member.status === "PENDING" ? (
            <View style={styles.actions}>
              <FarmerButton
                label="Approve"
                disabled={review.isPending}
                onPress={() => void reviewMember(member.id, "APPROVED")}
              />
              <FarmerButton
                label="Reject"
                disabled={review.isPending}
                onPress={() => void reviewMember(member.id, "REJECTED")}
              />
            </View>
          ) : null}
          {member.status === "APPROVED" ? (
            selectedMember === member.userId ? (
              <View style={styles.form}>
                <FarmerField
                  label="Payout amount (INR)"
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                />
                <FarmerField label="Reason" value={reason} onChangeText={setReason} multiline />
                <FarmerButton
                  label={payoutRequest.isPending ? "Submitting..." : "Submit for admin review"}
                  disabled={payoutRequest.isPending}
                  onPress={() => void requestPayout()}
                />
              </View>
            ) : (
              <FarmerButton
                label="Request payout"
                onPress={() => setSelectedMember(member.userId)}
              />
            )
          ) : null}
        </View>
      ))}

      <Text style={styles.sectionTitle}>Payout ledger</Text>
      {payouts.isLoading ? <FarmerLoading /> : null}
      {payouts.isError ? <FarmerError message={farmerErrorMessage(payouts.error)} /> : null}
      {payouts.data?.length === 0 ? (
        <FarmerEmpty message="No payout requests have been submitted." />
      ) : null}
      {payouts.data?.map((payout) => (
        <View key={payout.id} style={styles.card}>
          <Text style={styles.name}>
            {payout.member.name} · ₹{payout.amount}
          </Text>
          <Text style={styles.meta}>{payout.reason}</Text>
          <Text style={styles.meta}>Status: {payout.status}</Text>
          {payout.reviewNote ? (
            <Text style={styles.meta}>Admin note: {payout.reviewNote}</Text>
          ) : null}
          {payout.paymentReference ? (
            <Text style={styles.meta}>Manual payment reference: {payout.paymentReference}</Text>
          ) : null}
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
  sectionTitle: {
    color: authColors.ink,
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 12,
    marginTop: 10,
  },
  card: { backgroundColor: authColors.white, borderRadius: 14, marginBottom: 12, padding: 18 },
  name: { color: authColors.ink, fontSize: 17, fontWeight: "800" },
  meta: { color: authColors.muted, fontSize: 14, marginTop: 6 },
  actions: { gap: 8, marginTop: 10 },
  form: { marginTop: 12 },
  message: { color: authColors.ink, fontSize: 14, marginVertical: 12 },
});
