import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import api, { apiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (f) => (e) => setForm((prev) => ({ ...prev, [f]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setBanner('');
    setBusy(true);
    try {
      const res = await api.post('/auth/login', form);
      login(res.data.data.user, res.data.data.token);
      toast.success(`Welcome back, ${res.data.data.user.name.split(' ')[0]}!`);
      const from = location.state?.from || params.get('from');
      navigate(from || (res.data.data.user.role === 'host' ? '/dashboard/host' : '/dashboard/driver'));
    } catch (err) {
      const e = apiError(err);
      setBanner(e.message);
      if (e.errors.length > 0) setErrors(Object.fromEntries(e.errors.map((x) => [x.field, x.message])));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Welcome back ⚡</h1>
        <p className="muted">Log in to find chargers or manage your listings.</p>

        {params.get('expired') && <div className="info-banner">Your session expired — please log in again.</div>}
        <div className="demo-box">
          <strong>Demo accounts</strong>
          <span>🚗 driver@voltshare.in / driver123</span>
          <span>🔌 host@voltshare.in / host1234</span>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="lg-email">Email</label>
            <input id="lg-email" type="email" value={form.email} onChange={set('email')} placeholder="you@example.in" autoComplete="email" />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>
          <div className="field">
            <label htmlFor="lg-pass">Password</label>
            <input id="lg-pass" type="password" value={form.password} onChange={set('password')} placeholder="••••••••" autoComplete="current-password" />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          {banner && <div className="error-banner">⚠️ {banner}</div>}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          New to VoltShare? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
