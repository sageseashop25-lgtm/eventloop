/**
 * App.jsx — top-level layout with role-based routing.
 * Role switcher in header. Manager = desktop dashboard.
 * Crew/Driver = mobile phone frame on wide screens.
 */
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useApp } from './state/AppContext.jsx';
import RoleSwitcher from './components/RoleSwitcher.jsx';
import Toast from './components/Toast.jsx';
import PhoneFrame from './components/PhoneFrame.jsx';
import BottomTabBar from './components/BottomTabBar.jsx';
import NotificationBadge from './components/NotificationBadge.jsx';
import Dashboard from './pages/Dashboard.jsx';
import CrewScan from './pages/CrewScan.jsx';
import CameraCheck from './pages/CameraCheck.jsx';
import DriverTask from './pages/DriverTask.jsx';

export default function App() {
  const { role, setRole, taskBadge } = useApp();
  const navigate = useNavigate();

  // When role changes, navigate to the right route.
  function handleRoleChange(newRole) {
    setRole(newRole);
    if (newRole === 'manager') navigate('/');
    else if (newRole === 'crew') navigate('/crew');
    else if (newRole === 'driver') navigate('/driver');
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
      </header>

      {/* Page content */}
      <main>
        <Routes>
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
        </Routes>
      </main>

      {/* Toast notifications (manager view) */}
      <Toast />
    </div>
  );
}
