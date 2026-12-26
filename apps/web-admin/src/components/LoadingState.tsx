interface LoadingStateProps {
  title?: string;
  message?: string;
}

export function LoadingState({
  title = "Loading",
  message = "Loading dashboard data…",
}: LoadingStateProps) {
  return (
    <div className="loading-state" aria-live="polite">
      <div>
        <h3>{title}</h3>
        <p>{message}</p>
      </div>
    </div>
  );
}
