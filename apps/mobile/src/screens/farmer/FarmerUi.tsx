import React, { type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { ApiErrorLike } from "../../api/types";
import { authColors, authStyles } from "../auth/AuthLayout";

export function FarmerScreen({ children }: { children: ReactNode }): React.ReactElement {
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function FarmerTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}): React.ReactElement {
  return (
    <View style={styles.titleBlock}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function FarmerField({
  label,
  ...props
}: { label: string } & React.ComponentProps<typeof TextInput>): React.ReactElement {
  return (
    <View style={authStyles.field}>
      <Text style={authStyles.fieldLabel}>{label}</Text>
      <TextInput {...props} placeholderTextColor={authColors.muted} style={authStyles.input} />
    </View>
  );
}

export function FarmerButton({
  label,
  accessibilityLabel,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[authStyles.button, disabled ? authStyles.buttonDisabled : undefined]}
    >
      {disabled ? (
        <ActivityIndicator color={authColors.white} />
      ) : (
        <Text style={authStyles.buttonText}>{label}</Text>
      )}
    </Pressable>
  );
}

export function FarmerLoading(): React.ReactElement {
  return <ActivityIndicator color={authColors.teal} size="large" style={styles.state} />;
}

export function FarmerError({
  message = "Unable to load this information.",
}: {
  message?: string;
}): React.ReactElement {
  return <Text style={authStyles.formError}>{message}</Text>;
}

export function FarmerEmpty({ message }: { message: string }): React.ReactElement {
  return <Text style={styles.empty}>{message}</Text>;
}

export function farmerErrorMessage(error: unknown): string {
  const apiError = error as Partial<ApiErrorLike>;
  if (apiError.type === "network" || apiError.status === 0)
    return "Unable to connect to the server.";
  if (apiError.status === 401) return "Your session has expired. Please sign in again.";
  if (apiError.status === 403) return "You do not have access to this farmer feature.";
  if (apiError.status === 404) return "This information is no longer available.";
  if (apiError.status === 409) return "This information conflicts with an existing record.";
  if (apiError.status === 400 || apiError.status === 422)
    return "Please check the information and try again.";
  return "Something went wrong. Please try again.";
}

// Export Figma Components
export {
  StatusBadge,
  InfoCard,
  Metric,
  ActionCard,
  DetailRow,
  ListItem,
  FormGroup,
  ExpandableSection,
  Header,
} from "./FigmaComponents";

// Export Design System (without TextField since it's not in FarmerDesignSystem)
export {
  ScreenContainer,
  HeroSection,
  StatCard,
  StatCardsGrid,
  FeatureBanner,
  MenuGrid,
  PrimaryButton,
  SecondaryButton,
  colors,
  spacing,
  typography,
} from "./FarmerDesignSystem";

const styles = StyleSheet.create({
  content: { backgroundColor: authColors.surface, flexGrow: 1, padding: 20 },
  titleBlock: { marginBottom: 22 },
  title: { color: authColors.ink, fontSize: 30, fontWeight: "800" },
  subtitle: { color: authColors.muted, fontSize: 15, lineHeight: 22, marginTop: 7 },
  state: { marginTop: 48 },
  empty: { color: authColors.muted, fontSize: 16, paddingVertical: 24, textAlign: "center" },
});
