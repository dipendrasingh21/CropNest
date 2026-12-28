import React from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import { colors } from "../../theme/colors";

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: "elevated" | "outlined" | "filled";
  padding?: number;
}

export function Card({
  children,
  style,
  variant = "elevated",
  padding = 16,
}: CardProps): React.ReactElement {
  const variantStyles = {
    elevated: styles.elevatedCard,
    outlined: styles.outlinedCard,
    filled: styles.filledCard,
  };

  return (
    <View style={[variantStyles[variant], { padding }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  elevatedCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    marginVertical: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  outlinedCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filledCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginVertical: 8,
  },
});
