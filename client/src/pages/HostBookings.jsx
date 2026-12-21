import { useEffect, useMemo, useState } from 'react';
import api, { apiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { EmptyState, ErrorBanner, Spinner } from '../components/ui';
import { friendlyDate, formatINR, statusBadge } from '../components/bookingUtils';

/** Host side: incoming booking requests with confirm/reject/complete actions. */
export default function HostBookings() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('pending');
  const [busyId, setBusyId] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get('/bookings/host');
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

  async function act(booking, action, reason = '') {
    setBusyId(booking.id);
    try {
      const res = await api.patch(`/bookings/${booking.id}/status`, { action, reason });
      toast.success(res.data.message || `Booking ${action}ed`);
      setBookings((list) =>
        list.map((b) => (b.id === booking.id ? { ...b, ...res.data.data.booking } : b))
      );
    } catch (err) {
      toast.error(apiError(err).message);
    } finally {
      setBusyId(null);
    }
  }

  const counts = useMemo(() => {
    const c = { pending: 0, confirmed: 0, completed: 0, other: 0 };
    bookings.forEach((b) => {
      if (c[b.status] !== undefined) c[b.status] += 1;
      else c.other += 1;
    });
    return c;
  }, [bookings]);

  const visible = bookings.filter((b) =>
    tab === 'other' ? ['rejected', 'cancelled'].includes(b.status) : b.status === tab
  );

  if (loading) return <Spinner label="Loading booking requests…" />;

  return (
    <div className="list-page">
      <div className="page-head">
        <h1>Booking requests</h1>
        <p className="muted">Approve requests when your charger is free — drivers see your confirmation instantly.</p>
      </div>

      <ErrorBanner message={error} onRetry={load} />

      <div className="tabs">
        {[
          ['pending', `Pending (${counts.pending})`],
          ['confirmed', `Confirmed (${counts.confirmed})`],
          ['completed', `Completed (${counts.completed})`],
          ['other', 'History'],
        ].map(([key, label]) => (
          <button key={key} className={`tab ${tab === key ? 'is-active' : ''}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={`No ${tab === 'other' ? 'past' : tab} bookings right now`}
          hint="New requests appear here the moment a driver books one of your chargers."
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
                  🗓 {friendlyDate(b.date)} · {b.startTime}–{b.endTime} ({b.durationHours} h)
                </div>
                <div className="booking-driver">
                  🚗 {b.driver?.name || 'Driver'} {b.driver?.phone && <span className="muted">· 📞 {b.driver.phone}</span>}
                </div>
                {b.notes && <div className="booking-notes">“{b.notes}”</div>}
                {b.cancelReason && <div className="booking-notes muted">Cancelled: {b.cancelReason}</div>}
              </div>

              <div className="booking-side">
                <div className="booking-cost">
                  <span className="muted">Est. earnings</span>
                  <strong>{formatINR(b.estimatedCost)}</strong>
                  <span className="muted">{b.energyKwh} kWh · {b.paymentMethod.toUpperCase()}</span>
                </div>
                <div className="booking-actions">
                  {b.status === 'pending' && (
                    <>
                      <button className="btn btn-primary btn-sm" disabled={busyId === b.id} onClick={() => act(b, 'confirm')}>
                        Confirm
                      </button>
                      <button className="btn btn-danger btn-sm" disabled={busyId === b.id} onClick={() => act(b, 'reject')}>
                        Reject
                      </button>
                    </>
                  )}
                  {b.status === 'confirmed' && (
                    <button className="btn btn-primary btn-sm" disabled={busyId === b.id} onClick={() => act(b, 'complete')}>
                      Mark completed
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
