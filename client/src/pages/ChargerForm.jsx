import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { apiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { LocationPicker } from '../components/Maps';
import { ErrorBanner, Spinner } from '../components/ui';

const CONNECTORS = ['Type 2', 'Bharat AC-001', 'CCS2', 'CHAdeMO'];
const AMENITIES = [
  'Covered Parking',
  'Restroom',
  'Cafe Nearby',
  'WiFi',
  '24x7 Access',
  'Security Camera',
  'Waiting Lounge',
  'Shopping Nearby',
];

const EMPTY_FORM = {
  title: '',
  description: '',
  connectorType: 'Type 2',
  powerKW: 7.4,
  pricePerKwh: 14,
  amenities: [],
  address: { line1: '', city: 'Bengaluru', state: 'Karnataka', pincode: '' },
  location: null, // { lat, lng } set by clicking the map
};

/** Add / edit a charger listing with a click-to-pin map location. */
export default function ChargerForm() {
  const { id } = useParams(); // present in edit mode
  const toast = useToast();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/chargers/${id}`)
      .then((res) => {
        const c = res.data.data.charger;
        setForm({
          title: c.title,
          description: c.description || '',
          connectorType: c.connectorType,
          powerKW: c.powerKW,
          pricePerKwh: c.pricePerKwh,
          amenities: c.amenities || [],
          address: c.address,
          location: { lat: c.location.coordinates[1], lng: c.location.coordinates[0] },
        });
      })
      .catch((err) => setBanner(apiError(err).message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const setAddr = (field) => (e) =>
    setForm((f) => ({ ...f, address: { ...f.address, [field]: e.target.value } }));

  const toggleAmenity = (a) =>
    setForm((f) => ({
      ...f,
      amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a],
    }));

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setBanner('');
    setBusy(true);
    try {
      if (isEdit) {
        const res = await api.put(`/chargers/${id}`, form);
        toast.success(res.data.message || 'Charger updated');
      } else {
        const res = await api.post('/chargers', form);
        toast.success(res.data.message || 'Charger listed!');
      }
      navigate('/host/chargers');
    } catch (err) {
      const e = apiError(err);
      setBanner(e.message);
      if (e.errors.length > 0) setErrors(Object.fromEntries(e.errors.map((x) => [x.field, x.message])));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Spinner label="Loading charger…" />;

  return (
    <div className="form-page">
      <div className="page-head">
        <h1>{isEdit ? 'Edit charger' : 'List your charger'}</h1>
        <p className="muted">
          {isEdit
            ? 'Update your listing — changes go live immediately.'
            : 'Pin the exact parking spot, set a fair price, and start earning.'}
        </p>
      </div>

      <ErrorBanner message={banner} />

      <form onSubmit={handleSubmit} className="card form-grid charger-form" noValidate>
        <div className="field">
          <label htmlFor="cf-title">Listing title</label>
          <input
            id="cf-title"
            value={form.title}
            onChange={set('title')}
            placeholder="7.4 kW Home Charger – Koramangala 5th Block"
          />
          {errors.title && <span className="field-error">{errors.title}</span>}
        </div>

        <div className="field">
          <label htmlFor="cf-desc">Description (optional)</label>
          <textarea
            id="cf-desc"
            rows="3"
            value={form.description}
            onChange={set('description')}
            placeholder="Entry instructions, best hours to book, anything a driver should know…"
          />
          {errors.description && <span className="field-error">{errors.description}</span>}
        </div>

        <div className="field-row three">
          <div className="field">
            <label htmlFor="cf-conn">Connector type</label>
            <select id="cf-conn" value={form.connectorType} onChange={set('connectorType')}>
              {CONNECTORS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {errors.connectorType && <span className="field-error">{errors.connectorType}</span>}
          </div>
          <div className="field">
            <label htmlFor="cf-kw">Power (kW)</label>
            <input id="cf-kw" type="number" min="1" max="350" step="0.1" value={form.powerKW} onChange={set('powerKW')} />
            {errors.powerKW && <span className="field-error">{errors.powerKW}</span>}
          </div>
          <div className="field">
            <label htmlFor="cf-price">Your price (₹/kWh)</label>
            <input id="cf-price" type="number" min="1" max="100" value={form.pricePerKwh} onChange={set('pricePerKwh')} />
            <span className="field-hint">Home tariffs run ₹8–16/kWh — price competitively</span>
            {errors.pricePerKwh && <span className="field-error">{errors.pricePerKwh}</span>}
          </div>
        </div>

        <div className="field-row three">
          <div className="field">
            <label htmlFor="cf-line1">Address line</label>
            <input id="cf-line1" value={form.address.line1} onChange={setAddr('line1')} placeholder="Street / landmark" />
            {errors['address.line1'] && <span className="field-error">{errors['address.line1']}</span>}
          </div>
          <div className="field">
            <label htmlFor="cf-city">City</label>
            <input id="cf-city" value={form.address.city} onChange={setAddr('city')} />
            {errors['address.city'] && <span className="field-error">{errors['address.city']}</span>}
          </div>
          <div className="field">
            <label htmlFor="cf-state">State</label>
            <input id="cf-state" value={form.address.state} onChange={setAddr('state')} />
            {errors['address.state'] && <span className="field-error">{errors['address.state']}</span>}
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="cf-pin">Pincode</label>
            <input id="cf-pin" value={form.address.pincode} onChange={setAddr('pincode')} placeholder="560095" inputMode="numeric" />
            {errors['address.pincode'] && <span className="field-error">{errors['address.pincode']}</span>}
          </div>
          <div className="field">
            <label>Amenities</label>
            <div className="amenity-picker">
              {AMENITIES.map((a) => (
                <button
                  key={a}
                  type="button"
                  className={`chip chip-toggle ${form.amenities.includes(a) ? 'is-active' : ''}`}
                  onClick={() => toggleAmenity(a)}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="field">
          <label>Location on map</label>
          <LocationPicker value={form.location} onChange={(loc) => setForm((f) => ({ ...f, location: loc }))} />
          {form.location ? (
            <span className="field-hint">
              Pinned at {form.location.lat}, {form.location.lng}
            </span>
          ) : (
            <span className="field-error">Click the map to pin the charger location</span>
          )}
          {errors['location.lat'] && <span className="field-error">{errors['location.lat']}</span>}
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/host/chargers')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Publish listing'}
          </button>
        </div>
      </form>
    </div>
  );
}
