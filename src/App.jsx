/**
 * App.jsx — top-level layout with role-based routing.
 * Role switcher in header. Manager = desktop dashboard.
 * Crew/Driver = mobile phone frame on wide screens.
 *
 * When Supabase is configured, every app route sits behind <RequireAuth>;
 * /login is always reachable. Without a configured key the app runs in demo
 * mode and never asks for an account.
 */
import { Routes, Route, Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from './state/AppContext.jsx';
import { useAuth } from './state/AuthContext.jsx';
import Toast from './components/Toast.jsx';
import PhoneFrame from './components/PhoneFrame.jsx';
import BottomTabBar from './components/BottomTabBar.jsx';
import Dashboard from './pages/Dashboard.jsx';
import CrewScan from './pages/CrewScan.jsx';
import CameraCheck from './pages/CameraCheck.jsx';
import DriverTask from './pages/DriverTask.jsx';
import Login from './pages/Login.jsx';

/** Full-screen HUD splash while the session is being restored. */
function Splash() {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <p className="font-label-md uppercase tracking-widest text-slate-500">Restoring session…</p>
    </div>
  );
}

/** Gate: demo mode passes straight through, otherwise a session is required. */
function RequireAuth({ children }) {
  const { configured, status } = useAuth();
  const location = useLocation();

  if (!configured) return children;
  if (status === 'idle' || status === 'loading') return <Splash />;
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}

/** The app chrome: header + routed content. */
function AppShell() {
  const { role, setRole, taskBadge } = useApp();
  const { user, configured, signOut } = useAuth();
  const navigate = useNavigate();

  // When role changes, navigate to the right route.
  function handleRoleChange(newRole) {
    setRole(newRole);
    if (newRole === 'manager') navigate('/');
    else if (newRole === 'crew') navigate('/crew');
    else if (newRole === 'driver') navigate('/driver');
  }

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-surface">
      {/* Header — persistent on every screen */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          {/* Logo */}
          <span className="text-lg font-bold font-display text-navy tracking-tight">
            Event<span className="text-teal">Loop</span>
          </span>

          <div className="flex items-center gap-3">
            {/* Signed-in identity (only when Supabase is live) */}
            {configured && user && (
              <div className="hidden sm:flex items-center gap-2 border border-outline-variant px-2 py-1 rounded">
                <span className="w-1.5 h-1.5 bg-safe rounded-full" />
                <span className="font-mono text-xs text-slate-600 truncate max-w-[180px]">
                  {user.email}
                </span>
                <button
                  onClick={handleSignOut}
                  className="font-label-sm uppercase tracking-widest text-teal hover:text-teal-dark"
                >
                  Sign out
                </button>
              </div>
            )}

            {/* Role switcher with driver badge */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              {[
                { id: 'manager', label: 'Manager' },
                { id: 'crew', label: 'Crew' },
                { id: 'driver', label: 'Driver' },
              ].map((r) => (
                <button
                  key={r.id}
                  onClick={() => handleRoleChange(r.id)}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors relative ${
                    role === r.id ? 'bg-white text-navy shadow-sm' : 'text-slate-500 hover:text-navy'
                  }`}
                >
                  {r.label}
                  {r.id === 'driver' && taskBadge && role !== 'driver' && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-alert rounded-full ring-2 ring-white" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main>
        <Outlet />
      </main>

      {/* Toast notifications (manager view) */}
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route
          path="/crew"
          element={
            <PhoneFrame>
              <CrewScan />
              <BottomTabBar />
            </PhoneFrame>
          }
        />
        <Route
          path="/camera"
          element={
            <PhoneFrame>
              <CameraCheck />
              <BottomTabBar />
            </PhoneFrame>
          }
        />
        <Route
          path="/driver"
          element={
            <PhoneFrame>
              <DriverTask />
            </PhoneFrame>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
