import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { apiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorBanner, Spinner, StarRating } from '../components/ui';
import { friendlyDate, formatINR, statusBadge } from '../components/bookingUtils';

/** Driver side: all bookings made by the current user, with cancel + review. */
export default function DriverBookings() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('upcoming');
  const [busyId, setBusyId] = useState(null);
  const [reviewing, setReviewing] = useState(null); // booking being reviewed

  async function load() {
    setLoading(true);
    try {
      const res = await api.get('/bookings/driver');
      setBookings(res.data.data.bookings);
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

  async function act(booking, action) {
    setBusyId(booking.id);
    try {
      const res = await api.patch(`/bookings/${booking.id}/status`, { action });
      toast.success(res.data.message || `Booking ${action}led`);
      setBookings((list) => list.map((b) => (b.id === booking.id ? { ...b, ...res.data.data.booking } : b)));
    } catch (err) {
      toast.error(apiError(err).message);
    } finally {
      setBusyId(null);
    }
  }

  const counts = useMemo(() => {
    const c = { upcoming: 0, completed: 0, history: 0 };
    bookings.forEach((b) => {
      if (['pending', 'confirmed'].includes(b.status)) c.upcoming += 1;
      else if (b.status === 'completed') c.completed += 1;
      else c.history += 1;
    });
    return c;
  }, [bookings]);

  const visible = bookings.filter((b) =>
    tab === 'upcoming'
      ? ['pending', 'confirmed'].includes(b.status)
      : tab === 'completed'
        ? b.status === 'completed'
        : ['rejected', 'cancelled'].includes(b.status)
  );

  if (loading) return <Spinner label="Loading your bookings…" />;

  return (
    <div className="list-page">
      <div className="page-head row-between">
        <div>
          <h1>My bookings</h1>
          <p className="muted">Track requests, cancel when plans change, rate your hosts.</p>
        </div>
        <Link to="/find" className="btn btn-primary">Find a charger</Link>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      <div className="tabs">
        {[
          ['upcoming', `Upcoming (${counts.upcoming})`],
          ['completed', `Completed (${counts.completed})`],
          ['history', 'History'],
        ].map(([key, label]) => (
          <button key={key} className={`tab ${tab === key ? 'is-active' : ''}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={tab === 'upcoming' ? 'No upcoming bookings' : 'Nothing here yet'}
          hint={tab === 'upcoming' ? 'Search the map and request a slot at a nearby charger.' : undefined}
          action={tab === 'upcoming' ? <Link to="/find" className="btn btn-primary">Browse chargers</Link> : null}
        />
      ) : (
        <div className="booking-list">
          {visible.map((b) => (
            <div key={b.id} className="booking-row card">
              <div className="booking-main">
                <div className="booking-what">
                  <strong>{b.charger?.title || 'Charger'}</strong>
                  {statusBadge(b.status)}
                </div>
                <div className="booking-when">
                  🗓 {friendlyDate(b.date)} · {b.startTime}–{b.endTime} ({b.durationHours} h) · 🔌 {b.charger?.connectorType}
                </div>
                <div className="booking-when muted">
                  📍 {b.charger?.address?.line1}, {b.charger?.address?.city}
                </div>
                {b.cancelReason && <div className="booking-notes muted">Cancelled: {b.cancelReason}</div>}
                {b.review && (
                  <div className="booking-notes">
                    <StarRating value={b.rating} readOnly size="sm" /> “{b.review}”
                  </div>
                )}
              </div>

              <div className="booking-side">
                <div className="booking-cost">
                  <span className="muted">Est. cost</span>
                  <strong>{formatINR(b.estimatedCost)}</strong>
                  <span className="muted">{b.energyKwh} kWh · {b.paymentMethod.toUpperCase()}</span>
                </div>
                <div className="booking-actions">
                  {['pending', 'confirmed'].includes(b.status) && (
                    <button className="btn btn-danger btn-sm" disabled={busyId === b.id} onClick={() => act(b, 'cancel')}>
                      Cancel
                    </button>
                  )}
                  {b.status === 'completed' && !b.rating && (
                    <button className="btn btn-primary btn-sm" onClick={() => setReviewing(b)}>
                      ★ Rate charger
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {reviewing && (
        <ReviewModal
          booking={reviewing}
          onClose={() => setReviewing(null)}
          onSaved={(updated) =>
            setBookings((list) => list.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)))
          }
        />
      )}
    </div>
  );
}

/** Small inline modal for submitting rating + text after completion. */
function ReviewModal({ booking, onClose, onSaved }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setBanner('');
    try {
      const res = await api.patch(`/bookings/${booking.id}/review`, { rating, review });
      toast.success(res.data.message || 'Review saved!');
      onSaved(res.data.data.booking);
      onClose();
    } catch (err) {
      const e = apiError(err);
      setBanner(e.message);
      if (e.errors.length > 0) setErrors(Object.fromEntries(e.errors.map((x) => [x.field, x.message])));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <h3>Rate your session</h3>
            <p className="muted">{booking.charger?.title}</p>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        {banner && <div className="error-banner">⚠️ {banner}</div>}

        <form onSubmit={submit} className="form-grid" noValidate>
          <div className="field">
            <label>Rating</label>
            <StarRating value={rating} onChange={setRating} size="lg" />
            {errors.rating && <span className="field-error">{errors.rating}</span>}
          </div>
          <div className="field">
            <label htmlFor="rv-text">Your review (optional)</label>
            <textarea
              id="rv-text"
              rows="3"
              maxLength="500"
              placeholder="Was the charger working? Easy to find? Host friendly?"
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
            {errors.review && <span className="field-error">{errors.review}</span>}
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy || !rating}>
              {busy ? 'Saving…' : 'Submit review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
