import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { apiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorBanner, Spinner, StarRating } from '../components/ui';

/** Host view of their own listings with pause/edit/delete actions. */
export default function MyChargers() {
  const toast = useToast();
  const [chargers, setChargers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get('/chargers/mine');
      setChargers(res.data.data.chargers);
      setError('');
    } catch (err) {
      setError(apiError(err).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleAvailability(charger) {
    try {
      const res = await api.patch(`/chargers/${charger._id}/availability`, {
        isAvailable: !charger.isAvailable,
      });
      toast.success(res.data.message);
      setChargers((list) =>
        list.map((c) => (c._id === charger._id ? res.data.data.charger : c))
      );
    } catch (err) {
      toast.error(apiError(err).message);
    }
  }

  async function remove(charger) {
    if (!window.confirm(`Delete "${charger.title}"? This cannot be undone.`)) return;
    setDeletingId(charger._id);
    try {
      const res = await api.delete(`/chargers/${charger._id}`);
      toast.success(res.data.message || 'Charger deleted');
      setChargers((list) => list.filter((c) => c._id !== charger._id));
    } catch (err) {
      toast.error(apiError(err).message); // e.g. 409 when bookings still active
    } finally {
      setDeletingId(null);
    }
  }

  if (loading) return <Spinner label="Loading your chargers…" />;

  return (
    <div className="list-page">
      <div className="page-head row-between">
        <div>
          <h1>My chargers</h1>
          <p className="muted">{chargers.length} listing{chargers.length !== 1 ? 's' : ''}</p>
        </div>
        <Link to="/host/chargers/new" className="btn btn-primary">+ Add charger</Link>
      </div>

      <ErrorBanner message={error} />

      {chargers.length === 0 ? (
        <EmptyState
          title="You haven't listed a charger yet"
          hint="Pin it on the map, set your price, and drivers nearby will find it."
          action={<Link to="/host/chargers/new" className="btn btn-primary">List my first charger</Link>}
        />
      ) : (
        <div className="charger-grid">
          {chargers.map((c) => (
            <article key={c._id} className={`charger-card ${!c.isAvailable ? 'is-paused' : ''}`}>
              <div className="charger-card-head">
                <Link to={`/chargers/${c._id}`} className="charger-title">{c.title}</Link>
                <div className="charger-price">
                  <strong>₹{c.pricePerKwh}</strong><span>/kWh</span>
                </div>
              </div>
              <p className="charger-address">📍 {c.address.line1}, {c.address.city} {c.address.pincode}</p>
              <div className="charger-meta">
                <span className="chip">🔌 {c.connectorType}</span>
                <span className="chip">⚡ {c.powerKW} kW</span>
                <span className={`chip ${c.isAvailable ? 'chip-green' : 'chip-red'}`}>
                  {c.isAvailable ? '● Listed' : '● Paused'}
                </span>
                {c.ratingCount > 0 && <StarRating value={c.ratingAvg} readOnly size="sm" />}
              </div>
              <div className="charger-actions">
                <button
                  className={`btn btn-sm ${c.isAvailable ? 'btn-outline' : 'btn-primary'}`}
                  onClick={() => toggleAvailability(c)}
                >
                  {c.isAvailable ? 'Pause listing' : 'Resume listing'}
                </button>
                <Link to={`/host/chargers/${c._id}/edit`} className="btn btn-outline btn-sm">Edit</Link>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => remove(c)}
                  disabled={deletingId === c._id}
                >
                  {deletingId === c._id ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
