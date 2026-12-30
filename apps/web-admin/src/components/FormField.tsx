import React from "react";

export interface FormFieldProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  htmlFor?: string;
  children?: React.ReactNode;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  className = "",
}) => {
  return (
    <div className={`form-field-2x ${className}`.trim()}>
      {label && (
        <label className="form-label" htmlFor={htmlFor}>
          {label}
          {required && <span style={{ color: "var(--danger)", marginLeft: 2 }}> *</span>}
        </label>
      )}
      <div>{children}</div>
      {hint && !error && <p className="form-hint">{hint}</p>}
      {error && (
        <p className="form-hint" style={{ color: "var(--danger)", margin: "4px 0 0" }}>
          {error}
        </p>
      )}
    </div>
  );
};

export default FormField;
