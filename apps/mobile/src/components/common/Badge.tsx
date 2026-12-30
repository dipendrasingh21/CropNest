import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";

type BadgeVariant = "success" | "warning" | "danger" | "info" | "default";

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: "small" | "medium";
}

export function Badge({
  label,
  variant = "default",
  size = "small",
}: BadgeProps): React.ReactElement {
  const variantStyles = {
    success: styles.successBadge,
    warning: styles.warningBadge,
    danger: styles.dangerBadge,
    info: styles.infoBadge,
    default: styles.defaultBadge,
  };

  const textVariantStyles = {
    success: styles.successText,
    warning: styles.warningText,
    danger: styles.dangerText,
    info: styles.infoText,
    default: styles.defaultText,
  };

  const sizeStyles = {
    small: styles.smallBadge,
    medium: styles.mediumBadge,
  };

  return (
    <View style={[variantStyles[variant], sizeStyles[size]]}>
      <Text style={[textVariantStyles[variant], styles.text]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Variants
  successBadge: { backgroundColor: colors.badgeSuccess },
  warningBadge: { backgroundColor: colors.badgeWarning },
  dangerBadge: { backgroundColor: colors.badgeDanger },
  infoBadge: { backgroundColor: colors.badgeInfo },
  defaultBadge: { backgroundColor: colors.surface },

  // Text
  successText: { color: colors.success },
  warningText: { color: colors.warning },
  dangerText: { color: colors.danger },
  infoText: { color: colors.info },
  defaultText: { color: colors.textSecondary },

  // Sizes
  smallBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  mediumBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },

  text: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
});
