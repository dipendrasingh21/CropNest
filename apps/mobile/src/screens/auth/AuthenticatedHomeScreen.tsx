import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { logout } from "../../auth";
import { useAuthStore } from "../../stores/auth.store";
import { authColors, authStyles } from "./AuthLayout";

export function AuthenticatedHomeScreen(): React.ReactElement {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleLogout(): Promise<void> {
    setIsLoggingOut(true);
    try {
      await logout(queryClient);
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.panel}>
        <Text style={styles.kicker}>AUTHENTICATION ACTIVE</Text>
        <Text style={styles.title}>Welcome, {user?.name ?? "there"}</Text>
        <Text style={styles.detail}>Role: {user?.role ?? "Unknown"}</Text>
        <Text style={styles.detail}>Your session is ready for the next step.</Text>
        <Pressable
          accessibilityLabel="Sign out"
          accessibilityRole="button"
          accessibilityState={{ disabled: isLoggingOut }}
          disabled={isLoggingOut}
          onPress={() => void handleLogout()}
          style={[authStyles.button, isLoggingOut ? authStyles.buttonDisabled : undefined]}
        >
          <Text style={authStyles.buttonText}>{isLoggingOut ? "Signing out..." : "Sign out"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: authColors.surface,
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  panel: { backgroundColor: authColors.white, borderRadius: 16, padding: 24 },
  kicker: { color: authColors.warm, fontSize: 12, fontWeight: "800", letterSpacing: 1.2 },
  title: { color: authColors.ink, fontSize: 28, fontWeight: "800", marginTop: 12 },
  detail: { color: authColors.muted, fontSize: 16, marginTop: 10 },
});
