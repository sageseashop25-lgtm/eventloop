/**
 * Login.jsx — Supabase email + password sign-in.
 *
 * DEMO MODE: when no anon key is configured the app never needs an account,
 * so this page shows the offline notice and a button straight into the app.
 */
import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../state/AuthContext.jsx';
import { useApp } from '../state/AppContext.jsx';

const ROLE_OPTIONS = [
  { id: 'manager', label: 'Manager' },
  { id: 'crew', label: 'Crew' },
  { id: 'driver', label: 'Driver' },
];

export default function Login() {
  const { configured, signIn, signUp, status, error, clearError, user } = useAuth();
  const { setRole } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setLocalRole] = useState('manager');
  const [notice, setNotice] = useState(null);

  const busy = status === 'loading';

  if (!configured) {
    return (
      <main className="min-h-screen bg-surface flex items-center justify-center px-4">
        <div className="w-full max-w-sm border border-outline-variant bg-card p-6">
          <h1 className="font-display text-2xl text-navy tracking-tight">EventLoop</h1>
          <p className="mt-3 text-sm text-slate-600">
            Supabase is not configured, so EventLoop is running in demo mode on local seed data.
            No account is required.
          </p>
          <button
            onClick={() => navigate('/')}
            className="mt-5 w-full bg-teal text-white px-4 py-2.5 rounded text-label-md uppercase tracking-wider transition-colors hover:bg-teal-dark"
          >
            Enter demo
          </button>
        </div>
      </main>
    );
  }

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    clearError();
    setNotice(null);

    if (mode === 'signup') {
      const result = await signUp(email, password, role);
      if (!result.ok) return;
      if (result.needsConfirmation) {
        setNotice('Account created. Check your inbox to confirm the address, then sign in.');
        setMode('signin');
        return;
      }
      setRole(role);
      navigate('/');
      return;
    }

    const result = await signIn(email, password);
    if (!result.ok) return;
    setRole(result.user?.user_metadata?.role || 'manager');
    navigate('/');
  }

  return (
    <main className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <header className="mb-6">
          <p className="text-label-sm uppercase tracking-widest text-teal">Shared-asset copilot</p>
          <h1 className="font-display text-3xl text-navy tracking-tight">EventLoop</h1>
          <p className="mt-1 text-sm text-slate-600">
            Every chair was accounted for. Every wedding is protected.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="border border-outline-variant bg-card p-6">
          <div className="flex gap-1 mb-5 border border-outline-variant p-1 rounded">
            {[
              { id: 'signin', label: 'Sign in' },
              { id: 'signup', label: 'Create account' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  clearError();
                }}
                className={`flex-1 px-3 py-1.5 text-label-md uppercase tracking-wider rounded transition-colors ${
                  mode === m.id ? 'bg-teal text-white' : 'text-slate-500 hover:text-navy'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <label className="block mb-4">
            <span className="text-label-sm uppercase tracking-widest text-slate-500">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="manager@eventloop.app"
              className="mt-1 w-full border border-outline-variant bg-surface px-3 py-2 font-mono text-sm rounded outline-none focus:border-teal"
            />
          </label>

          <label className="block mb-4">
            <span className="text-label-sm uppercase tracking-widest text-slate-500">Password</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full border border-outline-variant bg-surface px-3 py-2 font-mono text-sm rounded outline-none focus:border-teal"
            />
          </label>

          {mode === 'signup' && (
            <label className="block mb-4">
              <span className="text-label-sm uppercase tracking-widest text-slate-500">Role</span>
              <select
                value={role}
                onChange={(e) => setLocalRole(e.target.value)}
                className="mt-1 w-full border border-outline-variant bg-surface px-3 py-2 text-label-md uppercase tracking-wider rounded outline-none focus:border-teal"
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {error && (
            <p className="mb-4 border border-hud-error bg-hud-error-container text-hud-on-error-container px-3 py-2 text-sm rounded">
              {error}
            </p>
          )}

          {notice && (
            <p className="mb-4 border border-hud-success bg-hud-success-container text-hud-on-success-container px-3 py-2 text-sm rounded">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-teal text-white px-4 py-2.5 rounded text-label-md uppercase tracking-wider transition-colors hover:bg-teal-dark disabled:opacity-60"
          >
            {busy ? 'Working…' : mode === 'signup' ? 'Create account' : 'Sign in'}
          </button>

          <p className="mt-4 text-xs text-slate-500 leading-relaxed">
            Access is granted per role. Managers see the whole warehouse; crew and driver accounts
            only see their own tasks.
          </p>
        </form>
      </div>
    </main>
  );
}
