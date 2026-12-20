import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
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
import { ErrorBanner, Spinner, STATUS_COLORS } from '../components/ui';
import { formatINR } from '../components/bookingUtils';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const labelMonth = (m) => MONTH_NAMES[Number(m.split('-')[1]) - 1];

/** Host analytics: earnings trend, request mix, best-performing chargers. */
export default function HostDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/stats/host')
      .then((res) => setStats(res.data.data))
      .catch((err) => setError(apiError(err).message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Crunching your numbers…" />;
  if (error) return <ErrorBanner message={error} />;
  if (!stats) return null;

  const earnings = stats.monthlyEarnings.map((m) => ({ ...m, label: labelMonth(m.month) }));
  const pieData = stats.statusBreakdown.filter((s) => s.count > 0);
  const { totals } = stats;

  return (
    <div className="dashboard">
      <div className="page-head row-between">
        <div>
          <h1>Host dashboard</h1>
          <p className="muted">Your charger network at a glance.</p>
        </div>
        <div className="dash-cta">
          {totals.pendingRequests > 0 && (
            <Link to="/host/bookings" className="btn btn-warning">
              🔔 {totals.pendingRequests} pending request{totals.pendingRequests > 1 ? 's' : ''}
            </Link>
          )}
          <Link to="/host/chargers" className="btn btn-outline">Manage chargers</Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Lifetime earnings</span>
          <strong className="stat-value">{formatINR(totals.lifetimeEarnings)}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Sessions completed</span>
          <strong className="stat-value">{pieData.find((s) => s.status === 'completed')?.count || 0}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total bookings</span>
          <strong className="stat-value">{totals.totalBookings}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Awaiting action</span>
          <strong className="stat-value warn">{totals.pendingRequests}</strong>
        </div>
      </div>

      <div className="dash-grid">
        <section className="card chart-card">
          <h2>Monthly earnings</h2>
          {earnings.length === 0 ? (
            <p className="muted">No completed sessions yet — earnings appear here after your first booking.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={earnings} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => formatINR(v)} labelFormatter={(l) => `${l}`} />
                <Area type="monotone" dataKey="earnings" stroke="#059669" strokeWidth={2} fill="url(#earnGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </section>

        <section className="card chart-card">
          <h2>Requests by status</h2>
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
        <h2>Top earning chargers</h2>
        {stats.topChargers.length === 0 ? (
          <p className="muted">Complete your first session to see which charger earns the most.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Charger</th>
                <th>City</th>
                <th>Sessions</th>
                <th>Energy (kWh)</th>
                <th>Earnings</th>
              </tr>
            </thead>
            <tbody>
              {stats.topChargers.map((c) => (
                <tr key={c.chargerId}>
                  <td>{c.title}</td>
                  <td>{c.city}</td>
                  <td>{c.sessions}</td>
                  <td>{c.energy}</td>
                  <td><strong>{formatINR(c.earnings)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
