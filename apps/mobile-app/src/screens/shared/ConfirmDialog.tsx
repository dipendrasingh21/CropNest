import type { ReactNode } from "react";
import { Button, Sheet } from "../../components/ui";

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  children?: ReactNode;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title} subtitle={body}>
      {children}
      <div className="mt-4 flex gap-2">
        <Button variant="outline" full onClick={onClose}>
          {cancelLabel}
        </Button>
        <Button
          full
          variant={tone === "danger" ? "danger" : "primary"}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  );
}
