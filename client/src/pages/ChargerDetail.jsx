import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { apiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookingModal from '../components/BookingModal';
import { ChargerMap } from '../components/Maps';
import { EmptyState, ErrorBanner, Spinner, StarRating } from '../components/ui';

export default function ChargerDetail() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [charger, setCharger] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showBooking, setShowBooking] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/chargers/${id}`)
      .then((res) => {
        setCharger(res.data.data.charger);
        setReviews(res.data.data.reviews);
        setError('');
      })
      .catch((err) => setError(apiError(err).message))
      .finally(() => setLoading(false));
  }, [id]);

  function handleBookClick() {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/chargers/${id}` } });
      return;
    }
    if (user?.role === 'host' && String(user.id) === String(charger.host?._id || charger.host)) {
      return; // booking own charger is blocked server-side; hide the action
    }
    setShowBooking(true);
  }

  if (loading) return <Spinner label="Loading charger…" />;
  if (error) return <ErrorBanner message={error} />;
  if (!charger) return <EmptyState title="Charger not found" />;

  const c = charger;
  const isOwnCharger = isAuthenticated && user?.role === 'host' && String(user.id) === String(c.host?._id || c.host);

  return (
    <div className="detail-page">
      <div className="detail-head card">
        <div className="detail-title">
          <div>
            <h1>{c.title}</h1>
            <p className="muted">
              📍 {c.address.line1}, {c.address.city}, {c.address.state} — {c.address.pincode}
            </p>
          </div>
          <div className="detail-price">
            <strong>₹{c.pricePerKwh}</strong><span>/kWh</span>
          </div>
        </div>

        <div className="charger-meta">
          <span className="chip">🔌 {c.connectorType}</span>
          <span className="chip">⚡ {c.powerKW} kW</span>
          <span className={`chip ${c.isAvailable ? 'chip-green' : 'chip-red'}`}>
            {c.isAvailable ? '● Available' : '● Paused by host'}
          </span>
          {c.ratingCount > 0 && <StarRating value={c.ratingAvg} readOnly size="sm" />}
        </div>

        {c.description && <p className="detail-desc">{c.description}</p>}

        {c.amenities?.length > 0 && (
          <div className="charger-amenities">
            {c.amenities.map((a) => (
              <span key={a} className="chip chip-soft">{a}</span>
            ))}
          </div>
        )}

        <div className="detail-host card-sub">
          <strong>Host:</strong> {c.host?.name}
          {c.host?.phone && <span className="muted"> · contact shared after booking is confirmed</span>}
        </div>

        <div className="detail-actions">
          {isOwnCharger ? (
            <Link to={`/host/chargers/${c._id}/edit`} className="btn btn-outline">Edit this listing</Link>
          ) : (
            <button className="btn btn-primary btn-lg" onClick={handleBookClick} disabled={!c.isAvailable}>
              {c.isAvailable ? 'Book a slot' : 'Currently paused'}
            </button>
          )}
          <button className="btn btn-ghost" onClick={() => navigate(-1)}>← Back</button>
        </div>
      </div>

      <div className="detail-body">
        <div className="detail-map">
          <ChargerMap
            markers={[{ id: c._id, position: [c.location.coordinates[1], c.location.coordinates[0]], title: c.title, selected: true }]}
            center={[c.location.coordinates[1], c.location.coordinates[0]]}
            zoom={15}
          />
        </div>

        <div className="detail-reviews card">
          <h2>Reviews {c.ratingCount > 0 && <span className="muted">({c.ratingCount})</span>}</h2>
          {reviews.length === 0 ? (
            <p className="muted">No reviews yet — be the first to charge and rate this host.</p>
          ) : (
            <ul className="review-list">
              {reviews.map((r) => (
                <li key={r._id}>
                  <div className="review-head">
                    <StarRating value={r.rating} readOnly size="sm" />
                    <span className="muted">{r.driver?.name || 'Driver'} · {new Date(r.createdAt).toLocaleDateString('en-IN')}</span>
                  </div>
                  {r.review && <p>"{r.review}"</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {showBooking && (
        <BookingModal
          charger={c}
          onClose={() => setShowBooking(false)}
          onBooked={() => navigate('/bookings')}
        />
      )}
    </div>
  );
}
