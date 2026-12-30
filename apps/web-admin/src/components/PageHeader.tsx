import React from "react";

export interface PageHeaderBreadcrumb {
  label: React.ReactNode;
  to?: string;
  onClick?: () => void;
}

export interface PageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  breadcrumbs?: PageHeaderBreadcrumb[];
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  icon,
  actions,
  breadcrumbs,
  className = "",
}) => {
  return (
    <div className={`page-header ${className}`.trim()}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav className="page-header-breadcrumbs" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, i) => {
            const isLast = i === breadcrumbs.length - 1;
            return (
              <React.Fragment key={i}>
                {i > 0 && <span aria-hidden="true">/</span>}
                {crumb.to ? (
                  <a
                    href={crumb.to}
                    onClick={crumb.onClick}
                    style={{
                      color: isLast ? "var(--accent)" : undefined,
                      fontWeight: isLast ? 600 : undefined,
                    }}
                  >
                    {crumb.label}
                  </a>
                ) : crumb.onClick ? (
                  <button
                    type="button"
                    onClick={crumb.onClick}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      cursor: "pointer",
                      color: isLast ? "var(--accent)" : "inherit",
                      fontWeight: isLast ? 600 : undefined,
                      font: "inherit",
                    }}
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span
                    style={{
                      color: isLast ? "var(--accent)" : undefined,
                      fontWeight: isLast ? 600 : undefined,
                    }}
                  >
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      )}
      <div className="page-header-row">
        <div className="page-header-left">
          {icon && <div className="page-header-icon">{icon}</div>}
          <div style={{ minWidth: 0 }}>
            <h1 className="page-header-title">{title}</h1>
            {subtitle && <p className="page-header-subtitle">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="page-header-actions">{actions}</div>}
      </div>
    </div>
  );
};

export default PageHeader;
