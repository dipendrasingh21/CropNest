"use client";

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ADMIN_USER,
  createSeed,
  type AccountStatus,
  type AdminData,
  type AppNotification,
  type DisputeStatus,
  type Settings,
  type VerificationType,
} from "@/lib/data";
import { cn } from "@/lib/utils";

export type ToastTone = "success" | "info" | "danger";
type Toast = { id: number; title: string; description?: string; tone: ToastTone };
type ToastOptions = { tone?: ToastTone; description?: string };
type AuditMeta = { action: string; module: string };
type WriteOptions = { message?: string; audit?: AuditMeta };

export type CollectionKey =
  | "farmers"
  | "buyers"
  | "storageOwners"
  | "facilities"
  | "chambers"
  | "transporters"
  | "vehicles"
  | "drivers"
  | "fpos"
  | "lots"
  | "bookings"
  | "orders"
  | "transports"
  | "transactions"
  | "disputes"
  | "verifications"
  | "notifications"
  | "auditLogs";

type Row = { id: string };

const VERIFICATION_TARGET: Record<
  VerificationType,
  {
    collection: "farmers" | "buyers" | "storageOwners" | "transporters" | "fpos" | "facilities";
    field: "kyc" | "verified" | "verification";
  }
> = {
  "Farmer KYC": { collection: "farmers", field: "kyc" },
  "Buyer KYC": { collection: "buyers", field: "kyc" },
  "Storage Owner": { collection: "storageOwners", field: "verified" },
  Transporter: { collection: "transporters", field: "verified" },
  FPO: { collection: "fpos", field: "verified" },
  "Storage Facility": { collection: "facilities", field: "verification" },
};

type VerificationCollection =
  "farmers" | "buyers" | "storageOwners" | "transporters" | "fpos" | "facilities";
type AccountCollection = "farmers" | "buyers" | "storageOwners" | "transporters" | "fpos";

type AdminContextValue = {
  data: AdminData;
  toasts: Toast[];
  toast: (message: string, options?: ToastOptions) => void;
  dismissToast: (id: number) => void;
  patch: <K extends CollectionKey>(
    collection: K,
    id: string,
    changes: Partial<AdminData[K][number]>,
    options?: WriteOptions,
  ) => void;
  addRecord: <K extends CollectionKey>(
    collection: K,
    record: AdminData[K][number],
    options?: WriteOptions,
  ) => void;
  decideVerification: (id: string, decision: "Approved" | "Rejected", reason?: string) => void;
  setEntityVerification: (params: {
    collection: VerificationCollection;
    id: string;
    field: "kyc" | "verified" | "verification";
    decision: "Approved" | "Rejected";
    label: string;
    module: string;
    reason?: string;
  }) => void;
  setAccountStatus: (params: {
    collection: AccountCollection;
    id: string;
    account: AccountStatus;
    label: string;
    module: string;
  }) => void;
  updateSettings: <K extends keyof Settings>(
    section: K,
    changes: Partial<Settings[K]>,
    message?: string,
  ) => void;
  savePermissions: (rows: Settings["permissions"], message?: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addDisputeMessage: (id: string, text: string, nextStatus?: DisputeStatus) => void;
  unreadNotifications: number;
  pendingVerifications: number;
};

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AdminData>(() => createSeed());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastSeq = useRef(0);
  const auditSeq = useRef(0);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message: string, options?: ToastOptions) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [
      ...prev.slice(-3),
      { id, title: message, description: options?.description, tone: options?.tone ?? "success" },
    ]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4600);
  }, []);

  const makeAudit = (meta: AuditMeta, description: string) => ({
    id: `CN-AUD-L${++auditSeq.current}`,
    admin: ADMIN_USER.name,
    action: meta.action,
    module: meta.module,
    at: new Date().toISOString(),
    description,
    ip: "10.42.19.8",
  });

  const patch = useCallback(
    <K extends CollectionKey>(
      collection: K,
      id: string,
      changes: Partial<AdminData[K][number]>,
      options?: WriteOptions,
    ) => {
      setData((prev) => {
        const rows = prev[collection] as unknown as Row[];
        const next = rows.map((row) =>
          row.id === id ? { ...row, ...changes } : row,
        ) as unknown as AdminData[K];
        const auditLogs = options?.audit
          ? [
              makeAudit(options.audit, options.message ?? `${options.audit.action} on ${id}`),
              ...prev.auditLogs,
            ]
          : prev.auditLogs;
        return { ...prev, [collection]: next, auditLogs };
      });
      if (options?.message) toast(options.message);
    },
    [toast],
  );

  const addRecord = useCallback(
    <K extends CollectionKey>(
      collection: K,
      record: AdminData[K][number],
      options?: WriteOptions,
    ) => {
      setData((prev) => {
        const rows = prev[collection] as unknown as Row[];
        const auditLogs = options?.audit
          ? [makeAudit(options.audit, options.message ?? options.audit.action), ...prev.auditLogs]
          : prev.auditLogs;
        return { ...prev, [collection]: [record, ...rows] as unknown as AdminData[K], auditLogs };
      });
      if (options?.message) toast(options.message);
    },
    [toast],
  );

  const decideVerification = useCallback(
    (id: string, decision: "Approved" | "Rejected", reason?: string) => {
      setData((prev) => {
        const request = prev.verifications.find((v) => v.id === id);
        if (!request || request.status !== "Pending") return prev;
        const target = VERIFICATION_TARGET[request.type];
        const fieldValue = decision === "Approved" ? "Verified" : "Rejected";
        const targetRows = prev[target.collection] as unknown as Array<{
          id: string;
          account?: string;
        }>;
        const nextTarget = targetRows.map((row) => {
          if (row.id !== request.entityId) return row;
          const account =
            decision === "Rejected"
              ? "Suspended"
              : row.account === "Pending"
                ? "Active"
                : row.account;
          return { ...row, [target.field]: fieldValue, account };
        });
        const reviewedAt = new Date().toISOString();
        const notification: AppNotification = {
          id: `CN-NT-L${Date.now()}`,
          type: "Verification",
          title: decision === "Approved" ? `${request.type} approved` : `${request.type} rejected`,
          body:
            decision === "Approved"
              ? `${request.applicant} is now verified and visible across the CropNest network.`
              : `${request.applicant} was rejected${reason ? ` — ${reason}` : ""}.`,
          at: reviewedAt,
          read: false,
          href: "/verification",
        };
        const description =
          decision === "Approved"
            ? `${request.type} approved for ${request.applicant}.`
            : `${request.type} rejected for ${request.applicant}${reason ? ` — ${reason}` : ""}.`;
        return {
          ...prev,
          verifications: prev.verifications.map((v) =>
            v.id === id
              ? {
                  ...v,
                  status: decision,
                  reviewedBy: ADMIN_USER.name,
                  reviewedAt,
                  rejectionReason: reason,
                }
              : v,
          ),
          [target.collection]: nextTarget,
          notifications: [notification, ...prev.notifications],
          auditLogs: [
            makeAudit(
              {
                action: decision === "Approved" ? "Approved verification" : "Rejected verification",
                module: "Verification Center",
              },
              description,
            ),
            ...prev.auditLogs,
          ],
        } as AdminData;
      });
      toast(decision === "Approved" ? "Verification approved" : "Verification rejected", {
        tone: decision === "Approved" ? "success" : "info",
        description:
          decision === "Approved"
            ? "The applicant has been notified and the record is now marked verified."
            : reason
              ? `Reason shared with the applicant: ${reason}`
              : "The applicant has been notified with the rejection reason.",
      });
    },
    [toast],
  );

  const setEntityVerification = useCallback(
    (params: {
      collection: VerificationCollection;
      id: string;
      field: "kyc" | "verified" | "verification";
      decision: "Approved" | "Rejected";
      label: string;
      module: string;
      reason?: string;
    }) => {
      const { collection, id, field, decision, label, module, reason } = params;
      const request = data.verifications.find((v) => v.entityId === id && v.status === "Pending");
      if (request) {
        decideVerification(request.id, decision, reason);
        return;
      }
      setData((prev) => {
        const rows = prev[collection] as unknown as Array<{ id: string; account?: string }>;
        const next = rows.map((row) =>
          row.id === id
            ? {
                ...row,
                [field]: decision === "Approved" ? "Verified" : "Rejected",
                account:
                  decision === "Rejected"
                    ? "Suspended"
                    : row.account === "Pending"
                      ? "Active"
                      : row.account,
              }
            : row,
        );
        return {
          ...prev,
          [collection]: next,
          auditLogs: [
            makeAudit(
              {
                action: decision === "Approved" ? "Approved verification" : "Rejected verification",
                module,
              },
              `${label} marked ${decision.toLowerCase()}${reason ? ` — ${reason}` : ""}.`,
            ),
            ...prev.auditLogs,
          ],
          notifications: [
            {
              id: `CN-NT-L${Date.now()}`,
              type: "Verification" as const,
              title: decision === "Approved" ? "Verification approved" : "Verification rejected",
              body: `${label} was ${decision.toLowerCase()} by ${ADMIN_USER.name}.`,
              at: new Date().toISOString(),
              read: false,
              href: "/verification",
            },
            ...prev.notifications,
          ],
        } as AdminData;
      });
      toast(decision === "Approved" ? "Verification approved" : "Verification rejected", {
        tone: decision === "Approved" ? "success" : "info",
        description: `${label} is now marked ${decision === "Approved" ? "verified" : "rejected"}.`,
      });
    },
    [data.verifications, decideVerification, toast],
  );

  const setAccountStatus = useCallback(
    (params: {
      collection: AccountCollection;
      id: string;
      account: AccountStatus;
      label: string;
      module: string;
    }) => {
      const { collection, id, account, label, module } = params;
      setData((prev) => {
        const rows = prev[collection] as unknown as Array<{ id: string }>;
        return {
          ...prev,
          [collection]: rows.map((row) => (row.id === id ? { ...row, account } : row)),
          auditLogs: [
            makeAudit(
              { action: account === "Active" ? "Activated account" : "Suspended account", module },
              `${label} account marked ${account}.`,
            ),
            ...prev.auditLogs,
          ],
        } as AdminData;
      });
      toast(account === "Active" ? "Account activated" : "Account suspended", {
        tone: account === "Active" ? "success" : "info",
        description: `${label} is now ${account.toLowerCase()} on the platform.`,
      });
    },
    [toast],
  );

  const updateSettings = useCallback(
    <K extends keyof Settings>(section: K, changes: Partial<Settings[K]>, message?: string) => {
      setData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          [section]: { ...(prev.settings[section] as object), ...(changes as object) },
        },
        auditLogs: [
          makeAudit(
            { action: "Updated settings", module: "Settings" },
            `Updated ${String(section)} preferences.`,
          ),
          ...prev.auditLogs,
        ],
      }));
      if (message) toast(message);
    },
    [toast],
  );

  const savePermissions = useCallback(
    (rows: Settings["permissions"], message?: string) => {
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, permissions: rows },
        auditLogs: [
          makeAudit(
            { action: "Updated role permissions", module: "Settings" },
            "Role permission matrix updated.",
          ),
          ...prev.auditLogs,
        ],
      }));
      if (message) toast(message);
    },
    [toast],
  );

  const markNotificationRead = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    toast("All notifications marked as read");
  }, [toast]);

  const addDisputeMessage = useCallback((id: string, text: string, nextStatus?: DisputeStatus) => {
    setData((prev) => ({
      ...prev,
      disputes: prev.disputes.map((d) =>
        d.id === id
          ? {
              ...d,
              status: nextStatus ?? d.status,
              messages: [
                ...d.messages,
                {
                  author: ADMIN_USER.name,
                  role: "Admin" as const,
                  at: new Date().toISOString(),
                  text,
                },
              ],
            }
          : d,
      ),
      auditLogs: [
        makeAudit(
          {
            action: nextStatus ? `Dispute marked ${nextStatus}` : "Added dispute note",
            module: "Disputes",
          },
          `Case ${id}: ${text.slice(0, 110)}`,
        ),
        ...prev.auditLogs,
      ],
    }));
  }, []);

  const value = useMemo<AdminContextValue>(() => {
    const unreadNotifications = data.notifications.filter((n) => !n.read).length;
    const pendingVerifications = data.verifications.filter((v) => v.status === "Pending").length;
    return {
      data,
      toasts,
      toast,
      dismissToast,
      patch,
      addRecord,
      decideVerification,
      setEntityVerification,
      setAccountStatus,
      updateSettings,
      savePermissions,
      markNotificationRead,
      markAllNotificationsRead,
      addDisputeMessage,
      unreadNotifications,
      pendingVerifications,
    };
  }, [
    data,
    toasts,
    toast,
    dismissToast,
    patch,
    addRecord,
    decideVerification,
    setEntityVerification,
    setAccountStatus,
    updateSettings,
    savePermissions,
    markNotificationRead,
    markAllNotificationsRead,
    addDisputeMessage,
  ]);

  return (
    <AdminContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[120] flex flex-col items-end gap-2 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:items-start"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pop-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-border bg-card p-3.5 shadow-pop"
            role="status"
          >
            <span
              className={cn(
                "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg",
                t.tone === "success" && "bg-brand-soft text-brand-ink",
                t.tone === "info" && "bg-info-soft text-info-ink",
                t.tone === "danger" && "bg-danger-soft text-danger-ink",
              )}
            >
              {t.tone === "success" ? (
                <CheckCircle2 className="size-4" />
              ) : t.tone === "info" ? (
                <Info className="size-4" />
              ) : (
                <AlertTriangle className="size-4" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">{t.title}</p>
              {t.description ? (
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {t.description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider");
  return ctx;
}
