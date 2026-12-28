import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type ViewStyle,
} from "react-native";
import { colors } from "../../theme/colors";

interface ButtonProps {
  label: string;
  onPress: () => void | Promise<void>;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "small" | "medium" | "large";
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "medium",
  disabled = false,
  loading = false,
  style,
  icon,
  fullWidth = false,
}: ButtonProps): React.ReactElement {
  const isDisabled = disabled || loading;

  const variantStyles = {
    primary: styles.primaryButton,
    secondary: styles.secondaryButton,
    outline: styles.outlineButton,
    ghost: styles.ghostButton,
  };

  const textVariantStyles = {
    primary: styles.primaryText,
    secondary: styles.secondaryText,
    outline: styles.outlineText,
    ghost: styles.ghostText,
  };

  const sizeStyles = {
    small: styles.smallButton,
    medium: styles.mediumButton,
    large: styles.largeButton,
  };

  const textSizeStyles = {
    small: styles.smallText,
    medium: styles.mediumText,
    large: styles.largeText,
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        variantStyles[variant],
        sizeStyles[size],
        { opacity: pressed ? 0.8 : 1 },
        isDisabled && styles.disabled,
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.white} size={size === "small" ? "small" : "large"} />
      ) : (
        <>
          {icon && <>{icon}</>}
          <Text style={[textVariantStyles[variant], textSizeStyles[size]]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Variants
  primaryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  secondaryButton: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  outlineButton: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  ghostButton: {
    backgroundColor: "transparent",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },

  // Text variants
  primaryText: { color: colors.white, fontWeight: "600", fontSize: 14 },
  secondaryText: { color: colors.white, fontWeight: "600", fontSize: 14 },
  outlineText: { color: colors.primary, fontWeight: "600", fontSize: 14 },
  ghostText: { color: colors.textPrimary, fontWeight: "600", fontSize: 14 },

  // Sizes
  smallButton: { paddingHorizontal: 12, paddingVertical: 8 },
  mediumButton: { paddingHorizontal: 16, paddingVertical: 12 },
  largeButton: { paddingHorizontal: 20, paddingVertical: 16 },

  // Text sizes
  smallText: { fontSize: 12, fontWeight: "500" },
  mediumText: { fontSize: 14, fontWeight: "600" },
  largeText: { fontSize: 16, fontWeight: "600" },

  // States
  disabled: { opacity: 0.5 },
  fullWidth: { width: "100%" },
});
