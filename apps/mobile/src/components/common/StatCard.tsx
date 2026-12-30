import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";
import { Card } from "./Card";

interface StatCardProps {
  label: string;
  value: string;
  icon?: string;
  trend?: { direction: "up" | "down"; value: string };
  variant?: "primary" | "secondary" | "success" | "warning";
}

export function StatCard({
  label,
  value,
  icon,
  trend,
  variant = "primary",
}: StatCardProps): React.ReactElement {
  const bgColors = {
    primary: colors.primaryLight,
    secondary: colors.secondaryLight,
    success: colors.badgeSuccess,
    warning: colors.badgeWarning,
  };

  const textColors = {
    primary: colors.primary,
    secondary: colors.secondary,
    success: colors.success,
    warning: colors.warning,
  };

  return (
    <Card variant="elevated" padding={12}>
      <View style={styles.container}>
        <View style={[styles.iconContainer, { backgroundColor: bgColors[variant] }]}>
          <Text style={styles.iconText}>{icon}</Text>
        </View>
        <View style={styles.content}>
          <Text style={styles.label} numberOfLines={1}>
            {label}
          </Text>
          <View style={styles.valueRow}>
            <Text style={[styles.value, { color: textColors[variant] }]}>{value}</Text>
            {trend && (
              <Text
                style={[
                  styles.trend,
                  { color: trend.direction === "up" ? colors.success : colors.danger },
                ]}
              >
                {trend.direction === "up" ? "↑" : "↓"} {trend.value}
              </Text>
            )}
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  iconText: {
    fontSize: 24,
  },
  content: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: "500",
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  value: {
    fontSize: 18,
    fontWeight: "700",
  },
  trend: {
    fontSize: 12,
    fontWeight: "600",
  },
});
