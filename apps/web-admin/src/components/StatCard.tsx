import React from "react";

export type StatCardAccent = "blue" | "green" | "amber" | "red";

export interface StatCardTrend {
  value: string;
  positive?: boolean;
  label?: string;
}

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  footnote?: React.ReactNode;
  trend?: StatCardTrend;
  accent?: StatCardAccent;
  icon?: React.ReactNode;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  footnote,
  trend,
  accent = "blue",
  icon,
  className = "",
}) => {
  const accentClass = `stat-card--${accent}`;

  const trendColor = trend?.positive ? "var(--brand-green-700)" : "var(--danger)";
  const trendBg = trend?.positive ? "var(--brand-green-100)" : "var(--danger-soft)";

  return (
    <div className={`stat-card ${accentClass} ${className}`.trim()}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <p className="stat-label">{label}</p>
          <p className="stat-value">{value}</p>
          {trend && (
            <span
              className="stat-trend"
              style={{ color: trendColor, background: trendBg, marginTop: 8 }}
            >
              <span>{trend.positive ? "▲" : "▼"}</span>
              {trend.label ? <span>{trend.label}</span> : null}
              <span>{trend.value}</span>
            </span>
          )}
          {footnote && <div className="stat-footnote">{footnote}</div>}
        </div>
        {icon && (
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "var(--primary-soft)",
              color: "var(--primary)",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
