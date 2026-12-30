import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Field, SelectInput, TextArea, TextInput, inputClass } from "../../components/ui";
import { cn } from "../../lib/cn";

export type FormFieldType =
  "text" | "number" | "select" | "date" | "email" | "tel" | "password" | "textarea";

export interface FormField {
  name: string;
  label: string;
  type?: FormFieldType;
  options?: Array<{ value: string; label: string }>;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: string;
  span?: 1 | 2;
  disabled?: boolean;
  autoComplete?: string;
}

export type FormValues = Record<string, string>;

export function useForm(initial: FormValues, fields: FormField[]) {
  const [values, setValues] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setValue = (name: string, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const reset = (next: FormValues = initial) => {
    setValues(next);
    setErrors({});
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    for (const field of fields) {
      const raw = (values[field.name] ?? "").trim();
      if (field.required && !raw) {
        next[field.name] = "This field is required";
        continue;
      }
      if (!raw) continue;
      if (field.type === "number") {
        const num = Number(raw);
        if (!Number.isFinite(num)) next[field.name] = "Enter a valid number";
        else if (field.min !== undefined && num < field.min)
          next[field.name] = `Must be at least ${field.min}`;
        else if (field.max !== undefined && num > field.max)
          next[field.name] = `Must be at most ${field.max}`;
      }
      if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
        next[field.name] = "Enter a valid email address";
      }
      if (field.type === "tel" && !/^[0-9+\-\s]{10,15}$/.test(raw)) {
        next[field.name] = "Enter a valid phone number";
      }
      if (field.type === "password" && raw.length < 8) {
        next[field.name] = "Use at least 8 characters";
      }
      if (field.type === "date" && Number.isNaN(new Date(raw).getTime())) {
        next[field.name] = "Pick a valid date";
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  return { values, errors, setValue, setErrors, reset, validate };
}

export function PasswordInput({
  value,
  onChange,
  placeholder,
  autoComplete,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-label={ariaLabel}
        className={cn(inputClass, "pr-12", className)}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-surface2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
      </button>
    </div>
  );
}

export function FormFields({
  fields,
  values,
  errors,
  onChange,
  columns = 2,
}: {
  fields: FormField[];
  values: FormValues;
  errors: Record<string, string>;
  onChange: (name: string, value: string) => void;
  columns?: 1 | 2;
}) {
  return (
    <div className={cn("grid gap-3.5", columns === 2 ? "sm:grid-cols-2" : "grid-cols-1")}>
      {fields.map((field) => {
        const value = values[field.name] ?? "";
        const type = field.type ?? "text";
        return (
          <div
            key={field.name}
            className={cn(field.span === 2 && columns === 2 && "sm:col-span-2")}
          >
            <Field
              label={field.required ? `${field.label} *` : field.label}
              hint={field.hint}
              error={errors[field.name]}
            >
              {type === "select" ? (
                <SelectInput
                  value={value}
                  disabled={field.disabled}
                  onChange={(event) => onChange(field.name, event.target.value)}
                >
                  {!field.required ? <option value="">None</option> : null}
                  {(field.options ?? []).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectInput>
              ) : type === "textarea" ? (
                <TextArea
                  value={value}
                  disabled={field.disabled}
                  placeholder={field.placeholder}
                  onChange={(event) => onChange(field.name, event.target.value)}
                />
              ) : type === "password" ? (
                <PasswordInput
                  value={value}
                  onChange={(next) => onChange(field.name, next)}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  ariaLabel={field.label}
                />
              ) : (
                <TextInput
                  type={type === "number" ? "number" : type === "date" ? "date" : type}
                  value={value}
                  disabled={field.disabled}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  inputMode={type === "number" ? "decimal" : undefined}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  onChange={(event) => onChange(field.name, event.target.value)}
                />
              )}
            </Field>
          </div>
        );
      })}
    </div>
  );
}
