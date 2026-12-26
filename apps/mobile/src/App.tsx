import "react-native-gesture-handler";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { getMe } from "./auth";
import { readMobileSession } from "./auth/session-storage";
import { RootNavigator } from "./navigation/RootNavigator";
import { useAuthStore } from "./stores/auth.store";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        const status =
          typeof error === "object" && error !== null && "status" in error
            ? Number((error as { status?: number }).status)
            : 0;

        if (status === 400 || status === 401 || status === 403) {
          return false;
        }

        return failureCount < 2;
      },
      staleTime: 30_000,
      gcTime: 5 * 60_000,
    },
    mutations: {
      retry: false,
    },
  },
});

export default function App(): React.ReactElement {
  const clearSession = useAuthStore((state) => state.clearSession);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const hasCheckedSession = useRef(false);

  useEffect(() => {
    if (hasCheckedSession.current) {
      return;
    }

    hasCheckedSession.current = true;

    void (async () => {
      try {
        const storedSession = await readMobileSession();
        if (storedSession) {
          useAuthStore.getState().restoreSession(storedSession);
          const { userId } = await getMe();
          if (useAuthStore.getState().user?.id !== userId) {
            clearSession();
          }
        }
      } catch (error) {
        const status =
          typeof error === "object" && error !== null && "status" in error
            ? Number((error as { status?: number }).status)
            : undefined;
        if (status === 401 || status === 403) {
          clearSession();
        } else {
          console.error("[MobileAuth] Session restoration failed", error);
        }
      } finally {
        setIsCheckingSession(false);
      }
    })();
  }, [clearSession]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        {isCheckingSession ? <SessionLoading /> : <RootNavigator />}
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

function SessionLoading(): React.ReactElement {
  return (
    <View style={styles.loading} accessibilityLabel="Checking your session">
      <ActivityIndicator color="#0F766E" size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: "center", backgroundColor: "#F5F8F7", flex: 1, justifyContent: "center" },
});
