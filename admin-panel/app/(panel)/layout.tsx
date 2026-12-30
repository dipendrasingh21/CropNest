"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminProvider } from "@/components/providers/admin-provider";
import { useAuthContext } from "@/components/providers/auth-provider";
import { canAccessPage } from "@/lib/pages-permissions";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { state, user } = useAuthContext();
  const isAccessDeniedRoute = pathname === "/access-denied";
  const canAccess =
    state === "logged-in" &&
    user !== null &&
    (isAccessDeniedRoute ||
      canAccessPage(
        pathname
          .replace(/\(panel\)\//, "")
          .replace(/^\//, "")
          .split("?")[0],
        user.permissions,
        user.role === "SUPER_ADMIN",
      ));

  useEffect(() => {
    if (state === "loading") return;

    if (state === "logged-out") {
      router.replace("/login");
      return;
    }

    if (state === "logged-in" && !canAccess) {
      router.replace("/access-denied");
    }
  }, [state, canAccess, router]);

  // Block rendering until auth state is determined
  if (state === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Block rendering if not logged in
  if (state === "logged-out") {
    return null;
  }

  if (!canAccess) {
    return null;
  }

  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}
