import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuthStore } from "../../stores/auth.store";
import { useTransporterTransportsQuery } from "../../hooks/transport";
import { authColors } from "../auth/AuthLayout";
import { FarmerButton } from "../farmer/FarmerUi";
import type { TransporterStackParamList } from "../../navigation/TransporterNavigator";

type Props = NativeStackScreenProps<TransporterStackParamList, "TransporterHome">;

export function TransporterHomeScreen({ navigation }: Props): React.ReactElement {
  const user = useAuthStore((state) => state.user);
  const query = useTransporterTransportsQuery();

  const transports = query.data ?? [];
  const activeTransports = transports.filter((t) => 
    ["ASSIGNED", "ACCEPTED", "PICKUP_STARTED", "PICKED_UP", "IN_TRANSIT"].includes(t.status)
  ).length;
  const completedTransports = transports.filter((t) => t.status === "DELIVERED").length;
  const pendingTransports = transports.filter((t) => t.status === "ASSIGNED").length;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>Welcome, {user?.name || "Transporter"}</Text>
        <Text style={styles.subtitleText}>Manage your transport assignments</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{activeTransports}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{completedTransports}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{pendingTransports}</Text>
          <Text style={styles.statLabel}>Pending</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your transports</Text>
        <Text style={styles.cardCopy}>
          View and manage your assigned transport jobs.
        </Text>
        <FarmerButton
          label="View my transports"
          onPress={() => navigation.navigate("TransporterTransports")}
        />
      </View>
      <Pressable onPress={() => navigation.navigate("TransporterProfile")} style={styles.link}>
        <Text style={styles.linkText}>Review profile</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    padding: 20,
    backgroundColor: "#2ecc71",
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#ffffff",
  },
  subtitleText: {
    fontSize: 16,
    color: "#e0e0e0",
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 20,
    marginTop: -20,
  },
  statCard: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    width: "30%",
  },
  statValue: {
    color: "#2ecc71",
    fontSize: 20,
    fontWeight: "800",
  },
  statLabel: {
    color: authColors.muted,
    fontSize: 12,
    marginTop: 4,
  },
  card: { backgroundColor: authColors.white, borderRadius: 14, padding: 20 },
  cardTitle: { color: authColors.ink, fontSize: 19, fontWeight: "800" },
  cardCopy: {
    color: authColors.muted,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
    marginTop: 8,
  },
  link: { alignItems: "center", padding: 20 },
  linkText: { color: "#2ecc71", fontSize: 15, fontWeight: "700" },
});