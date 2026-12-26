interface PlaceholderPageProps {
  title: string;
  subtitle?: string;
}

export function PlaceholderPage({ title, subtitle }: PlaceholderPageProps) {
  return (
    <div className="page-shell">
      <div className="panel">
        <div className="panel-header">
          <h2 style={{ margin: 0 }}>{title}</h2>
        </div>
        <p className="page-subtitle">
          {subtitle ??
            "This module is planned for a future step and is intentionally left as a placeholder for this phase."}
        </p>
      </div>
    </div>
  );
}
