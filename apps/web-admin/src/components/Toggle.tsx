import React from "react";

export interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export const Toggle: React.FC<ToggleProps> = ({
  checked,
  onChange,
  label,
  disabled = false,
  className = "",
  id,
}) => {
  const inputId = id || React.useId();

  return (
    <label className={`toggle-switch ${className}`.trim()} style={{ opacity: disabled ? 0.6 : 1 }}>
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="toggle-slider" aria-hidden="true" />
      {label && <span>{label}</span>}
    </label>
  );
};

export default Toggle;
