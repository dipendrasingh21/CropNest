import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useAuthStore } from "../../stores/auth.store";
import { authColors } from "../auth/AuthLayout";
import { TransporterButton, TransporterTitle } from "./TransporterUi";

export function TransporterProfileScreen(): React.ReactElement {
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);

  function handleLogout(): void {
    clearSession();
  }

  return (
    <View style={styles.container}>
      <TransporterTitle title="Profile" subtitle="Your account information." />
      <View style={styles.infoCard}>
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{user?.name || "—"}</Text>
        <Text style={styles.label}>Email</Text>
        <Text style={styles.value}>{user?.email || "—"}</Text>
        <Text style={styles.label}>Phone</Text>
        <Text style={styles.value}>{user?.phone || "—"}</Text>
        <Text style={styles.label}>Role</Text>
        <Text style={styles.value}>{user?.role || "—"}</Text>
        <Text style={styles.label}>Status</Text>
        <Text style={styles.value}>{user?.status || "—"}</Text>
        <Text style={styles.label}>Verification Status</Text>
        <Text style={styles.value}>{user?.verificationStatus || "—"}</Text>
      </View>
      <TransporterButton label="Sign out" onPress={handleLogout} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 20,
  },
  infoCard: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  label: {
    color: authColors.muted,
    fontSize: 14,
    marginTop: 12,
    fontWeight: "600",
  },
  value: {
    color: authColors.ink,
    fontSize: 16,
    marginTop: 4,
  },
});
