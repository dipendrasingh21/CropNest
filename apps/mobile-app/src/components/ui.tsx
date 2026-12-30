import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, X } from "lucide-react";
import { createPortal } from "react-dom";
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useEffect,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "../lib/cn";

/* ---------------------------------- Button --------------------------------- */

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "accent" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-brand text-brandInk shadow-lift hover:brightness-110 active:brightness-95",
  secondary: "bg-mint text-ink hover:bg-mintStrong/70",
  outline: "border border-line bg-surface text-ink hover:bg-surface2",
  ghost: "text-ink hover:bg-surface2",
  accent: "bg-accent text-onAccent shadow-card hover:brightness-105",
  danger: "bg-danger/10 text-danger hover:bg-danger/20",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  full?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  full,
  className,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        buttonVariants[variant],
        buttonSizes[size],
        full && "w-full",
        className,
      )}
      {...rest}
    />
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  tone?: "surface" | "brand" | "plain";
}

export function IconButton({
  label,
  tone = "surface",
  className,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        tone === "surface" && "border border-line bg-surface text-ink shadow-card",
        tone === "brand" && "bg-brand text-brandInk",
        tone === "plain" && "text-ink hover:bg-surface2",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ----------------------------------- Card ---------------------------------- */

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-card border border-line/70 bg-surface p-4 shadow-card", className)}>
      {children}
    </div>
  );
}

/* ---------------------------------- Badge ---------------------------------- */

export type BadgeTone = "success" | "info" | "warning" | "danger" | "accent" | "neutral" | "brand";

const badgeTones: Record<BadgeTone, string> = {
  success: "bg-success/10 text-success",
  info: "bg-info/10 text-info",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
  accent: "bg-accentSoft text-warning",
  neutral: "bg-surface2 text-muted",
  brand: "bg-mint text-brand dark:text-brandInk",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ----------------------------------- Chip ---------------------------------- */

export function Chip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[12px] font-semibold transition active:scale-95",
        active
          ? "border-brand bg-brand text-brandInk shadow-card"
          : "border-line bg-surface text-muted hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

/* --------------------------------- StatTile -------------------------------- */

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = "brand",
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  tone?: "brand" | "accent" | "info" | "success";
}) {
  const toneClass = {
    brand: "bg-mint text-brand dark:text-brandInk",
    accent: "bg-accentSoft text-warning",
    info: "bg-info/10 text-info",
    success: "bg-success/10 text-success",
  }[tone];

  return (
    <div className="rounded-card border border-line/70 bg-surface p-3.5 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          {label}
        </span>
        {icon ? (
          <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full", toneClass)}>
            {icon}
          </span>
        ) : null}
      </div>
      <div className="tnum mt-2 text-[22px] font-bold leading-none tracking-tight">{value}</div>
      {hint ? <div className="mt-1.5 text-[11px] font-medium text-muted">{hint}</div> : null}
    </div>
  );
}

/* ------------------------------ SectionHeader ------------------------------ */

export function SectionHeader({
  title,
  action,
  className,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <h2 className="text-[15px] font-bold tracking-tight">{title}</h2>
      {action}
    </div>
  );
}

/* --------------------------------- Progress -------------------------------- */

export function Progress({ value, tone = "brand" }: { value: number; tone?: "brand" | "accent" }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-mint">
      <motion.div
        className={cn("h-full rounded-full", tone === "brand" ? "bg-brand" : "bg-accent")}
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      />
    </div>
  );
}

/* --------------------------------- Segmented -------------------------------- */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex rounded-full bg-surface2 p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              "relative h-9 flex-1 rounded-full px-3 text-[12px] font-semibold transition",
              active ? "bg-surface text-ink shadow-card" : "text-muted",
            )}
          >
            {option.label}
            {typeof option.count === "number" ? (
              <span className="tnum ml-1 opacity-70">{option.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------- Sheet ---------------------------------- */

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setHost(document.getElementById("sheet-root"));
  }, []);
  if (!host) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className="pointer-events-auto absolute inset-0 z-40 flex flex-col justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close sheet"
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="no-scrollbar relative max-h-[88%] overflow-y-auto rounded-t-sheet bg-surface px-5 pb-6 pt-3 shadow-sheet sm:mx-auto sm:w-full sm:max-w-[560px] sm:px-6"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold tracking-tight">{title}</h3>
                {subtitle ? (
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{subtitle}</p>
                ) : null}
              </div>
              <IconButton
                label="Close"
                tone="plain"
                onClick={onClose}
                className="-mr-1 -mt-1 h-9 w-9"
              >
                <X className="h-5 w-5" strokeWidth={2.2} />
              </IconButton>
            </div>
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    host,
  );
}

/* ---------------------------------- Inputs --------------------------------- */

export const inputClass =
  "w-full rounded-2xl border border-line bg-surface2/60 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/15";

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between gap-2 text-[12px] font-semibold">
        <span>{label}</span>
        {hint ? <span className="font-medium text-muted">{hint}</span> : null}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-[12px] font-medium text-danger">{error}</span>
      ) : null}
    </label>
  );
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputClass, className)} {...rest} />;
}

export function SelectInput({
  className,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputClass, "appearance-none pr-9", className)} {...rest}>
      {children}
    </select>
  );
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(inputClass, "min-h-[88px] resize-none", className)} {...rest} />;
}

/* -------------------------------- EmptyState ------------------------------- */

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center rounded-card border border-dashed border-line bg-surface/60 px-6 py-9 text-center"
    >
      <span className="grid h-12 w-12 place-items-center rounded-full bg-mint text-brand dark:text-brandInk">
        {icon}
      </span>
      <h3 className="mt-3 text-[15px] font-bold">{title}</h3>
      <p className="mt-1 max-w-[240px] text-[13px] leading-relaxed text-muted">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </motion.div>
  );
}

/* ------------------------------ ScreenHeader ------------------------------- */

export function ScreenHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <div className="mb-4 flex items-center gap-3">
      <IconButton label="Go back" onClick={() => navigate(-1)} className="h-9 w-9">
        <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
      </IconButton>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-bold tracking-tight">{title}</h1>
        {subtitle ? (
          <p className="truncate text-[12px] font-medium text-muted">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

/* ---------------------------------- Demo tag -------------------------------- */

export function DemoTag({ label = "Demo data" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-line px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted">
      <span className="h-1.5 w-1.5 rounded-full bg-accent" />
      {label}
    </span>
  );
}
