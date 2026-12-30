"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAdmin } from "@/components/providers/admin-provider";
import { useAuthContext } from "@/components/providers/auth-provider";
import { canAccessPage, getAccessiblePages } from "@/lib/pages-permissions";

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { data } = useAdmin();
  const { user } = useAuthContext();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const searchResults = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery || !user) return { pages: [], transactions: [] };

    const pages = getAccessiblePages(user.permissions, user.role === "SUPER_ADMIN").filter((page) =>
      `${page.label} ${page.path}`.toLowerCase().includes(normalizedQuery),
    );
    const canSearchTransactions = canAccessPage(
      "payments",
      user.permissions,
      user.role === "SUPER_ADMIN",
    );
    const transactions = canSearchTransactions
      ? data.transactions
          .filter((transaction) =>
            `${transaction.id} ${transaction.userName} ${transaction.role} ${transaction.type} ${transaction.status} ${transaction.refId}`
              .toLowerCase()
              .includes(normalizedQuery),
          )
          .slice(0, 5)
      : [];

    return { pages, transactions };
  }, [data.transactions, query, user]);

  if (!open || !mounted) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-start justify-center px-4 pt-[10vh]">
      <button
        type="button"
        aria-label="Close search"
        tabIndex={-1}
        onClick={onClose}
        className="fade-in absolute inset-0 cursor-default bg-overlay backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global search"
        className="rise relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-pop"
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full border-0 bg-transparent py-3 text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </div>
        {query.trim() ? (
          <div className="max-h-[min(60vh,480px)] overflow-y-auto p-2">
            {searchResults.pages.length || searchResults.transactions.length ? (
              <>
                {searchResults.pages.map((page) => (
                  <button
                    key={page.path}
                    type="button"
                    onClick={() => {
                      router.push(`/${page.path}`);
                      onClose();
                    }}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm text-foreground transition hover:bg-secondary"
                  >
                    <span className="block font-medium">{page.label}</span>
                    <span className="text-xs text-muted-foreground">/{page.path}</span>
                  </button>
                ))}
                {searchResults.transactions.map((transaction) => (
                  <button
                    key={transaction.id}
                    type="button"
                    onClick={() => {
                      router.push(`/payments?txn=${encodeURIComponent(transaction.id)}`);
                      onClose();
                    }}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm text-foreground transition hover:bg-secondary"
                  >
                    <span className="block font-medium">{transaction.id}</span>
                    <span className="text-xs text-muted-foreground">
                      {transaction.userName} · {transaction.type}
                    </span>
                  </button>
                ))}
              </>
            ) : (
              <p role="status" className="p-3 text-center text-sm text-muted-foreground">
                No results found
              </p>
            )}
          </div>
        ) : (
          <div className="p-4 text-center text-sm text-muted-foreground">
            Search pages and transactions you can access
          </div>
        )}
      </div>
    </div>
  );
}
