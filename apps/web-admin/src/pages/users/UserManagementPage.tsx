import { useEffect, useState } from "react";
import type { PublicUserDto, UserListResponse, UserRole, UserStatus } from "@scs/shared-types";
import {
  blockUserAdmin,
  createAdminUser,
  fetchUsersFiltered,
  restoreUserAdmin,
  reviewUserAppealAdmin,
  revokeManagedAdminSessions,
  updateManagedUserAdmin,
  verifySuperAdminPassword,
} from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { SearchInput } from "@/components/SearchInput";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PaginationControls } from "@/components/PaginationControls";
import { useToast } from "@/components/Toast";
import { readStoredSession } from "@/utils/session";

const roleLabels: Record<string, string> = {
  FARMER: "Farmer",
  BUYER: "Buyer",
  STORAGE_OWNER: "Storage Owner",
  TRANSPORTER: "Transporter",
  FPO: "FPO",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super Admin",
};

const statusLabels: Record<string, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
  PENDING: "Pending",
  PERMANENTLY_BANNED: "Permanently Banned",
};

const verificationLabels: Record<string, string> = {
  PENDING: "Pending",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
};

function getRoleChipClass(role: string): string {
  const roleColors: Record<string, string> = {
    FARMER: "status-badge--success",
    BUYER: "status-badge--info",
    STORAGE_OWNER: "status-badge--warning",
    TRANSPORTER: "status-badge--info",
    FPO: "status-badge--success",
    ADMIN: "status-badge--danger",
    SUPER_ADMIN: "status-badge--danger",
  };
  return roleColors[role] || "status-badge--muted";
}

function getStatusBadgeClass(status: string): string {
  const statusColors: Record<string, string> = {
    ACTIVE: "status-badge--success",
    INACTIVE: "status-badge--muted",
    SUSPENDED: "status-badge--danger",
    PENDING: "status-badge--warning",
    PERMANENTLY_BANNED: "status-badge--danger",
  };
  return statusColors[status] || "status-badge--muted";
}

function getVerificationBadgeClass(status: string): string {
  const verificationColors: Record<string, string> = {
    PENDING: "status-badge--warning",
    VERIFIED: "status-badge--success",
    REJECTED: "status-badge--danger",
  };
  return verificationColors[status] || "status-badge--muted";
}

export function UserManagementPage() {
  const pageSize = 20;
  const [users, setUsers] = useState<PublicUserDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "SUSPENDED" | "PENDING">(
    "ALL",
  );
  const [pendingAppeals, setPendingAppeals] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [blockTarget, setBlockTarget] = useState<PublicUserDto | null>(null);
  const [blockReason, setBlockReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [appealTarget, setAppealTarget] = useState<PublicUserDto | null>(null);
  const [adminDialog, setAdminDialog] = useState<"closed" | "verify" | "create">("closed");
  const [superAdminPassword, setSuperAdminPassword] = useState("");
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminPasswordConfirm, setNewAdminPasswordConfirm] = useState("");
  const [editTarget, setEditTarget] = useState<PublicUserDto | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const currentUser = readStoredSession()?.user;
  const toast = useToast();

  const reload = () => setReloadKey((value) => value + 1);

  const submitBlock = async () => {
    if (!blockTarget || blockReason.trim().length < 10) return;
    setActionLoading(true);
    try {
      await blockUserAdmin(blockTarget.id, blockReason.trim());
      toast.showSuccess("User blocked", `${blockTarget.name} was suspended for 15 days.`);
      setBlockTarget(null);
      setBlockReason("");
      reload();
    } catch (error) {
      toast.showError(
        "Block failed",
        error instanceof Error ? error.message : "Unable to block user.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const unblock = async (user: PublicUserDto) => {
    setActionLoading(true);
    try {
      await restoreUserAdmin(user.id, { reason: "Administrative reactivation" });
      toast.showSuccess("User reactivated", `${user.name} is active again.`);
      reload();
    } catch (error) {
      toast.showError(
        "Reactivation failed",
        error instanceof Error ? error.message : "Unable to reactivate user.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const reviewAppeal = async (decision: "APPROVE" | "REJECT") => {
    if (!appealTarget) return;
    setActionLoading(true);
    try {
      await reviewUserAppealAdmin(appealTarget.id, { decision });
      toast.showSuccess(
        decision === "APPROVE" ? "Account reactivated" : "Appeal rejected",
        decision === "APPROVE"
          ? `${appealTarget.name} can sign in again.`
          : `${appealTarget.name} was permanently banned.`,
      );
      setAppealTarget(null);
      reload();
    } catch (error) {
      toast.showError(
        "Appeal review failed",
        error instanceof Error ? error.message : "Unable to review appeal.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const verifySuperAdmin = async () => {
    setActionLoading(true);
    try {
      await verifySuperAdminPassword(superAdminPassword);
      setAdminDialog("create");
    } catch (error) {
      toast.showError(
        "Verification failed",
        error instanceof Error ? error.message : "Password verification failed.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const submitNewAdmin = async () => {
    if (!newAdminName.trim() || !newAdminEmail.trim() || newAdminPassword.length < 8) return;
    if (newAdminPassword !== newAdminPasswordConfirm) {
      toast.showError("Passwords do not match", "Enter the same password in both fields.");
      return;
    }
    setActionLoading(true);
    try {
      await createAdminUser({
        name: newAdminName.trim(),
        email: newAdminEmail.trim(),
        password: newAdminPassword,
        role: "ADMIN",
        superAdminPassword,
      });
      toast.showSuccess("Admin created", `${newAdminName.trim()} can now sign in as an admin.`);
      setAdminDialog("closed");
      setSuperAdminPassword("");
      setNewAdminName("");
      setNewAdminEmail("");
      setNewAdminPassword("");
      setNewAdminPasswordConfirm("");
      reload();
    } catch (error) {
      toast.showError(
        "Admin creation failed",
        error instanceof Error ? error.message : "Unable to create admin.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const closeAdminDialog = () => {
    if (actionLoading) return;
    setAdminDialog("closed");
    setSuperAdminPassword("");
    setNewAdminName("");
    setNewAdminEmail("");
    setNewAdminPassword("");
    setNewAdminPasswordConfirm("");
  };

  const canManageAdmin = (target: PublicUserDto) =>
    currentUser?.role === "SUPER_ADMIN" && target.role === "ADMIN" && target.id !== currentUser.id;

  const openEditAdmin = (target: PublicUserDto) => {
    setEditTarget(target);
    setEditName(target.name);
    setEditEmail(target.email ?? "");
    setEditPhone(target.phone ?? "");
  };

  const saveManagedUser = async () => {
    if (!editTarget || !canManageAdmin(editTarget)) return;
    setActionLoading(true);
    try {
      await updateManagedUserAdmin(editTarget.id, {
        name: editName.trim(),
        email: editEmail.trim() || null,
        phone: editPhone.trim() || null,
      });
      toast.showSuccess("Admin updated", `${editName.trim()}'s account was updated.`);
      setEditTarget(null);
      reload();
    } catch (error) {
      toast.showError(
        "Admin update failed",
        error instanceof Error ? error.message : "Unable to update admin.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const revokeAdminSessions = async (target: PublicUserDto) => {
    if (!canManageAdmin(target)) return;
    setActionLoading(true);
    try {
      const result = await revokeManagedAdminSessions(target.id);
      toast.showSuccess(
        "Sessions revoked",
        `${result.revoked} session(s) revoked for ${target.name}.`,
      );
    } catch (error) {
      toast.showError(
        "Session revocation failed",
        error instanceof Error ? error.message : "Unable to revoke sessions.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    setError(null);
    void fetchUsersFiltered({
      page,
      pageSize,
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(roleFilter !== "ALL" ? { role: roleFilter } : {}),
      ...(statusFilter !== "ALL" ? { status: statusFilter as UserStatus } : {}),
      ...(pendingAppeals ? { pendingAppeal: true } : {}),
    })
      .then((result: UserListResponse) => {
        if (!isCurrent) return;
        const lastPage = Math.max(1, Math.ceil(result.total / pageSize));
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setUsers(result.items);
        setTotal(result.total);
      })
      .catch((caughtError: unknown) => {
        if (!isCurrent) return;
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "User management data could not be loaded.",
        );
        setUsers([]);
        setTotal(0);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [page, pageSize, roleFilter, search, statusFilter, pendingAppeals, reloadKey]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">User Management</h2>
            <p className="page-header-subtitle">
              Manage platform accounts, review verifications, and handle suspensions
            </p>
          </div>
          <div className="page-header-actions">
            {currentUser?.role === "SUPER_ADMIN" && (
              <button className="primary-button" onClick={() => setAdminDialog("verify")}>
                + Add New Admin
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <SearchInput
            id="user-search"
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            ariaLabel="Search name or email"
            placeholder="Search by name or email..."
          />
        </div>
        <label className="sr-only" htmlFor="user-role-filter">
          Role
        </label>
        <select
          id="user-role-filter"
          className="form-select"
          value={roleFilter}
          onChange={(event) => {
            setRoleFilter(event.target.value as UserRole | "ALL");
            setPage(1);
          }}
          style={{ minWidth: "160px" }}
        >
          <option value="ALL">All roles</option>
          {Object.entries(roleLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="user-status-filter">
          Status
        </label>
        <select
          id="user-status-filter"
          className="form-select"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as typeof statusFilter);
            setPage(1);
          }}
          style={{ minWidth: "140px" }}
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="PENDING">Pending</option>
        </select>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={pendingAppeals}
            onChange={(event) => {
              setPendingAppeals(event.target.checked);
              setPage(1);
            }}
          />
          <span className="toggle-slider"></span>
          <span style={{ fontSize: "0.9rem", color: "var(--text-primary)" }}>Pending Appeals</span>
        </label>
      </div>

      {error ? (
        <ErrorState
          title="User data could not be loaded"
          message={error}
          onRetry={() => setReloadKey((value) => value + 1)}
        />
      ) : isLoading ? (
        <LoadingState
          title="Loading User Management"
          message="Fetching users from the admin API…"
        />
      ) : users.length === 0 ? (
        <EmptyState
          title="No users found"
          message="No users match the current search and filters."
        />
      ) : (
        <div className="data-table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: "20%" }}>User</th>
                <th style={{ width: "12%" }}>Role</th>
                <th style={{ width: "12%" }}>Status</th>
                <th style={{ width: "12%" }}>Verification</th>
                <th style={{ width: "18%" }}>Email</th>
                <th style={{ width: "14%" }}>Phone</th>
                <th style={{ width: "12%" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span
                        className="avatar"
                        style={{ width: "36px", height: "36px", fontSize: "0.85rem" }}
                      >
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: "0.9rem",
                            color: "var(--text-primary)",
                          }}
                        >
                          {user.name}
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                          ID: {user.id.slice(0, 8)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`badge-chip ${getRoleChipClass(user.role)}`}>
                      {roleLabels[user.role] ?? user.role}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${getStatusBadgeClass(user.status)}`}>
                      <span className="status-badge-dot"></span>
                      {statusLabels[user.status] ?? user.status}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`status-badge ${getVerificationBadgeClass(user.verificationStatus)}`}
                    >
                      {verificationLabels[user.verificationStatus] ?? user.verificationStatus}
                    </span>
                  </td>
                  <td style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {user.email ?? "—"}
                  </td>
                  <td style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {user.phone ?? "—"}
                  </td>
                  <td>
                    {user.role === "SUPER_ADMIN" ? (
                      <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>Protected</span>
                    ) : pendingAppeals && user.appealText ? (
                      <button
                        className="primary-button"
                        style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                        disabled={actionLoading}
                        onClick={() => setAppealTarget(user)}
                      >
                        Review Appeal
                      </button>
                    ) : user.status === "SUSPENDED" ? (
                      user.role !== "ADMIN" || canManageAdmin(user) ? (
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          <button
                            className="secondary-button"
                            style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                            disabled={actionLoading}
                            onClick={() => void unblock(user)}
                          >
                            Unblock
                          </button>
                          {canManageAdmin(user) && (
                            <button
                              className="ghost-button"
                              style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                              disabled={actionLoading}
                              onClick={() => void revokeAdminSessions(user)}
                            >
                              Revoke Sessions
                            </button>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                          Protected
                        </span>
                      )
                    ) : user.role === "ADMIN" ? (
                      canManageAdmin(user) ? (
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          <button
                            className="secondary-button"
                            style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                            disabled={actionLoading}
                            onClick={() => openEditAdmin(user)}
                          >
                            Edit
                          </button>
                          <button
                            className="danger-button"
                            style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                            disabled={actionLoading}
                            onClick={() => {
                              setBlockTarget(user);
                              setBlockReason("");
                            }}
                          >
                            Block
                          </button>
                          <button
                            className="ghost-button"
                            style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                            disabled={actionLoading}
                            onClick={() => void revokeAdminSessions(user)}
                          >
                            Revoke Sessions
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>
                          Protected
                        </span>
                      )
                    ) : (
                      <button
                        className="danger-button"
                        style={{ padding: "6px 12px", fontSize: "0.85rem" }}
                        disabled={actionLoading}
                        onClick={() => {
                          setBlockTarget(user);
                          setBlockReason("");
                        }}
                      >
                        Block
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!error && totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">
            Page {page} of {totalPages} · {total} users
          </div>
          <PaginationControls
            page={page}
            totalPages={totalPages}
            disabled={isLoading}
            onPageChange={setPage}
          />
        </div>
      )}
      <ConfirmDialog
        open={Boolean(editTarget)}
        title={`Edit ${editTarget?.role === "ADMIN" ? "Admin" : "User"}`}
        description="Update the account identity details. Changes are recorded in the audit log."
        confirmLabel={actionLoading ? "Saving…" : "Save changes"}
        confirmDisabled={
          actionLoading || !editName.trim() || !editTarget || !canManageAdmin(editTarget)
        }
        onCancel={() => {
          if (!actionLoading) setEditTarget(null);
        }}
        onConfirm={() => void saveManagedUser()}
      >
        <div className="form-stack">
          <div className="form-field-2x">
            <label className="form-label" htmlFor="managed-user-name">
              Name <span style={{ color: "var(--danger)" }}>*</span>
            </label>
            <input
              id="managed-user-name"
              className="form-input"
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
            />
          </div>
          <div className="form-field-2x">
            <label className="form-label" htmlFor="managed-user-email">
              Email
            </label>
            <input
              id="managed-user-email"
              className="form-input"
              type="email"
              value={editEmail}
              onChange={(event) => setEditEmail(event.target.value)}
            />
          </div>
          <div className="form-field-2x">
            <label className="form-label" htmlFor="managed-user-phone">
              Phone
            </label>
            <input
              id="managed-user-phone"
              className="form-input"
              type="tel"
              value={editPhone}
              onChange={(event) => setEditPhone(event.target.value)}
            />
          </div>
        </div>
      </ConfirmDialog>
      <ConfirmDialog
        open={adminDialog === "verify"}
        title="Confirm Super Admin password"
        description="Verify your password before opening the admin creation form."
        confirmLabel={actionLoading ? "Verifying…" : "Verify & Continue"}
        confirmDisabled={actionLoading || !superAdminPassword}
        onCancel={closeAdminDialog}
        onConfirm={() => void verifySuperAdmin()}
      >
        <div className="form-field-2x">
          <label className="form-label" htmlFor="super-admin-password">
            Super Admin password <span style={{ color: "var(--danger)" }}>*</span>
          </label>
          <input
            id="super-admin-password"
            className="form-input"
            type="password"
            autoComplete="current-password"
            value={superAdminPassword}
            onChange={(event) => setSuperAdminPassword(event.target.value)}
          />
        </div>
      </ConfirmDialog>
      <ConfirmDialog
        open={adminDialog === "create"}
        title="Create administrator"
        description="The new account will have administrator access."
        confirmLabel={actionLoading ? "Creating…" : "Create Admin"}
        confirmDisabled={
          actionLoading ||
          !newAdminName.trim() ||
          !newAdminEmail.trim() ||
          newAdminPassword.length < 8 ||
          newAdminPassword !== newAdminPasswordConfirm
        }
        onCancel={closeAdminDialog}
        onConfirm={() => void submitNewAdmin()}
      >
        <div className="form-stack">
          <div className="form-field-2x">
            <label className="form-label" htmlFor="new-admin-name">
              Name <span style={{ color: "var(--danger)" }}>*</span>
            </label>
            <input
              id="new-admin-name"
              className="form-input"
              autoComplete="name"
              value={newAdminName}
              onChange={(event) => setNewAdminName(event.target.value)}
            />
          </div>
          <div className="form-field-2x">
            <label className="form-label" htmlFor="new-admin-email">
              Email <span style={{ color: "var(--danger)" }}>*</span>
            </label>
            <input
              id="new-admin-email"
              className="form-input"
              type="email"
              autoComplete="email"
              value={newAdminEmail}
              onChange={(event) => setNewAdminEmail(event.target.value)}
            />
          </div>
          <div className="form-field-2x">
            <label className="form-label" htmlFor="new-admin-role">
              Role <span style={{ color: "var(--danger)" }}>*</span>
            </label>
            <input id="new-admin-role" className="form-input" value="ADMIN" readOnly />
          </div>
          <div className="form-field-2x">
            <label className="form-label" htmlFor="new-admin-password">
              Temporary password <span style={{ color: "var(--danger)" }}>*</span>
            </label>
            <p className="form-hint">At least 8 characters</p>
            <input
              id="new-admin-password"
              className="form-input"
              type="password"
              autoComplete="new-password"
              value={newAdminPassword}
              onChange={(event) => setNewAdminPassword(event.target.value)}
            />
          </div>
          <div className="form-field-2x">
            <label className="form-label" htmlFor="new-admin-password-confirm">
              Confirm password <span style={{ color: "var(--danger)" }}>*</span>
            </label>
            <input
              id="new-admin-password-confirm"
              className="form-input"
              type="password"
              autoComplete="new-password"
              value={newAdminPasswordConfirm}
              onChange={(event) => setNewAdminPasswordConfirm(event.target.value)}
            />
          </div>
        </div>
      </ConfirmDialog>
      <ConfirmDialog
        open={Boolean(blockTarget)}
        title={`Block ${blockTarget?.name ?? "user"}?`}
        description="The account will be suspended for 15 days and active sessions will be revoked. A reason is required."
        confirmLabel={actionLoading ? "Blocking…" : "Block user"}
        danger
        confirmDisabled={actionLoading || blockReason.trim().length < 10}
        onCancel={() => {
          if (!actionLoading) setBlockTarget(null);
        }}
        onConfirm={() => void submitBlock()}
      >
        <div className="form-field-2x">
          <label className="form-label" htmlFor="block-reason">
            Reason <span style={{ color: "var(--danger)" }}>*</span>
          </label>
          <p className="form-hint">{blockReason.trim().length}/10 minimum characters</p>
          <textarea
            id="block-reason"
            className="form-textarea"
            rows={4}
            value={blockReason}
            onChange={(event) => setBlockReason(event.target.value)}
            placeholder="Explain why this account is being blocked"
          />
        </div>
      </ConfirmDialog>
      <ConfirmDialog
        open={Boolean(appealTarget)}
        title={`Review appeal from ${appealTarget?.name ?? "user"}`}
        confirmLabel={actionLoading ? "Processing…" : "Reactivate Account"}
        confirmDisabled={actionLoading}
        onCancel={() => {
          if (!actionLoading) setAppealTarget(null);
        }}
        onConfirm={() => void reviewAppeal("APPROVE")}
      >
        <div className="form-stack" style={{ gap: "16px" }}>
          <div>
            <strong style={{ color: "var(--text-primary)" }}>User:</strong>
            <p style={{ margin: "4px 0 0", color: "var(--text-secondary)" }}>
              {appealTarget?.name}
            </p>
          </div>
          <div>
            <strong style={{ color: "var(--text-primary)" }}>Reason for block:</strong>
            <p style={{ margin: "4px 0 0", color: "var(--text-secondary)" }}>
              {appealTarget?.suspensionReason ?? "Not recorded"}
            </p>
          </div>
          <div>
            <strong style={{ color: "var(--text-primary)" }}>Appeal:</strong>
            <p style={{ margin: "4px 0 0", color: "var(--text-secondary)" }}>
              {appealTarget?.appealText ?? "No appeal text"}
            </p>
          </div>
          <button
            className="danger-button"
            style={{ width: "100%" }}
            disabled={actionLoading}
            onClick={() => void reviewAppeal("REJECT")}
          >
            Reject &amp; Permanent Ban
          </button>
        </div>
      </ConfirmDialog>
    </div>
  );
}
