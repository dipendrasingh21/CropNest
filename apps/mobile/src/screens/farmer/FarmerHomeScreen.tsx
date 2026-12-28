/**
 * Farmer Home Screen - Figma #01 Design Implementation
 * Updated with Figma components library and design system
 */
import React from "react";
import { View, Text, StyleSheet } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuthStore } from "../../stores/auth.store";
import {
  Header,
  ActionCard,
  Metric,
  InfoCard,
  ScreenContainer,
  PrimaryButton,
  colors,
  spacing,
  typography,
} from "./FarmerUi";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";

type Props = NativeStackScreenProps<FarmerStackParamList, "FarmerHome">;

export function FarmerHomeScreen({ navigation }: Props): React.ReactElement {
  const user = useAuthStore((state) => state.user);
  const userName = user?.name ?? "Farmer";

  return (
    <ScreenContainer>
      {/* Header - Figma Design */}
      <Header
        title={`Namaste, ${userName} 👋`}
        subtitle="Your harvest, better connected."
        onMenu={() => {}}
      />

      {/* Farm Overview Card */}
      <View style={styles.section}>
        <View style={[styles.card, styles.farmCard]}>
          <Text style={styles.farmLabel}>Your farm today</Text>
          <Text style={styles.farmValue}>3.8 tonnes</Text>
          <Text style={styles.farmSubtitle}>Produce ready to track</Text>
          <PrimaryButton
            label="View farm summary"
            onPress={() => navigation.navigate("FarmerFarms")}
          />
        </View>
      </View>

      {/* Quick Actions Grid - Figma Design */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick actions</Text>
        <View style={styles.actionGrid}>
          <ActionCard
            icon="➕"
            label="Add produce lot"
            onPress={() => navigation.navigate("ProduceLotForm" as never)}
          />
          <ActionCard
            icon="🧭"
            label="Find storage"
            onPress={() => navigation.navigate("StorageFacilities")}
          />
          <ActionCard
            icon="₹"
            label="Check market rate"
            onPress={() => navigation.navigate("MarketPrices", undefined)}
          />
          <ActionCard
            icon="📅"
            label="My bookings"
            onPress={() => navigation.navigate("MyBookings")}
          />
        </View>
      </View>

      {/* Stats Metrics */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your stats</Text>
        <Metric
          label="Active Bookings"
          value="2"
          icon="📅"
          color={colors.primary}
        />
        <Metric
          label="Total Revenue"
          value="₹45,000"
          icon="💰"
          color={colors.success}
        />
        <Metric
          label="Stored Produce"
          value="12T"
          icon="🏢"
          color={colors.info}
        />
      </View>

      {/* Activity Section - Figma Design */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your activity</Text>
        
        <InfoCard
          label="Wheat lot - 1,250 kg"
          value="Quality verification is underway"
          icon="📦"
        />
        
        <View style={styles.insight}>
          <Text style={styles.insightIcon}>📊</Text>
          <View style={styles.insightContent}>
            <Text style={styles.insightLabel}>Today's market insight</Text>
            <Text style={styles.insightTitle}>Wheat is trending up</Text>
            <Text style={styles.insightSubtitle}>
              Nearby mandi average +₹85/quintal
            </Text>
          </View>
        </View>
      </View>

      {/* CTA Button */}
      <View style={styles.ctaSection}>
        <PrimaryButton
          label="Complete Your Profile"
          onPress={() => navigation.navigate("FarmerProfile")}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: {
    marginVertical: spacing.lg,
  },
  sectionTitle: {
    ...typography.heading4,
    marginBottom: spacing.md,
  },

  // Farm Card
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  farmCard: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  farmLabel: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
    fontWeight: "500",
    marginBottom: spacing.md,
  },
  farmValue: {
    fontSize: 32,
    fontWeight: "800",
    color: colors.white,
    marginBottom: spacing.sm,
  },
  farmSubtitle: {
    fontSize: 12,
    color: "rgba(255,255,255,0.9)",
    marginBottom: spacing.lg,
  },

  // Action Grid
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    justifyContent: "space-between",
  },

  // Insight Card
  insight: {
    flexDirection: "row",
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  insightIcon: {
    fontSize: 24,
  },
  insightContent: {
    flex: 1,
  },
  insightLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  insightTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  insightSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  // CTA Section
  ctaSection: {
    marginVertical: spacing.xl,
  },
});
