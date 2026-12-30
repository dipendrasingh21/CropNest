import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { PublicUserDto } from "@scs/shared-types";
import { CropNestLayout } from "@/components/CropNestLayout";
import { AdminRoute } from "@/components/AdminRoute";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { PlatformAnalyticsPage } from "@/pages/analytics/PlatformAnalyticsPage";
import { DisputeDetailPage } from "@/pages/disputes/DisputeDetailPage";
import { DisputeManagementPage } from "@/pages/disputes/DisputeManagementPage";
import { FacilityManagementPage } from "@/pages/facilities/FacilityManagementPage";
import { IotManagementPage } from "@/pages/iot/IotManagementPage";
import { MarketPriceManagementPage } from "@/pages/market-prices/MarketPriceManagementPage";
import { NotificationManagementPage } from "@/pages/notifications/NotificationManagementPage";
import { OrderManagementPage } from "@/pages/orders/OrderManagementPage";
import { PaymentManagementPage } from "@/pages/payments/PaymentManagementPage";
import { TransportManagementPage } from "@/pages/transport/TransportManagementPage";
import { SettingsPage } from "@/pages/settings/SettingsPage";
import { UserManagementPage } from "@/pages/users/UserManagementPage";
import { AuditLogsPage } from "@/pages/audit-logs/AuditLogsPage";
import { FpoPayoutManagementPage } from "@/pages/fpo/FpoPayoutManagementPage";
import { ToastProvider, useToast } from "@/components/Toast";
import { readStoredSession } from "@/utils/session";
import { fetchCurrentUser } from "@/api/client";
import "@/styles/admin.css";
import "@/styles/tailwind.css";

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });

function AuthChangeListener({ onAuthExpired }: { onAuthExpired: () => void }) {
  const toast = useToast();
  const [hadSession, setHadSession] = useState<boolean>(() => !!readStoredSession());

  useEffect(() => {
    const handleAuthExpired = () => {
      onAuthExpired();
      if (hadSession) {
        toast.showError(
          "Session expired",
          "Your session has expired. Please sign in again to continue.",
          { duration: 6000 },
        );
      }
      setHadSession(false);
    };
    window.addEventListener("cropnest:auth-expired", handleAuthExpired);
    const checkInterval = setInterval(() => {
      const currentSession = !!readStoredSession();
      if (hadSession && !currentSession) {
        toast.showError(
          "Session expired",
          "Your session has expired. Please sign in again to continue.",
          { duration: 6000 },
        );
        setHadSession(false);
      } else if (!hadSession && currentSession) {
        setHadSession(true);
      }
    }, 2000);
    return () => {
      window.removeEventListener("cropnest:auth-expired", handleAuthExpired);
      clearInterval(checkInterval);
    };
  }, [hadSession, onAuthExpired, toast]);

  return null;
}

export function AppRoutes() {
  const [queryClient] = useState(createQueryClient);
  const [sessionUser, setSessionUser] = useState<PublicUserDto | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      if (!readStoredSession()) {
        if (active) setAuthReady(true);
        return;
      }

      const currentUser = await fetchCurrentUser();
      if (active) {
        setSessionUser(currentUser);
        setAuthReady(true);
      }
    };

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const user = useMemo(() => sessionUser, [sessionUser]);

  const handleAuthChange = (nextUser: PublicUserDto | null) => {
    setSessionUser(nextUser);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <AuthChangeListener onAuthExpired={() => handleAuthChange(null)} />
      {!authReady ? (
        <main className="session-restore-state" role="status" aria-live="polite">
          Verifying administrator session…
        </main>
      ) : (
        <Routes>
          <Route path="/login" element={<LoginPage onAuthChange={handleAuthChange} />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute user={user}>
                <CropNestLayout user={user} onLogout={() => handleAuthChange(null)} />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route
              path="dashboard"
              element={
                <AdminRoute user={user}>
                  <DashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="users"
              element={
                <AdminRoute user={user}>
                  <UserManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="facilities"
              element={
                <AdminRoute user={user}>
                  <FacilityManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="disputes"
              element={
                <AdminRoute user={user}>
                  <DisputeManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="disputes/:disputeId"
              element={
                <AdminRoute user={user}>
                  <DisputeDetailPage />
                </AdminRoute>
              }
            />
            <Route
              path="orders"
              element={
                <AdminRoute user={user}>
                  <OrderManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="payments"
              element={
                <AdminRoute user={user}>
                  <PaymentManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="fpo-payouts"
              element={
                <AdminRoute user={user}>
                  <FpoPayoutManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="transport"
              element={
                <AdminRoute user={user}>
                  <TransportManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="iot"
              element={
                <AdminRoute user={user}>
                  <IotManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="market-prices"
              element={
                <AdminRoute user={user}>
                  <MarketPriceManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="notifications"
              element={
                <AdminRoute user={user}>
                  <NotificationManagementPage />
                </AdminRoute>
              }
            />
            <Route
              path="analytics"
              element={
                <AdminRoute user={user}>
                  <PlatformAnalyticsPage />
                </AdminRoute>
              }
            />
            <Route
              path="audit-logs"
              element={
                <AdminRoute user={user}>
                  <AuditLogsPage />
                </AdminRoute>
              }
            />
            <Route
              path="settings"
              element={
                <AdminRoute user={user}>
                  <SettingsPage />
                </AdminRoute>
              }
            />
          </Route>

          <Route
            path="*"
            element={
              <Navigate
                to={user && user.role === "ADMIN" ? "/admin/dashboard" : "/login"}
                replace
              />
            }
          />
        </Routes>
      )}
    </QueryClientProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppRoutes />
      </BrowserRouter>
    </ToastProvider>
  );
}
