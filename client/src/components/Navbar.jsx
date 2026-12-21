import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    toast.info('Logged out. See you soon!');
    navigate('/');
  };

  const close = () => setOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-bolt">⚡</span> Volt<span className="brand-accent">Share</span>
        </Link>

        <button
          className={`nav-burger ${open ? 'is-open' : ''}`}
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle navigation"
          aria-expanded={open}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={`nav-links ${open ? 'is-open' : ''}`}>
          <NavLink to="/find" onClick={close}>Find Chargers</NavLink>
          {isAuthenticated && (
            <NavLink to="/bookings" onClick={close}>My Bookings</NavLink>
          )}
          {user?.role === 'host' && (
            <>
              <NavLink to="/host/chargers" onClick={close}>My Chargers</NavLink>
              <NavLink to="/host/bookings" onClick={close}>Requests</NavLink>
            </>
          )}
          {isAuthenticated && (
            <NavLink to="/dashboard" onClick={close}>Dashboard</NavLink>
          )}

          <div className="nav-auth">
            {isAuthenticated ? (
              <>
                <span className={`role-pill role-${user.role}`} title={`Signed in as ${user.email}`}>
                  {user.role === 'host' ? '🔌 Host' : '🚗 Driver'} · {user.name.split(' ')[0]}
                </span>
                <button className="btn btn-ghost" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost" onClick={close}>Login</Link>
                <Link to="/register" className="btn btn-primary" onClick={close}>Get Started</Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
