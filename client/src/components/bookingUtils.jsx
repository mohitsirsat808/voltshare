
export function statusBadge(status) {
  return <span className={`status-badge status-${status}`}>{status}</span>;
}


export function friendlyDate(dateStr) {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  if (dateStr === today) return 'Today';
  if (dateStr === tomorrow) return 'Tomorrow';
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatINR(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}
