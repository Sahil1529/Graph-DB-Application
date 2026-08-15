export function Loading({ label = 'Loading…' }) {
  return (
    <div className="state">
      <div className="spinner" />
      <h3>{label}</h3>
    </div>
  );
}

export function EmptyState({ icon = '🗂️', title, message }) {
  return (
    <div className="state">
      <div className="state-icon">{icon}</div>
      <h3>{title}</h3>
      {message && <p>{message}</p>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state">
      <div className="state-icon">⚠️</div>
      <h3>Something went wrong</h3>
      <p>{message}</p>
      {onRetry && (
        <button className="btn mt" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}