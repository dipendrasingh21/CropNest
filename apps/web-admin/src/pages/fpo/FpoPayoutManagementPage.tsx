import { useCallback, useEffect, useState } from "react";
import {
  fetchAdminFpoPayouts,
  createAdminFpoOrganization,
  fetchAdminFpoOrganizations,
  recordAdminFpoPayout,
  reviewAdminFpoPayout,
  updateAdminFpoVerification,
} from "@/api/client";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { LoadingState } from "@/components/LoadingState";
import { useToast } from "@/components/Toast";

type PayoutStatus = "PENDING" | "APPROVED" | "REJECTED" | "PAID";
interface FpoPayout {
  id: string;
  amount: string;
  currency: string;
  reason: string;
  status: PayoutStatus;
  reviewNote: string | null;
  paymentReference: string | null;
  createdAt: string;
  fpo: { id: string; name: string };
  member: { id: string; name: string; phone: string | null; email: string | null };
  requestedBy: { id: string; name: string };
}
interface FpoOrganization {
  id: string;
  name: string;
  registrationNumber: string | null;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  memberships: { user: { id: string; name: string; email: string | null; phone: string | null } }[];
  _count: { memberships: number };
}

const statuses: PayoutStatus[] = ["PENDING", "APPROVED", "REJECTED", "PAID"];

export function FpoPayoutManagementPage() {
  const [status, setStatus] = useState<PayoutStatus | "ALL">("PENDING");
  const [items, setItems] = useState<FpoPayout[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [paymentReferences, setPaymentReferences] = useState<Record<string, string>>({});
  const [organizations, setOrganizations] = useState<FpoOrganization[]>([]);
  const [organizationName, setOrganizationName] = useState("");
  const [managerUserId, setManagerUserId] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const toast = useToast();

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetchAdminFpoPayouts<FpoPayout[]>(
        status === "ALL" ? undefined : { status },
      );
      setItems(response);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load FPO payouts.");
    } finally {
      setIsLoading(false);
    }
  }, [status]);

  const loadOrganizations = useCallback(async () => {
    try {
      setOrganizations(await fetchAdminFpoOrganizations<FpoOrganization[]>());
    } catch (loadError) {
      toast.showError(
        "FPO organizations could not be loaded",
        loadError instanceof Error ? loadError.message : "Unable to load FPOs.",
      );
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    void loadOrganizations();
  }, [loadOrganizations]);

  const review = async (item: FpoPayout, decision: "APPROVED" | "REJECTED") => {
    const reviewNote = reviewNotes[item.id]?.trim() ?? "";
    if (reviewNote.length < 5) {
      toast.showError(
        "Review note required",
        "Enter at least 5 characters before reviewing this payout.",
      );
      return;
    }
    setActiveAction(item.id);
    try {
      await reviewAdminFpoPayout(item.id, { status: decision, reviewNote });
      toast.showSuccess(
        decision === "APPROVED" ? "Payout approved" : "Payout rejected",
        "The payout review was recorded.",
      );
      await load();
    } catch (actionError) {
      toast.showError(
        "Payout review failed",
        actionError instanceof Error ? actionError.message : "Unable to review payout.",
      );
    } finally {
      setActiveAction(null);
    }
  };

  const recordPaid = async (item: FpoPayout) => {
    const paymentReference = paymentReferences[item.id]?.trim() ?? "";
    if (paymentReference.length < 3) {
      toast.showError(
        "Payment reference required",
        "Enter the reference for the external manual transfer.",
      );
      return;
    }
    setActiveAction(item.id);
    try {
      await recordAdminFpoPayout(item.id, { paymentReference });
      toast.showSuccess(
        "Manual payout recorded",
        "The transfer reference has been saved; no transfer was initiated by CropNest.",
      );
      await load();
    } catch (actionError) {
      toast.showError(
        "Payout recording failed",
        actionError instanceof Error ? actionError.message : "Unable to record payout.",
      );
    } finally {
      setActiveAction(null);
    }
  };

  const createOrganization = async () => {
    if (!organizationName.trim() || !managerUserId.trim()) return;
    try {
      await createAdminFpoOrganization({
        name: organizationName.trim(),
        managerUserId: managerUserId.trim(),
        ...(registrationNumber.trim() ? { registrationNumber: registrationNumber.trim() } : {}),
      });
      setOrganizationName("");
      setManagerUserId("");
      setRegistrationNumber("");
      toast.showSuccess("FPO created", "The organization is pending verification.");
      await loadOrganizations();
    } catch (createError) {
      toast.showError(
        "FPO creation failed",
        createError instanceof Error ? createError.message : "Unable to create the organization.",
      );
    }
  };

  const setOrganizationVerification = async (
    fpoId: string,
    verificationStatus: "VERIFIED" | "REJECTED",
  ) => {
    try {
      await updateAdminFpoVerification(fpoId, { verificationStatus });
      toast.showSuccess(
        "FPO status updated",
        `Organization marked ${verificationStatus.toLowerCase()}.`,
      );
      await loadOrganizations();
    } catch (updateError) {
      toast.showError(
        "FPO status update failed",
        updateError instanceof Error ? updateError.message : "Unable to update organization.",
      );
    }
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2 className="page-header-title">FPO Payout Review</h2>
            <p className="page-header-subtitle">
              Review requests and record externally completed transfers. CropNest does not transfer
              funds.
            </p>
          </div>
          <label className="form-field">
            <span className="form-label">Status</span>
            <select
              aria-label="Payout status"
              className="form-select"
              value={status}
              onChange={(event) => setStatus(event.target.value as PayoutStatus | "ALL")}
            >
              <option value="ALL">All statuses</option>
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <section
        className="panel"
        aria-labelledby="fpo-organization-heading"
        style={{ marginBottom: 24 }}
      >
        <div className="panel-header">
          <div>
            <h3 id="fpo-organization-heading">FPO Organizations</h3>
            <p>
              Create an organization for an existing active FPO-role account, then verify its
              registration.
            </p>
          </div>
        </div>
        <div className="filter-bar">
          <label className="form-field">
            <span className="form-label">Organization name</span>
            <input
              className="form-input"
              value={organizationName}
              onChange={(event) => setOrganizationName(event.target.value)}
            />
          </label>
          <label className="form-field">
            <span className="form-label">Manager user ID</span>
            <input
              className="form-input"
              value={managerUserId}
              onChange={(event) => setManagerUserId(event.target.value)}
            />
          </label>
          <label className="form-field">
            <span className="form-label">Registration number</span>
            <input
              className="form-input"
              value={registrationNumber}
              onChange={(event) => setRegistrationNumber(event.target.value)}
            />
          </label>
          <button
            className="primary-button"
            disabled={!organizationName.trim() || !managerUserId.trim()}
            onClick={() => void createOrganization()}
          >
            Create FPO
          </button>
        </div>
        <div className="data-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Organization</th>
                <th>Manager</th>
                <th>Members</th>
                <th>Verification</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {organizations.map((organization) => (
                <tr key={organization.id}>
                  <td>
                    {organization.name}
                    <div>{organization.registrationNumber ?? "No registration number"}</div>
                  </td>
                  <td>{organization.memberships[0]?.user.name ?? "Manager unavailable"}</td>
                  <td>{organization._count.memberships}</td>
                  <td>{organization.verificationStatus}</td>
                  <td>
                    {organization.verificationStatus !== "VERIFIED" ? (
                      <button
                        className="primary-button"
                        onClick={() =>
                          void setOrganizationVerification(organization.id, "VERIFIED")
                        }
                      >
                        Verify
                      </button>
                    ) : (
                      <button
                        className="danger-button"
                        onClick={() =>
                          void setOrganizationVerification(organization.id, "REJECTED")
                        }
                      >
                        Revoke verification
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {isLoading ? <LoadingState message="Loading payout requests..." /> : null}
      {error ? (
        <ErrorState
          title="Payouts could not be loaded"
          message={error}
          onRetry={() => void load()}
        />
      ) : null}
      {!isLoading && !error && items.length === 0 ? (
        <EmptyState message="No payout requests match this status." />
      ) : null}

      {!isLoading && !error && items.length > 0 ? (
        <div className="data-table-wrap">
          <table>
            <thead>
              <tr>
                <th>FPO / Member</th>
                <th>Amount</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Review / Manual payment</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.fpo.name}</strong>
                    <div>{item.member.name}</div>
                    <small>{item.member.phone ?? item.member.email ?? "No contact listed"}</small>
                  </td>
                  <td>
                    {item.currency} {item.amount}
                  </td>
                  <td>{item.reason}</td>
                  <td>{item.status}</td>
                  <td>
                    {item.status === "PENDING" ? (
                      <div className="form-stack">
                        <label className="sr-only" htmlFor={`review-note-${item.id}`}>
                          Review note for {item.member.name}
                        </label>
                        <textarea
                          id={`review-note-${item.id}`}
                          className="form-textarea"
                          value={reviewNotes[item.id] ?? ""}
                          onChange={(event) =>
                            setReviewNotes((current) => ({
                              ...current,
                              [item.id]: event.target.value,
                            }))
                          }
                          placeholder="Review note"
                        />
                        <div className="page-header-actions">
                          <button
                            className="primary-button"
                            disabled={activeAction === item.id}
                            onClick={() => void review(item, "APPROVED")}
                          >
                            Approve
                          </button>
                          <button
                            className="danger-button"
                            disabled={activeAction === item.id}
                            onClick={() => void review(item, "REJECTED")}
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ) : item.status === "APPROVED" ? (
                      <div className="form-stack">
                        <label className="sr-only" htmlFor={`payment-ref-${item.id}`}>
                          Manual payment reference for {item.member.name}
                        </label>
                        <input
                          id={`payment-ref-${item.id}`}
                          className="form-input"
                          value={paymentReferences[item.id] ?? ""}
                          onChange={(event) =>
                            setPaymentReferences((current) => ({
                              ...current,
                              [item.id]: event.target.value,
                            }))
                          }
                          placeholder="External transfer reference"
                        />
                        <button
                          className="primary-button"
                          disabled={activeAction === item.id}
                          onClick={() => void recordPaid(item)}
                        >
                          Record paid
                        </button>
                      </div>
                    ) : (
                      <div>
                        {item.reviewNote ?? "—"}
                        {item.paymentReference ? <div>Ref: {item.paymentReference}</div> : null}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
