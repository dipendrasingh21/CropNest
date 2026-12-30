import React, { type ReactNode } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface AuthLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({
  eyebrow,
  title,
  subtitle,
  children,
}: AuthLayoutProps): React.ReactElement {
  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandHeader}>
            <Image
              accessibilityLabel="CropNest logo"
              source={require("../../../assets/images/cropnest-logo.jpeg")}
              style={styles.brandLogo}
            />
            {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          <View style={styles.form}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const authColors = {
  ink: "#27342B",
  muted: "#68736B",
  teal: "#287A45",
  tealDark: "#1D6237",
  tealLight: "#E8F3E8",
  surface: "#F8FAF7",
  border: "#CDD8CE",
  white: "#FFFFFF",
  danger: "#B42318",
  warm: "#E3A44A",
};

export const authStyles = StyleSheet.create({
  fieldLabel: {
    color: authColors.ink,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    backgroundColor: authColors.white,
    borderColor: authColors.border,
    borderRadius: 10,
    borderWidth: 1,
    color: authColors.ink,
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 16,
  },
  inputError: {
    borderColor: authColors.danger,
  },
  error: {
    color: authColors.danger,
    fontSize: 13,
    marginTop: 6,
  },
  field: {
    marginBottom: 16,
  },
  button: {
    alignItems: "center",
    backgroundColor: authColors.teal,
    borderRadius: 10,
    justifyContent: "center",
    minHeight: 54,
    paddingHorizontal: 18,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonText: {
    color: authColors.white,
    fontSize: 16,
    fontWeight: "700",
  },
  linkButton: {
    alignItems: "center",
    paddingVertical: 18,
  },
  linkText: {
    color: authColors.tealDark,
    fontSize: 15,
    fontWeight: "700",
  },
  formError: {
    backgroundColor: "#FDECEC",
    borderRadius: 10,
    color: authColors.danger,
    fontSize: 14,
    marginBottom: 16,
    padding: 12,
  },
});

const styles = StyleSheet.create({
  safeArea: { backgroundColor: authColors.surface, flex: 1 },
  keyboardView: { flex: 1 },
  content: {
    alignItems: "center",
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 18,
  },
  brandHeader: {
    alignItems: "center",
    marginBottom: 6,
    maxWidth: 460,
    width: "100%",
  },
  brandLogo: { height: 94, marginBottom: 2, width: 104 },
  eyebrow: {
    color: authColors.tealDark,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  title: { color: authColors.teal, fontSize: 38, fontWeight: "800", marginBottom: 2 },
  subtitle: { color: authColors.muted, fontSize: 16, lineHeight: 22, marginBottom: 2 },
  form: {
    backgroundColor: authColors.white,
    borderColor: "#EDF1EC",
    borderRadius: 8,
    borderWidth: 1,
    maxWidth: 460,
    padding: 20,
    width: "100%",
  },
});
