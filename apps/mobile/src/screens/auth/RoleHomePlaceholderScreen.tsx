import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { logout } from "../../auth";
import { useAuthStore } from "../../stores/auth.store";
import { authColors, authStyles } from "./AuthLayout";

export function RoleHomePlaceholderScreen(): React.ReactElement {
  const role = useAuthStore((state) => state.user?.role ?? "UNKNOWN");
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  async function signOut(): Promise<void> {
    setPending(true);
    try {
      await logout(queryClient);
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.kicker}>ROLE ACCESS</Text>
      <Text style={styles.title}>{role}</Text>
      <Text style={styles.copy}>This role workspace is not implemented yet.</Text>
      <Pressable
        disabled={pending}
        onPress={() => void signOut()}
        style={[authStyles.button, pending ? authStyles.buttonDisabled : undefined]}
      >
        <Text style={authStyles.buttonText}>{pending ? "Signing out..." : "Sign out"}</Text>
      </Pressable>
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
  kicker: { color: authColors.warm, fontSize: 12, fontWeight: "800", letterSpacing: 1.2 },
  title: { color: authColors.ink, fontSize: 32, fontWeight: "800", marginTop: 10 },
  copy: { color: authColors.muted, fontSize: 16, marginBottom: 24, marginTop: 8 },
});
