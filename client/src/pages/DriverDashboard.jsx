import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { apiError } from '../api/client';
import { EmptyState, ErrorBanner, Spinner, STATUS_COLORS } from '../components/ui';
import { formatINR } from '../components/bookingUtils';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const labelMonth = (m) => MONTH_NAMES[Number(m.split('-')[1]) - 1];

/** Driver analytics: spending trend, request mix, favourite chargers. */
export default function DriverDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/stats/driver')
      .then((res) => setStats(res.data.data))
      .catch((err) => setError(apiError(err).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading your stats…" />;
  if (error) return <ErrorBanner message={error} />;
  if (!stats) return null;

  const spend = stats.monthlySpend.map((m) => ({ ...m, label: labelMonth(m.month) }));
  const pieData = stats.statusBreakdown.filter((s) => s.count > 0);
  const { totals } = stats;

  return (
    <div className="dashboard">
      <div className="page-head row-between">
        <div>
          <h1>Driver dashboard</h1>
          <p className="muted">Your charging activity and spend, month by month.</p>
        </div>
        <Link to="/find" className="btn btn-primary">Find a charger now</Link>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Lifetime spend</span>
          <strong className="stat-value">{formatINR(totals.lifetimeSpend)}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Energy charged</span>
          <strong className="stat-value">{totals.energyCharged} kWh</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Completed sessions</span>
          <strong className="stat-value">{pieData.find((s) => s.status === 'completed')?.count || 0}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Upcoming bookings</span>
          <strong className="stat-value warn">{pieData.find((s) => s.status === 'confirmed')?.count || 0}</strong>
        </div>
      </div>

      <div className="dash-grid">
        <section className="card chart-card">
          <h2>Monthly spend</h2>
          {spend.length === 0 ? (
            <p className="muted">No completed sessions yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={spend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="spend" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="card chart-card">
          <h2>Bookings by status</h2>
          {pieData.length === 0 ? (
            <p className="muted">No bookings yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={pieData} dataKey="count" nameKey="status" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {pieData.map((s) => (
                    <Cell key={s.status} fill={STATUS_COLORS[s.status] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
          <div className="legend-row">
            {pieData.map((s) => (
              <span key={s.status} className="legend-item">
                <i style={{ background: STATUS_COLORS[s.status] }} /> {s.status} ({s.count})
              </span>
            ))}
          </div>
        </section>
      </div>

      <section className="card table-card">
        <h2>Chargers you rely on</h2>
        {stats.favouriteChargers.length === 0 ? (
          <EmptyState
            title="No completed sessions yet"
            hint="Once you charge somewhere, it shows up here."
            action={<Link to="/find" className="btn btn-primary">Browse chargers</Link>}
          />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Charger</th>
                <th>City</th>
                <th>Sessions</th>
                <th>Total spent</th>
              </tr>
            </thead>
            <tbody>
              {stats.favouriteChargers.map((c, i) => (
                <tr key={i}>
                  <td>{c.title}</td>
                  <td>{c.city}</td>
                  <td>{c.sessions}</td>
                  <td><strong>{formatINR(c.spend)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
