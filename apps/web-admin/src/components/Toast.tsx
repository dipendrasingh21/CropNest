import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastOptions {
  id?: string;
  type?: ToastType;
  title: string;
  body?: React.ReactNode;
  duration?: number;
  dismissible?: boolean;
}

interface InternalToast extends Required<Pick<ToastOptions, "id" | "type" | "dismissible">> {
  title: string;
  body?: React.ReactNode;
  duration: number;
  createdAt: number;
}

interface ToastContextValue {
  toasts: InternalToast[];
  show: (toast: ToastOptions) => string;
  showSuccess: (title: string, body?: React.ReactNode, opts?: Partial<ToastOptions>) => string;
  showError: (title: string, body?: React.ReactNode, opts?: Partial<ToastOptions>) => string;
  showInfo: (title: string, body?: React.ReactNode, opts?: Partial<ToastOptions>) => string;
  showWarning: (title: string, body?: React.ReactNode, opts?: Partial<ToastOptions>) => string;
  dismiss: (id: string) => void;
  clearAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let toastCounter = 0;
const generateId = () => {
  toastCounter += 1;
  return `toast-${Date.now()}-${toastCounter}`;
};

const DEFAULT_DURATION = 4000;

const TYPE_ICON: Record<ToastType, React.ReactNode> = {
  success: (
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
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  error: (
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
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
  info: (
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
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
  warning: (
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
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
};

const TYPE_ICON_BG: Record<ToastType, { bg: string; color: string }> = {
  success: { bg: "var(--brand-green-100)", color: "var(--brand-green-700)" },
  error: { bg: "var(--danger-soft)", color: "var(--danger)" },
  info: { bg: "var(--primary-soft)", color: "var(--primary)" },
  warning: { bg: "var(--warning-soft)", color: "var(--warning)" },
};

function ToastItemView({
  toast,
  onDismiss,
}: {
  toast: InternalToast;
  onDismiss: (id: string) => void;
}) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (toast.duration > 0) {
      timerRef.current = setTimeout(() => {
        onDismiss(toast.id);
      }, toast.duration);
    }
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [toast.id, toast.duration, onDismiss]);

  const { bg, color } = TYPE_ICON_BG[toast.type];

  return (
    <div className={`toast toast--${toast.type}`} role="status">
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: "50%",
          background: bg,
          color: color,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
        }}
      >
        {TYPE_ICON[toast.type]}
      </div>
      <div className="toast-content">
        <h5 className="toast-title">{toast.title}</h5>
        {toast.body && <p className="toast-body">{toast.body}</p>}
      </div>
      {toast.dismissible && (
        <button
          type="button"
          className="toast-close-btn"
          onClick={() => onDismiss(toast.id)}
          aria-label="Dismiss notification"
        >
          <svg
            width="14"
            height="14"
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
      )}
    </div>
  );
}

export interface ToastProviderProps {
  children: React.ReactNode;
  defaultDuration?: number;
  maxToasts?: number;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({
  children,
  defaultDuration = DEFAULT_DURATION,
  maxToasts = 5,
}) => {
  const [toasts, setToasts] = useState<InternalToast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setToasts([]);
  }, []);

  const show = useCallback(
    (opts: ToastOptions): string => {
      const id = opts.id || generateId();
      const nextToast: InternalToast = {
        id,
        type: opts.type ?? "info",
        title: opts.title,
        body: opts.body,
        duration: opts.duration ?? defaultDuration,
        dismissible: opts.dismissible ?? true,
        createdAt: Date.now(),
      };
      setToasts((prev) => {
        const combined = [...prev, nextToast];
        if (combined.length > maxToasts) {
          return combined.slice(combined.length - maxToasts);
        }
        return combined;
      });
      return id;
    },
    [defaultDuration, maxToasts],
  );

  const showSuccess = useCallback<ToastContextValue["showSuccess"]>(
    (title, body, opts) => show({ type: "success", title, body, ...opts }),
    [show],
  );
  const showError = useCallback<ToastContextValue["showError"]>(
    (title, body, opts) => show({ type: "error", title, body, ...opts }),
    [show],
  );
  const showInfo = useCallback<ToastContextValue["showInfo"]>(
    (title, body, opts) => show({ type: "info", title, body, ...opts }),
    [show],
  );
  const showWarning = useCallback<ToastContextValue["showWarning"]>(
    (title, body, opts) => show({ type: "warning", title, body, ...opts }),
    [show],
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toasts,
      show,
      showSuccess,
      showError,
      showInfo,
      showWarning,
      dismiss,
      clearAll,
    }),
    [toasts, show, showSuccess, showError, showInfo, showWarning, dismiss, clearAll],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <ToastItemView key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toasts: [],
      show: () => "",
      showSuccess: () => "",
      showError: () => "",
      showInfo: () => "",
      showWarning: () => "",
      dismiss: () => undefined,
      clearAll: () => undefined,
    };
  }
  return ctx;
}

export default ToastProvider;
