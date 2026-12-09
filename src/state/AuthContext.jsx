/**
 * AuthContext.jsx — Supabase session state for the whole app.
 *
 * Rules:
 *   - If Supabase is not configured (no anon key), the app stays in DEMO MODE:
 *     `configured: false`, no login required, everything runs on seed data.
 *   - If Supabase IS configured, a valid session is required to reach the app.
 *   - An expired session is refreshed silently on mount.
 *   - The signed-in user's role (user_metadata.role) seeds the app role.
 */
import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  isSupabaseConfigured,
  getStoredSession,
  clearStoredSession,
  isSessionExpired,
  refreshSession,
  signInWithPassword,
  signUpWithPassword,
  signOut as supabaseSignOut,
  roleForUser,
} from '../lib/supabase.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const configured = isSupabaseConfigured();
  const [session, setSession] = useState(() => (configured ? getStoredSession() : null));
  const [status, setStatus] = useState('idle'); // idle | loading | authenticated | anonymous | error
  const [error, setError] = useState(null);

  // Silent refresh when the stored token has expired.
  useEffect(() => {
    if (!configured) return;
    let cancelled = false;
    const stored = getStoredSession();
    if (!stored) {
      setStatus('anonymous');
      return;
    }
    if (!isSessionExpired(stored)) {
      setStatus('authenticated');
      return;
    }
    setStatus('loading');
    refreshSession()
      .then((next) => {
        if (cancelled) return;
        if (next) {
          setSession(next);
          setStatus('authenticated');
        } else {
          clearStoredSession();
          setSession(null);
          setStatus('anonymous');
        }
      })
      .catch(() => {
        if (cancelled) return;
        clearStoredSession();
        setSession(null);
        setStatus('anonymous');
      });
    return () => {
      cancelled = true;
    };
  }, [configured]);

  const signIn = useCallback(async (email, password) => {
    setStatus('loading');
    setError(null);
    try {
      const { session: next, user } = await signInWithPassword(email, password);
      setSession(next);
      setStatus('authenticated');
      return { ok: true, user };
    } catch (err) {
      setStatus('anonymous');
      setError(err.message);
      return { ok: false, error: err.message };
    }
  }, []);

  const signUp = useCallback(async (email, password, role = 'manager') => {
    setStatus('loading');
    setError(null);
    try {
      const { session: next, user } = await signUpWithPassword(email, password, { role });
      if (next) {
        setSession(next);
        setStatus('authenticated');
      } else {
        setStatus('anonymous');
      }
      return { ok: true, user, needsConfirmation: !next };
    } catch (err) {
      setStatus('anonymous');
      setError(err.message);
      return { ok: false, error: err.message };
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabaseSignOut();
    setSession(null);
    setStatus('anonymous');
  }, []);

  const user = session?.user ?? null;
  const role = roleForUser(user);

  const value = {
    configured,
    session,
    user,
    role,
    status,
    error,
    signIn,
    signUp,
    signOut,
    clearError: () => setError(null),
    /** True when the user must sign in before the app unlocks. */
    requiresLogin: configured && status !== 'authenticated',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
