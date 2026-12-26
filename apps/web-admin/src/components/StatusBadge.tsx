import React from 'react';

export type StatusBadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'muted'
  | 'pending';

export type StatusBadgeStatus =
  | 'ACTIVE'
  | 'VERIFIED'
  | 'SUCCESS'
  | 'INFO'
  | 'WARNING'
  | 'DANGER'
  | 'PENDING'
  | 'SUSPENDED'
  | 'MUTED'
  | 'INACTIVE'
  | 'OPEN'
  | 'RESOLVED'
  | 'COMPLETED'
  | 'DELIVERED'
  | 'PAID'
  | 'OPERATIONAL'
  | 'DEGRADED'
  | 'UNAVAILABLE'
  | 'NOT_CONFIGURED';

export interface StatusBadgeProps {
  status?: StatusBadgeStatus;
  variant?: StatusBadgeVariant;
  label?: string;
  showDot?: boolean;
  children?: React.ReactNode;
  className?: string;
}

const STATUS_VARIANT_MAP: Record<StatusBadgeStatus, { variant: StatusBadgeVariant; label: string }> = {
  ACTIVE: { variant: 'success', label: 'Active' },
  VERIFIED: { variant: 'success', label: 'Verified' },
  SUCCESS: { variant: 'success', label: 'Success' },
  COMPLETED: { variant: 'success', label: 'Completed' },
  DELIVERED: { variant: 'success', label: 'Delivered' },
  PAID: { variant: 'success', label: 'Paid' },
  OPERATIONAL: { variant: 'success', label: 'Operational' },
  RESOLVED: { variant: 'success', label: 'Resolved' },
  INFO: { variant: 'info', label: 'Info' },
  OPEN: { variant: 'info', label: 'Open' },
  WARNING: { variant: 'warning', label: 'Warning' },
  DEGRADED: { variant: 'warning', label: 'Degraded' },
  DANGER: { variant: 'danger', label: 'Danger' },
  SUSPENDED: { variant: 'danger', label: 'Suspended' },
  INACTIVE: { variant: 'danger', label: 'Inactive' },
  UNAVAILABLE: { variant: 'danger', label: 'Unavailable' },
  PENDING: { variant: 'pending', label: 'Pending' },
  NOT_CONFIGURED: { variant: 'pending', label: 'Not configured' },
  MUTED: { variant: 'muted', label: 'Muted' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  variant: variantOverride,
  label: labelOverride,
  showDot = true,
  children,
  className = '',
}) => {
  let variant: StatusBadgeVariant = 'muted';
  let label: string | undefined = labelOverride;

  if (status && STATUS_VARIANT_MAP[status]) {
    variant = STATUS_VARIANT_MAP[status].variant;
    if (!label) {
      label = STATUS_VARIANT_MAP[status].label;
    }
  }
  if (variantOverride) {
    variant = variantOverride;
  }

  const displayContent = children ?? label;

  return (
    <span className={`status-badge status-badge--${variant} ${className}`.trim()}>
      {showDot && <span className="status-badge-dot" aria-hidden="true" />}
      {displayContent}
    </span>
  );
};

export default StatusBadge;
