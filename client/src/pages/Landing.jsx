import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Landing() {
  const { isAuthenticated, user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get('/stats/platform')
      .then((res) => setStats(res.data.data))
      .catch(() => setStats(null)); // landing still renders without stats
  }, []);

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-text">
          <span className="hero-badge">Made for India's EV revolution 🇮🇳</span>
          <h1>
            Stuck at <span className="accent">4% battery</span>? There's a charger
            <span className="accent"> just around the corner.</span>
          </h1>
          <p>
            India's EVs are growing faster than its charging points. Meanwhile, thousands of home
            chargers sit idle ~22 hours a day. VoltShare connects drivers who need a charge right now
            with hosts who already have the plug — safe bookings, transparent pricing, real ratings.
          </p>
          <div className="hero-cta">
            <Link to="/find" className="btn btn-primary btn-lg">Find a charger near me</Link>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-outline btn-lg">
                Go to my dashboard
              </Link>
            ) : (
              <Link to="/register?role=host" className="btn btn-outline btn-lg">
                Earn from your charger
              </Link>
            )}
          </div>
          {stats && (
            <div className="hero-stats">
              <div><strong>{stats.activeChargers}</strong><span>active chargers</span></div>
              <div><strong>{stats.cities}</strong><span>cities covered</span></div>
              <div><strong>{stats.sessionsCompleted}</strong><span>sessions completed</span></div>
              <div><strong>{stats.energySharedKwh} kWh</strong><span>energy shared</span></div>
            </div>
          )}
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-card hc-1">🔋 <span>Battery at 4%</span><em>12 km to the next public station</em></div>
          <div className="hero-card hc-2">🏠 <span>Host charger 300 m away</span><em>7.4 kW · ₹14/kWh · free till 10 PM</em></div>
          <div className="hero-card hc-3">✅ <span>Booking confirmed</span><em>reach 78% in 2 hours · pay via UPI</em></div>
        </div>
      </section>

      <section className="how">
        <h2>How VoltShare works</h2>
        <div className="how-grid">
          <div className="how-card">
            <h3>🚗 For drivers</h3>
            <ol>
              <li>Search chargers near you on the live map — filter by connector, price and power.</li>
              <li>Request a time slot; the host confirms and you charge, paying the host directly.</li>
              <li>Rate the charger so the next driver knows exactly what to expect.</li>
            </ol>
            <Link to={isAuthenticated ? '/find' : '/register?role=driver'} className="btn btn-outline btn-sm">
              Start driving
            </Link>
          </div>
          <div className="how-card">
            <h3>🔌 For hosts</h3>
            <ol>
              <li>Pin your charger on the map, set your price and connector type.</li>
              <li>Approve booking requests when your charger is actually free.</li>
              <li>Track earnings month by month on your dashboard.</li>
            </ol>
            <Link to={isAuthenticated && user?.role === 'host' ? '/host/chargers/new' : '/register?role=host'} className="btn btn-outline btn-sm">
              List my charger
            </Link>
          </div>
        </div>
      </section>

      <section className="why">
        <h2>Why it matters</h2>
        <div className="why-grid">
          <div className="why-card"><strong>Range anxiety is real.</strong> Public charging points are sparse, often occupied or broken. A neighbour's plug 500 m away is a better emergency plan than a 12 km detour.</div>
          <div className="why-card"><strong>Home chargers mostly sit idle.</strong> They charge one car, once a day, and are unused the rest of the time — earning nothing on a ₹40,000+ installation.</div>
          <div className="why-card"><strong>Trust by design.</strong> Hosts approve every booking, payments go directly to them (UPI/cash), and driver ratings keep quality visible on both sides.</div>
        </div>
      </section>
    </div>
  );
}
