import { Link } from 'react-router-dom';
import { StarRating } from './ui';

/** Card summarising one charger for search results / lists. */
export default function ChargerCard({ charger, onBook, selected = false }) {
  const c = charger;
  const distance = c.distanceKm;

  return (
    <article className={`charger-card ${selected ? 'is-selected' : ''}`}>
      <div className="charger-card-head">
        <Link to={`/chargers/${c._id}`} className="charger-title">
          {c.title}
        </Link>
        <div className="charger-price">
          <strong>₹{c.pricePerKwh}</strong>
          <span>/kWh</span>
        </div>
      </div>

      <p className="charger-address">
        📍 {c.address?.line1}, {c.address?.city}
        {distance != null && (
          <span className="distance-chip">
            {distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`}
          </span>
        )}
      </p>

      <div className="charger-meta">
        <span className="chip">🔌 {c.connectorType}</span>
        <span className="chip">⚡ {c.powerKW} kW</span>
        {c.ratingCount > 0 ? (
          <StarRating value={c.ratingAvg} readOnly size="sm" />
        ) : (
          <span className="chip chip-muted">New listing</span>
        )}
      </div>

      {c.amenities?.length > 0 && (
        <div className="charger-amenities">
          {c.amenities.slice(0, 3).map((a) => (
            <span key={a} className="chip chip-soft">{a}</span>
          ))}
        </div>
      )}

      <div className="charger-actions">
        <Link to={`/chargers/${c._id}`} className="btn btn-outline btn-sm">Details</Link>
        {onBook && (
          <button className="btn btn-primary btn-sm" onClick={() => onBook(c)}>
            Book a slot
          </button>
        )}
      </div>
    </article>
  );
}
