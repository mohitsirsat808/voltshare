import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { apiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Register() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: params.get('role') === 'host' ? 'host' : 'driver',
  });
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
      const res = await api.post('/auth/register', form);
      login(res.data.data.user, res.data.data.token);
      toast.success('Account created — welcome to VoltShare!');
      navigate(res.data.data.user.role === 'host' ? '/host/chargers/new' : '/find');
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
        <h1>Join VoltShare ⚡</h1>
        <p className="muted">One account, two superpowers: charge anywhere, or earn from your plug.</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label>I mainly want to…</label>
            <div className="role-picker">
              <button
                type="button"
                className={`role-option ${form.role === 'driver' ? 'is-active' : ''}`}
                onClick={() => setForm((f) => ({ ...f, role: 'driver' }))}
              >
                🚗 <strong>Find chargers</strong>
                <span>I own an EV and need charging on the go</span>
              </button>
              <button
                type="button"
                className={`role-option ${form.role === 'host' ? 'is-active' : ''}`}
                onClick={() => setForm((f) => ({ ...f, role: 'host' }))}
              >
                🔌 <strong>Share my charger</strong>
                <span>I have a home charger and want to earn</span>
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="rg-name">Full name</label>
            <input id="rg-name" value={form.name} onChange={set('name')} placeholder="Aarav Sharma" autoComplete="name" />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>
          <div className="field">
            <label htmlFor="rg-email">Email</label>
            <input id="rg-email" type="email" value={form.email} onChange={set('email')} placeholder="you@example.in" autoComplete="email" />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>
          <div className="field">
            <label htmlFor="rg-pass">Password</label>
            <input id="rg-pass" type="password" value={form.password} onChange={set('password')} placeholder="Min 8 chars, letters + numbers" autoComplete="new-password" />
            <span className="field-hint">At least 8 characters with a letter and a number</span>
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>
          <div className="field">
            <label htmlFor="rg-phone">Mobile (optional)</label>
            <input id="rg-phone" value={form.phone} onChange={set('phone')} placeholder="98765 43210" autoComplete="tel" />
            {errors.phone && <span className="field-error">{errors.phone}</span>}
          </div>

          {banner && <div className="error-banner">⚠️ {banner}</div>}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
