import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import FindChargers from './pages/FindChargers';
import ChargerDetail from './pages/ChargerDetail';
import HostDashboard from './pages/HostDashboard';
import DriverDashboard from './pages/DriverDashboard';
import MyChargers from './pages/MyChargers';
import ChargerForm from './pages/ChargerForm';
import HostBookings from './pages/HostBookings';
import DriverBookings from './pages/DriverBookings';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

/** Role-restricted wrapper around ProtectedRoute. */
function RoleRoute({ role, children }) {
  const { user } = useAuth();
  const location = useLocation();
  return (
    <ProtectedRoute>
      {user?.role === role ? children : <Navigate to="/dashboard" replace state={{ from: location }} />}
    </ProtectedRoute>
  );
}

/** Sends the user to the dashboard matching their role. */
function DashboardRedirect() {
  const { user } = useAuth();
  return <Navigate to={user?.role === 'host' ? '/dashboard/host' : '/dashboard/driver'} replace />;
}

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/find" element={<FindChargers />} />
          <Route path="/chargers/:id" element={<ChargerDetail />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardRedirect />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/host"
            element={
              <RoleRoute role="host">
                <HostDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/dashboard/driver"
            element={
              <RoleRoute role="driver">
                <DriverDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/host/chargers"
            element={
              <RoleRoute role="host">
                <MyChargers />
              </RoleRoute>
            }
          />
          <Route
            path="/host/chargers/new"
            element={
              <RoleRoute role="host">
                <ChargerForm />
              </RoleRoute>
            }
          />
          <Route
            path="/host/chargers/:id/edit"
            element={
              <RoleRoute role="host">
                <ChargerForm />
              </RoleRoute>
            }
          />
          <Route
            path="/host/bookings"
            element={
              <RoleRoute role="host">
                <HostBookings />
              </RoleRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute>
                <DriverBookings />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="app-footer">
        <span>⚡ VoltShare — peer-to-peer EV charging for India</span>
        <span className="muted">Built with the MERN stack · Demo project</span>
      </footer>
    </div>
  );
}
