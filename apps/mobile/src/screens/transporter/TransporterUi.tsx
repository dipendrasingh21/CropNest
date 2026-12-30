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

export function TransporterScreen({ children }: { children: ReactNode }): React.ReactElement {
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function TransporterTitle({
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

export function TransporterField({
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

export function TransporterButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}): React.ReactElement {
  return (
    <Pressable
      accessibilityRole="button"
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

export function TransporterLoading(): React.ReactElement {
  return (
    <ActivityIndicator
      color="#2ecc71"
      size="large"
      style={styles.state}
      testID="loading-indicator"
    />
  );
}

export function TransporterError({
  message = "Unable to load this information.",
}: {
  message?: string;
}): React.ReactElement {
  return <Text style={authStyles.formError}>{message}</Text>;
}

export function TransporterEmpty({ message }: { message: string }): React.ReactElement {
  return <Text style={styles.empty}>{message}</Text>;
}

export function transporterErrorMessage(error: unknown): string {
  const apiError = error as Partial<ApiErrorLike>;
  if (apiError.type === "network" || apiError.status === 0)
    return "Unable to connect to the server.";
  if (apiError.status === 401) return "Your session has expired. Please sign in again.";
  if (apiError.status === 403) return "You do not have access to this transporter feature.";
  if (apiError.status === 404) return "This information is no longer available.";
  if (apiError.status === 409) return "This action is not allowed in the current state.";
  if (apiError.status === 400 || apiError.status === 422)
    return "Please check the information and try again.";
  return "Something went wrong. Please try again.";
}

const styles = StyleSheet.create({
  content: { backgroundColor: authColors.surface, flexGrow: 1, padding: 20 },
  titleBlock: { marginBottom: 22 },
  title: { color: authColors.ink, fontSize: 30, fontWeight: "800" },
  subtitle: { color: authColors.muted, fontSize: 15, lineHeight: 22, marginTop: 7 },
  state: { marginTop: 48 },
  empty: { color: authColors.muted, fontSize: 16, paddingVertical: 24, textAlign: "center" },
});
