/**
 * Figma Design Components Library
 * Re-usable components extracted from all 24 Figma screens
 * Used across all farmer screens
 */

import React from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";
import { colors, spacing } from "./FarmerDesignSystem";

// ============================================================================
// STATUS BADGE - Used in multiple screens
// ============================================================================
interface StatusBadgeProps {
  status: "in-review" | "verified" | "rejected" | "pending" | "active" | "inactive";
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps): React.ReactElement {
  const statusConfig = {
    "in-review": { bg: "#FEF3C7", color: "#D97706", text: label ?? "IN REVIEW" },
    verified: { bg: "#ECFDF5", color: "#10B981", text: label ?? "VERIFIED" },
    rejected: { bg: "#FEE2E2", color: "#EF4444", text: label ?? "REJECTED" },
    pending: { bg: "#EFF6FF", color: "#3B82F6", text: label ?? "PENDING" },
    active: { bg: "#ECFDF5", color: "#10B981", text: label ?? "ACTIVE" },
    inactive: { bg: "#F3F4F6", color: "#6B7280", text: label ?? "INACTIVE" },
  };

  const config = statusConfig[status];

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.badgeText, { color: config.color }]}>{config.text}</Text>
    </View>
  );
}

// ============================================================================
// INFORMATION CARD - Used in detail screens
// ============================================================================
interface InfoCardProps {
  label: string;
  value: string;
  icon?: string;
  action?: () => void;
}

export function InfoCard({ label, value, icon, action }: InfoCardProps): React.ReactElement {
  return (
    <Pressable style={styles.infoCard} onPress={action}>
      <View style={styles.infoLeft}>
        {icon && <Text style={styles.infoIcon}>{icon}</Text>}
        <View>
          <Text style={styles.infoLabel}>{label}</Text>
          <Text style={styles.infoValue}>{value}</Text>
        </View>
      </View>
      {action && <Text style={styles.infoArrow}>→</Text>}
    </Pressable>
  );
}

// ============================================================================
// METRIC DISPLAY - For statistics
// ============================================================================
interface MetricProps {
  label: string;
  value: string;
  unit?: string;
  trend?: { direction: "up" | "down"; value: string };
  icon?: string;
  color?: string;
}

export function Metric({
  label,
  value,
  unit,
  trend,
  icon,
  color = colors.primary,
}: MetricProps): React.ReactElement {
  return (
    <View style={[styles.metric, { borderLeftColor: color, borderLeftWidth: 4 }]}>
      {icon && <Text style={styles.metricIcon}>{icon}</Text>}
      <View style={styles.metricContent}>
        <Text style={styles.metricLabel}>{label}</Text>
        <View style={styles.metricValueRow}>
          <Text style={[styles.metricValue, { color }]}>{value}</Text>
          {unit && <Text style={styles.metricUnit}>{unit}</Text>}
          {trend && (
            <Text style={[styles.metricTrend, { color: trend.direction === "up" ? colors.success : colors.danger }]}>
              {trend.direction === "up" ? "↑" : "↓"} {trend.value}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}

// ============================================================================
// ACTION CARD - Quick action grid items
// ============================================================================
interface ActionCardProps {
  icon: string;
  label: string;
  onPress: () => void;
  variant?: "outline" | "filled";
}

export function ActionCard({
  icon,
  label,
  onPress,
  variant = "outline",
}: ActionCardProps): React.ReactElement {
  return (
    <Pressable
      style={[
        styles.actionCard,
        variant === "filled" && styles.actionCardFilled,
      ]}
      onPress={onPress}
    >
      <Text style={styles.actionIcon}>{icon}</Text>
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  );
}

// ============================================================================
// DETAIL ROW - For list of information
// ============================================================================
interface DetailRowProps {
  label: string;
  value: string;
  icon?: string;
  action?: () => void;
}

export function DetailRow({ label, value, icon, action }: DetailRowProps): React.ReactElement {
  return (
    <Pressable style={styles.detailRow} onPress={action}>
      <View style={styles.detailLeft}>
        {icon && <Text style={styles.detailIcon}>{icon}</Text>}
        <Text style={styles.detailLabel}>{label}</Text>
      </View>
      <View style={styles.detailRight}>
        <Text style={styles.detailValue}>{value}</Text>
        {action && <Text style={styles.detailArrow}>›</Text>}
      </View>
    </Pressable>
  );
}

// ============================================================================
// ITEM LIST - For scrollable lists
// ============================================================================
interface ListItemProps {
  primary: string;
  secondary?: string;
  icon?: string;
  status?: "active" | "pending" | "done";
  onPress?: () => void;
}

export function ListItem({
  primary,
  secondary,
  icon,
  status,
  onPress,
}: ListItemProps): React.ReactElement {
  const statusColors = {
    active: colors.success,
    pending: colors.warning,
    done: colors.info,
  };

  return (
    <Pressable style={styles.listItem} onPress={onPress}>
      {icon && <Text style={styles.listIcon}>{icon}</Text>}
      <View style={styles.listContent}>
        <Text style={styles.listPrimary}>{primary}</Text>
        {secondary && <Text style={styles.listSecondary}>{secondary}</Text>}
      </View>
      {status && (
        <View
          style={[
            styles.listStatus,
            { backgroundColor: statusColors[status] },
          ]}
        />
      )}
    </Pressable>
  );
}

// ============================================================================
// FORM GROUP - For grouped inputs
// ============================================================================
interface FormGroupProps {
  title: string;
  children: React.ReactNode;
}

export function FormGroup({ title, children }: FormGroupProps): React.ReactElement {
  return (
    <View style={styles.formGroup}>
      <Text style={styles.formGroupTitle}>{title}</Text>
      {children}
    </View>
  );
}

// ============================================================================
// EXPANDABLE SECTION
// ============================================================================
interface ExpandableSectionProps {
  title: string;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  icon?: string;
}

export function ExpandableSection({
  title,
  children,
  defaultExpanded = false,
  icon,
}: ExpandableSectionProps): React.ReactElement {
  const [expanded, setExpanded] = React.useState(defaultExpanded);

  return (
    <View style={styles.expandable}>
      <Pressable
        style={styles.expandableHeader}
        onPress={() => setExpanded(!expanded)}
      >
        {icon && <Text style={styles.expandableIcon}>{icon}</Text>}
        <Text style={styles.expandableTitle}>{title}</Text>
        <Text style={[styles.expandableChevron, expanded && styles.expandableChevronOpen]}>
          ▼
        </Text>
      </Pressable>
      {expanded && <View style={styles.expandableContent}>{children}</View>}
    </View>
  );
}

// ============================================================================
// HEADER WITH NAVIGATION
// ============================================================================
interface HeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onMenu?: () => void;
  rightAction?: { icon: string; onPress: () => void };
}

export function Header({
  title,
  subtitle,
  onBack,
  onMenu,
  rightAction,
}: HeaderProps): React.ReactElement {
  return (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        {onBack && (
          <Pressable onPress={onBack} style={styles.headerButton}>
            <Text style={styles.headerButtonText}>‹</Text>
          </Pressable>
        )}
        <View>
          <Text style={styles.headerTitle}>{title}</Text>
          {subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.headerRight}>
        {rightAction && (
          <Pressable onPress={rightAction.onPress} style={styles.headerButton}>
            <Text style={styles.headerButtonText}>{rightAction.icon}</Text>
          </Pressable>
        )}
        {onMenu && (
          <Pressable onPress={onMenu} style={styles.headerButton}>
            <Text style={styles.headerButtonText}>⋯</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

// ============================================================================
// STYLES
// ============================================================================
const styles = StyleSheet.create({
  // Status Badge
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
  },

  // Info Card
  infoCard: {
    backgroundColor: colors.white,
    borderRadius: 8,
    padding: spacing.md,
    marginVertical: spacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },
  infoIcon: {
    fontSize: 24,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
    marginTop: 2,
  },
  infoArrow: {
    fontSize: 18,
    color: colors.textSecondary,
  },

  // Metric
  metric: {
    backgroundColor: colors.white,
    borderRadius: 8,
    padding: spacing.md,
    marginVertical: spacing.sm,
    flexDirection: "row",
    gap: spacing.md,
  },
  metricIcon: {
    fontSize: 28,
  },
  metricContent: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  metricValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: 4,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: "800",
  },
  metricUnit: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  metricTrend: {
    fontSize: 12,
    fontWeight: "600",
    marginLeft: "auto",
  },

  // Action Card
  actionCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.lg,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 100,
  },
  actionCardFilled: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  actionIcon: {
    fontSize: 28,
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textPrimary,
    textAlign: "center",
  },

  // Detail Row
  detailRow: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },
  detailIcon: {
    fontSize: 20,
  },
  detailLabel: {
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: "500",
  },
  detailRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  detailArrow: {
    fontSize: 20,
    color: colors.textSecondary,
  },

  // List Item
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.lg,
    backgroundColor: colors.white,
    marginVertical: spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  listIcon: {
    fontSize: 24,
  },
  listContent: {
    flex: 1,
  },
  listPrimary: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  listSecondary: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  listStatus: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  // Form Group
  formGroup: {
    marginVertical: spacing.lg,
  },
  formGroupTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: spacing.md,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  // Expandable
  expandable: {
    marginVertical: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  expandableHeader: {
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  expandableIcon: {
    fontSize: 20,
  },
  expandableTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.textPrimary,
    flex: 1,
  },
  expandableChevron: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  expandableChevronOpen: {
    transform: [{ rotate: "180deg" }],
  },
  expandableContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    backgroundColor: colors.surface,
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },
  headerButton: {
    padding: spacing.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  headerButtonText: {
    fontSize: 24,
    color: colors.textPrimary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: "row",
    gap: spacing.sm,
  },
});
