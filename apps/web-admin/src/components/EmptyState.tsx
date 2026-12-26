interface EmptyStateProps {
  title?: string;
  message: string;
}

export function EmptyState({ title = "No data available", message }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div>
        <h3>{title}</h3>
        <p>{message}</p>
      </div>
    </div>
  );
}
