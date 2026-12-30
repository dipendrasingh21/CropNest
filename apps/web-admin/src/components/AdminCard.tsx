import React from "react";

export interface AdminCardProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const AdminCard: React.FC<AdminCardProps> = ({
  title,
  subtitle,
  actions,
  children,
  className = "",
  style,
}) => {
  const hasHeader = title || subtitle || actions;

  return (
    <div className={`admin-card ${className}`.trim()} style={style}>
      {hasHeader && (
        <div className="admin-card-header">
          <div>
            {title && <h3 className="admin-card-title">{title}</h3>}
            {subtitle && (
              <div style={{ color: "var(--muted)", marginTop: 4, fontSize: "0.9rem" }}>
                {subtitle}
              </div>
            )}
          </div>
          {actions && <div>{actions}</div>}
        </div>
      )}
      <div>{children}</div>
    </div>
  );
};

export default AdminCard;
