import { useMemo, useState } from 'react';
import api, { apiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { ErrorBanner } from './ui';

const todayStr = () => new Date().toISOString().slice(0, 10);

/**
 * Modal form to request a charging slot on a specific charger.
 * Shows the live cost estimate; the server recomputes and validates
 * everything (including slot conflicts) on submit.
 */
export default function BookingModal({ charger, onClose, onBooked }) {
  const toast = useToast();
  const [form, setForm] = useState({
    date: todayStr(),
    startTime: '18:00',
    endTime: '19:30',
    energyKwh: 15,
    paymentMethod: 'upi',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const estimate = useMemo(() => {
    const cost = Number(form.energyKwh) * charger.pricePerKwh;
    return Number.isFinite(cost) && cost > 0 ? `₹${cost.toFixed(0)}` : '—';
  }, [form.energyKwh, charger.pricePerKwh]);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setBanner('');
    setSubmitting(true);
    try {
      const res = await api.post('/bookings', { chargerId: charger._id, ...form });
      toast.success(res.data.message || 'Booking request sent!');
      onBooked?.(res.data.data.booking);
      onClose();
    } catch (err) {
      const e = apiError(err);
      if (e.errors.length > 0) {
        setErrors(Object.fromEntries(e.errors.map((er) => [er.field, er.message])));
        setBanner(e.message);
      } else {
        setBanner(e.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={`Book ${charger.title}`}>
        <div className="modal-head">
          <div>
            <h3>Book a charging slot</h3>
            <p className="muted">{charger.title} · ₹{charger.pricePerKwh}/kWh</p>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <ErrorBanner message={banner} />

        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          <div className="field">
            <label htmlFor="bk-date">Date</label>
            <input id="bk-date" type="date" min={todayStr()} value={form.date} onChange={set('date')} required />
            {errors.date && <span className="field-error">{errors.date}</span>}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="bk-start">From</label>
              <input id="bk-start" type="time" value={form.startTime} onChange={set('startTime')} required />
              {errors.startTime && <span className="field-error">{errors.startTime}</span>}
            </div>
            <div className="field">
              <label htmlFor="bk-end">Until</label>
              <input id="bk-end" type="time" value={form.endTime} onChange={set('endTime')} required />
              {errors.endTime && <span className="field-error">{errors.endTime}</span>}
            </div>
          </div>

          <div className="field">
            <label htmlFor="bk-energy">Energy needed (kWh)</label>
            <input
              id="bk-energy"
              type="number"
              min="1"
              max="200"
              step="1"
              value={form.energyKwh}
              onChange={set('energyKwh')}
              required
            />
            <span className="field-hint">Roughly 1.5 kWh per 10 km for most cars</span>
            {errors.energyKwh && <span className="field-error">{errors.energyKwh}</span>}
          </div>

          <div className="field">
            <label htmlFor="bk-pay">Payment to host</label>
            <select id="bk-pay" value={form.paymentMethod} onChange={set('paymentMethod')}>
              <option value="upi">UPI (direct to host)</option>
              <option value="cash">Cash on arrival</option>
            </select>
            {errors.paymentMethod && <span className="field-error">{errors.paymentMethod}</span>}
          </div>

          <div className="field">
            <label htmlFor="bk-notes">Note to host (optional)</label>
            <textarea
              id="bk-notes"
              rows="2"
              maxLength="300"
              placeholder="e.g. Battery at 9%, need ~15 kWh to reach home safely."
              value={form.notes}
              onChange={set('notes')}
            />
            {errors.notes && <span className="field-error">{errors.notes}</span>}
          </div>

          <div className="modal-summary">
            <div>
              <span className="muted">Estimated cost</span>
              <strong className="estimate">{estimate}</strong>
              <span className="muted"> paid directly to the host ({form.paymentMethod.toUpperCase()})</span>
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Sending…' : 'Send booking request'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
