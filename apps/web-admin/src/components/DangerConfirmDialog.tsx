import React, { useState, useEffect } from 'react';
import { ConfirmDialog } from './ConfirmDialog';

export interface DangerConfirmDialogProps {
  open: boolean;
  title: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmDisabled?: boolean;
  children?: React.ReactNode;
  className?: string;
  requireConfirmationCheckbox?: boolean;
  checkboxLabel?: React.ReactNode;
}

export const DangerConfirmDialog: React.FC<DangerConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Confirm Action',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  confirmDisabled = false,
  children,
  className = '',
  requireConfirmationCheckbox = true,
  checkboxLabel = 'I understand this action cannot be undone',
}) => {
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!open) {
      setChecked(false);
    }
  }, [open]);

  const isConfirmDisabled = confirmDisabled || (requireConfirmationCheckbox && !checked);

  return (
    <ConfirmDialog
      open={open}
      title={title}
      danger
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      onConfirm={onConfirm}
      onCancel={onCancel}
      confirmDisabled={isConfirmDisabled}
      className={className}
    >
      {description && (
        <div style={{ color: 'var(--muted)', marginBottom: 16 }}>{description}</div>
      )}
      {children}
      {requireConfirmationCheckbox && (
        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: 12,
            borderRadius: 12,
            background: 'var(--danger-soft)',
            border: '1px solid rgba(220, 38, 38, 0.2)',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            style={{ marginTop: 3, cursor: 'pointer' }}
          />
          <span style={{ fontSize: '0.9rem', color: 'var(--danger)', fontWeight: 500 }}>
            {checkboxLabel}
          </span>
        </label>
      )}
    </ConfirmDialog>
  );
};

export default DangerConfirmDialog;
