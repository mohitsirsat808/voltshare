export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="spinner-wrap">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ icon = '🔌', title, hint, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
      {action}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="error-banner" role="alert">
      <span>⚠️ {message}</span>
      {onRetry && (
        <button className="btn btn-sm btn-ghost" onClick={onRetry}>Retry</button>
      )}
    </div>
  );
}

/** Interactive 1–5 star input; readOnly mode shows average ratings. */
export function StarRating({ value = 0, onChange, readOnly = false, size = 'md' }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <div className={`stars stars-${size}`} aria-label={`Rating: ${value} of 5`}>
      {stars.map((star) => (
        <button
          key={star}
          type="button"
          className={`star ${star <= Math.round(value) ? 'is-filled' : ''}`}
          onClick={() => !readOnly && onChange?.(star)}
          disabled={readOnly}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
        >
          {star <= Math.round(value) ? '★' : '☆'}
        </button>
      ))}
      <span className="stars-value">{value ? value.toFixed(1) : 'New'}</span>
    </div>
  );
}

export const STATUS_COLORS = {
  pending: '#f59e0b',
  confirmed: '#0ea5e9',
  completed: '#10b981',
  cancelled: '#94a3b8',
  rejected: '#ef4444',
};
