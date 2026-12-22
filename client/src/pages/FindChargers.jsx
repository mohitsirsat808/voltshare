import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { apiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ChargerCard from '../components/ChargerCard';
import BookingModal from '../components/BookingModal';
import { ChargerMap } from '../components/Maps';
import { EmptyState, ErrorBanner, Spinner } from '../components/ui';

// Quick city presets so demo users can search without sharing location
const CITIES = [
  { name: 'Bengaluru', lat: 12.9352, lng: 77.6245 },
  { name: 'Mumbai', lat: 19.076, lng: 72.8777 },
  { name: 'Delhi', lat: 28.6139, lng: 77.209 },
  { name: 'Hyderabad', lat: 17.385, lng: 78.4867 },
  { name: 'Pune', lat: 18.5204, lng: 73.8567 },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
];

const CONNECTORS = ['Type 2', 'Bharat AC-001', 'CCS2', 'CHAdeMO'];

export default function FindChargers() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [filters, setFilters] = useState({
    city: 'Bengaluru',
    lat: CITIES[0].lat,
    lng: CITIES[0].lng,
    radiusKm: 15,
    q: '',
    connectorType: '',
    maxPrice: '',
    minPower: '',
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [bookingCharger, setBookingCharger] = useState(null);
  const [locating, setLocating] = useState(false);

  const set = (field) => (e) => {
    setFilters((f) => ({ ...f, [field]: e.target.value }));
    setPage(1);
  };

  const search = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.lat) {
        params.set('lat', filters.lat);
        params.set('lng', filters.lng);
        params.set('radiusKm', filters.radiusKm);
      }
      if (filters.q) params.set('q', filters.q);
      if (filters.connectorType) params.set('connectorType', filters.connectorType);
      if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
      if (filters.minPower) params.set('minPower', filters.minPower);
      params.set('page', page);

      const res = await api.get(`/chargers?${params.toString()}`);
      setData(res.data.data);
    } catch (err) {
      setError(apiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    search();
  }, [search]);

  function pickCity(e) {
    const city = CITIES.find((c) => c.name === e.target.value);
    setFilters((f) => ({ ...f, city: city.name, lat: city.lat, lng: city.lng }));
    setPage(1);
  }

  /** Geolocation: recenters the search around the actual user position. */
  function useMyLocation() {
    if (!navigator.geolocation) return setError('Geolocation is not supported by this browser.');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFilters((f) => ({ ...f, lat: pos.coords.latitude, lng: pos.coords.longitude, city: 'My location' }));
        setLocating(false);
      },
      () => {
        setLocating(false);
        setError('Could not get your location — allow location access or pick a city instead.');
      },
      { timeout: 8000 }
    );
  }

  function handleBook(charger) {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/find' } });
      return;
    }
    setBookingCharger(charger);
  }

  const markers = useMemo(
    () =>
      (data?.chargers || []).map((c) => ({
        id: c._id,
        position: [c.location.coordinates[1], c.location.coordinates[0]],
        title: c.title,
        distanceKm: c.distanceKm,
        selected: c._id === selectedId,
      })),
    [data, selectedId]
  );

  const pagination = data?.pagination;

  return (
    <div className="find-page">
      <div className="page-head">
        <h1>Find a charger</h1>
        <p className="muted">Live search around your position — sorted by real distance.</p>
      </div>

      <div className="find-layout">
        <aside className="filters card">
          <div className="field">
            <label htmlFor="f-city">Search around</label>
            <select id="f-city" value={CITIES.some((c) => c.name === filters.city) ? filters.city : ''} onChange={pickCity}>
              {CITIES.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
              {!CITIES.some((c) => c.name === filters.city) && (
                <option value="">{filters.city}</option>
              )}
            </select>
            <button className="btn btn-outline btn-sm btn-block" onClick={useMyLocation} disabled={locating}>
              {locating ? 'Locating…' : '📍 Use my current location'}
            </button>
          </div>

          <div className="field">
            <label htmlFor="f-radius">Radius: {filters.radiusKm} km</label>
            <input id="f-radius" type="range" min="1" max="50" value={filters.radiusKm} onChange={set('radiusKm')} />
          </div>

          <div className="field">
            <label htmlFor="f-q">Search text</label>
            <input id="f-q" placeholder="Area, pincode, title…" value={filters.q} onChange={set('q')} />
          </div>

          <div className="field">
            <label htmlFor="f-conn">Connector</label>
            <select id="f-conn" value={filters.connectorType} onChange={set('connectorType')}>
              <option value="">Any connector</option>
              {CONNECTORS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="f-price">Max ₹/kWh</label>
              <input id="f-price" type="number" min="1" placeholder="Any" value={filters.maxPrice} onChange={set('maxPrice')} />
            </div>
            <div className="field">
              <label htmlFor="f-power">Min kW</label>
              <input id="f-power" type="number" min="1" placeholder="Any" value={filters.minPower} onChange={set('minPower')} />
            </div>
          </div>

          <button className="btn btn-primary btn-block" onClick={() => search()} disabled={loading}>
            {loading ? 'Searching…' : 'Apply filters'}
          </button>
        </aside>

        <section className="find-results">
          <ChargerMap
            markers={markers}
            center={filters.lat ? [Number(filters.lat), Number(filters.lng)] : undefined}
            zoom={filters.radiusKm > 25 ? 10 : 12}
            onMarkerClick={(id) => setSelectedId(id === selectedId ? null : id)}
            className="find-map"
          />

          <ErrorBanner message={error} onRetry={search} />

          {loading ? (
            <Spinner label="Searching chargers…" />
          ) : data?.chargers?.length === 0 ? (
            <EmptyState
              title="No chargers found in this area"
              hint="Try a bigger radius, clear the filters, or search another city."
            />
          ) : (
            <>
              <p className="muted results-count">
                {pagination.total} charger{pagination.total !== 1 ? 's' : ''} found
                {filters.lat && ` within ${filters.radiusKm} km`} · page {pagination.page} of {pagination.pages}
              </p>
              <div className="charger-grid">
                {data?.chargers?.map((c) => (
                  <ChargerCard
                    key={c._id}
                    charger={c}
                    selected={c._id === selectedId}
                    onBook={handleBook}
                  />
                ))}
              </div>
              {pagination.pages > 1 && (
                <div className="pagination">
                  <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    ← Previous
                  </button>
                  <span>Page {pagination.page} / {pagination.pages}</span>
                  <button className="btn btn-outline btn-sm" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {bookingCharger && (
        <BookingModal charger={bookingCharger} onClose={() => setBookingCharger(null)} />
      )}
    </div>
  );
}
