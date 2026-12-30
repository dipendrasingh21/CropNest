"use client";

import { useState, type FormEvent } from "react";
import { Field, SelectInput, TextArea, TextInput } from "@/components/kit/form";
import { Modal } from "@/components/kit/overlays";
import { Button } from "@/components/ui/button";

export type FormField = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "number" | "select" | "textarea";
  options?: string[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
  defaultValue?: string;
  span?: 1 | 2;
  validate?: (value: string, values: Record<string, string>) => string | undefined;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function defaultsFor(fields: FormField[], initialValues?: Record<string, string>) {
  const out: Record<string, string> = {};
  for (const field of fields) {
    out[field.name] =
      initialValues?.[field.name] ??
      field.defaultValue ??
      (field.type === "select" ? (field.options?.[0] ?? "") : "");
  }
  return out;
}

export function validateField(field: FormField, value: string, values: Record<string, string>) {
  const trimmed = value.trim();
  if (field.required && !trimmed) return `${field.label} is required.`;
  if (trimmed && field.type === "email" && !EMAIL_RE.test(trimmed))
    return "Enter a valid email address.";
  if (trimmed && field.type === "tel") {
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length < 10) return "Enter a 10-digit mobile number.";
  }
  if (trimmed && field.type === "number" && Number.isNaN(Number(trimmed)))
    return "Enter a valid number.";
  if (field.validate) return field.validate(trimmed, values);
  return undefined;
}

export function RecordFormModal({
  open,
  onClose,
  title,
  description,
  eyebrow,
  fields,
  initialValues,
  submitLabel = "Save changes",
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  eyebrow?: string;
  fields: FormField[];
  initialValues?: Record<string, string>;
  submitLabel?: string;
  onSubmit: (values: Record<string, string>) => string | undefined;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    defaultsFor(fields, initialValues),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [lastOpen, setLastOpen] = useState(open);

  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) {
      setValues(defaultsFor(fields, initialValues));
      setErrors({});
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    for (const field of fields) {
      const error = validateField(field, values[field.name] ?? "", values);
      if (error) nextErrors[field.name] = error;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    const failure = onSubmit(values);
    if (failure) {
      setErrors({ _form: failure });
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      eyebrow={eyebrow}
      size="lg"
      footer={
        <>
          <Button variant="outline" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="record-form" size="lg">
            {submitLabel}
          </Button>
        </>
      }
    >
      <form
        id="record-form"
        noValidate
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {fields.map((field) => {
          const id = `field-${field.name}`;
          const value = values[field.name] ?? "";
          const setValue = (next: string) => {
            setValues((prev) => ({ ...prev, [field.name]: next }));
            if (errors[field.name]) setErrors((prev) => ({ ...prev, [field.name]: "" }));
          };
          return (
            <Field
              key={field.name}
              label={field.label}
              htmlFor={id}
              required={field.required}
              error={errors[field.name] || undefined}
              hint={field.hint}
              className={field.span === 2 ? "sm:col-span-2" : undefined}
            >
              {field.type === "select" ? (
                <SelectInput
                  id={id}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  aria-invalid={Boolean(errors[field.name])}
                >
                  {field.options?.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </SelectInput>
              ) : field.type === "textarea" ? (
                <TextArea
                  id={id}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={field.placeholder}
                  aria-invalid={Boolean(errors[field.name])}
                  rows={3}
                />
              ) : (
                <TextInput
                  id={id}
                  type={field.type ?? "text"}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={field.placeholder}
                  aria-invalid={Boolean(errors[field.name])}
                  inputMode={
                    field.type === "number" ? "decimal" : field.type === "tel" ? "tel" : undefined
                  }
                />
              )}
            </Field>
          );
        })}
        {errors._form ? (
          <p className="text-sm font-medium text-danger-ink sm:col-span-2" role="alert">
            {errors._form}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
