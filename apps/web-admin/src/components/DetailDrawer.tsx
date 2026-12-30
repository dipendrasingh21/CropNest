import React, { useEffect } from "react";

export interface DetailDrawerProps {
  open: boolean;
  title: React.ReactNode;
  onClose: () => void;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: number | string;
  className?: string;
}

export const DetailDrawer: React.FC<DetailDrawerProps> = ({
  open,
  title,
  onClose,
  children,
  footer,
  maxWidth,
  className = "",
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const drawerStyle: React.CSSProperties = {};
  if (maxWidth !== undefined) {
    if (typeof maxWidth === "number") {
      drawerStyle.width = `min(${maxWidth}px, 100%)`;
    } else {
      drawerStyle.width = `min(${maxWidth}, 100%)`;
    }
  }

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside
        className={`drawer ${className}`.trim()}
        style={drawerStyle}
        role="dialog"
        aria-modal="true"
      >
        <div className="drawer-header">
          <h2 className="drawer-title">{title}</h2>
          <button type="button" className="drawer-close-btn" onClick={onClose} aria-label="Close">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="drawer-body">{children}</div>
        {footer && <div className="drawer-footer">{footer}</div>}
      </aside>
    </>
  );
};

export default DetailDrawer;
