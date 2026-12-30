"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthContext } from "@/components/providers/auth-provider";

export default function RootPage() {
  const router = useRouter();
  const { state } = useAuthContext();

  useEffect(() => {
    if (state === "loading") return;
    router.replace(state === "logged-in" ? "/overview" : "/login");
  }, [state, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="animate-spin inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        <p className="mt-4 text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}
