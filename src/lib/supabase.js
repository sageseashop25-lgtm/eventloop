/**
 * supabase.js — Supabase access layer for EventLoop (auth + data).
 *
 * Talks to two Supabase surfaces over plain fetch:
 *   - GoTrue  (…/auth/v1)  → sign in / sign up / refresh / sign out
 *   - PostgREST (…/rest/v1) → table reads and writes
 *
 * Credentials come from Vite env vars:
 *   VITE_SUPABASE_URL      project root, e.g. https://<ref>.supabase.co
 *                          (a legacy value ending in /rest/v1 is trimmed)
 *   VITE_SUPABASE_ANON_KEY publishable / anon key
 *
 * Rules that matter:
 *   - `apikey` header always carries the anon key (Supabase requires it).
 *   - `Authorization` carries the *user* access token when a session exists,
 *     otherwise the anon key. This is what makes RLS see the `authenticated`
 *     role instead of `anon`.
 *   - When no key is configured the client reports `configured: false`, every
 *     data call is a no-op that resolves to null, and auth calls throw a clear
 *     error — the app then runs entirely on its local seed data.
 */

const DEFAULT_PROJECT_URL = 'https://ltgepszssujmzywqslsk.supabase.co';
const SESSION_KEY = 'eventloop-supabase-session';

function env(key) {
  // Vite injects import.meta.env; guard for Node/SSR contexts.
  try {
    // eslint-disable-next-line no-undef
    return import.meta.env?.[key];
  } catch {
    return undefined;
  }
}

/** Accepts either a project root URL or a legacy /rest/v1 base URL. */
function normalizeProjectUrl(raw) {
  const url = (raw || DEFAULT_PROJECT_URL).trim().replace(/\/+$/, '');
  return url.replace(/\/rest\/v1$/, '');
}

export const SUPABASE_PROJECT_URL = normalizeProjectUrl(env('VITE_SUPABASE_URL'));
export const SUPABASE_REST_URL = `${SUPABASE_PROJECT_URL}/rest/v1`;
export const SUPABASE_AUTH_URL = `${SUPABASE_PROJECT_URL}/auth/v1`;
export const SUPABASE_ANON_KEY = (() => {
  const key = env('VITE_SUPABASE_ANON_KEY') || '';
  // A placeholder key means the user hasn't configured Supabase yet —
  // treat it as unconfigured so the app runs in demo mode.
  if (!key || key.includes('replace_me') || key === 'sb_publishable_xxx') return '';
  return key;
})();

export const isSupabaseConfigured = () => Boolean(SUPABASE_ANON_KEY);

/* ------------------------------------------------------------------ *
 * Session storage
 * ------------------------------------------------------------------ */

function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

/** @returns {null | {access_token:string, refresh_token:string, expires_at:number, user:object}} */
export function getStoredSession() {
  const store = safeStorage();
  if (!store) return null;
  try {
    const raw = store.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.access_token ? parsed : null;
  } catch {
    return null;
  }
}

export function setStoredSession(session) {
  const store = safeStorage();
  if (!store) return;
  if (!session) {
    store.removeItem(SESSION_KEY);
    return;
  }
  store.setItem(
    SESSION_KEY,
    JSON.stringify({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: session.expires_at,
      user: session.user ?? null,
    })
  );
}

export function clearStoredSession() {
  setStoredSession(null);
}

/** A session is stale 30s before its real expiry so requests don't race it. */
export function isSessionExpired(session) {
  if (!session?.expires_at) return false;
  return Date.now() / 1000 > session.expires_at - 30;
}

/** Role for the signed-in user: user_metadata.role → 'manager'. */
export function roleForUser(user) {
  const role = user?.user_metadata?.role || user?.app_metadata?.role;
  return ['manager', 'crew', 'driver'].includes(role) ? role : 'manager';
}

/* ------------------------------------------------------------------ *
 * GoTrue — auth
 * ------------------------------------------------------------------ */

async function authRequest(path, { method = 'POST', body, token } = {}) {
  const res = await fetch(`${SUPABASE_AUTH_URL}${path}`, {
    method,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  if (!res.ok) {
    let message = text.slice(0, 300);
    try {
      const parsed = JSON.parse(text);
      message = parsed.error_description || parsed.msg || parsed.message || message;
    } catch {
      /* keep the raw body */
    }
    throw new Error(`[auth] ${method} ${path} -> ${res.status} ${message}`);
  }
  return text ? JSON.parse(text) : null;
}

function toSession(payload) {
  if (!payload?.access_token) return null;
  return {
    access_token: payload.access_token,
    refresh_token: payload.refresh_token,
    expires_at: payload.expires_at ?? Math.floor(Date.now() / 1000) + (payload.expires_in ?? 3600),
    user: payload.user ?? null,
  };
}

/**
 * Sign in with email + password.
 * @returns {Promise<{session:object, user:object}>}
 */
export async function signInWithPassword(email, password) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured — set VITE_SUPABASE_ANON_KEY in .env');
  }
  const data = await authRequest('/token?grant_type=password', {
    body: { email: String(email).trim(), password },
  });
  const session = toSession(data);
  if (!session) throw new Error('[auth] sign-in returned no session');
  setStoredSession(session);
  return { session, user: session.user };
}

/**
 * Create an account. `meta` lands in user_metadata (we use it for the role).
 * When the project requires email confirmation, `session` is null.
 */
export async function signUpWithPassword(email, password, meta = {}) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured — set VITE_SUPABASE_ANON_KEY in .env');
  }
  const data = await authRequest('/signup', {
    body: { email: String(email).trim(), password, data: meta },
  });
  if (data?.session?.access_token) setStoredSession(toSession(data.session));
  return { session: data?.session ? toSession(data.session) : null, user: data?.user ?? null };
}

/** Exchange the refresh token for a fresh access token. */
export async function refreshSession() {
  const stored = getStoredSession();
  if (!stored?.refresh_token) return null;
  const data = await authRequest('/token?grant_type=refresh_token', {
    body: { refresh_token: stored.refresh_token },
  });
  const session = toSession(data);
  if (!session) {
    clearStoredSession();
    return null;
  }
  setStoredSession({ ...session, user: session.user ?? stored.user });
  return session;
}

/** Revoke the session server-side, then drop it locally. */
export async function signOut() {
  const stored = getStoredSession();
  if (stored?.access_token) {
    try {
      await authRequest('/logout', { method: 'POST', token: stored.access_token });
    } catch {
      /* revoking is best-effort — the local session is dropped regardless */
    }
  }
  clearStoredSession();
}

/* ------------------------------------------------------------------ *
 * PostgREST — data
 * ------------------------------------------------------------------ */

/**
 * Low-level PostgREST request.
 * @param {string} table  - table name, e.g. 'batches'
 * @param {object} opts   - { method, query, body, headers }
 */
export async function request(table, { method = 'GET', query = {}, body, headers = {} } = {}) {
  if (!isSupabaseConfigured()) {
    console.warn('[supabase] no anon key configured — skipping', method, table);
    return null;
  }

  const url = new URL(`${SUPABASE_REST_URL}/${table}`);
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  }

  // RLS sees `authenticated` only when the user's JWT is the bearer token.
  const session = getStoredSession();
  const bearer = session?.access_token || SUPABASE_ANON_KEY;

  const res = await fetch(url.toString(), {
    method,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${bearer}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`[supabase] ${method} ${table} -> ${res.status} ${text.slice(0, 300)}`);
  }

  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export const select = (table, query) => request(table, { query });
export const insert = (table, rows) =>
  request(table, { method: 'POST', body: Array.isArray(rows) ? rows : [rows] });
export const update = (table, query, patch) =>
  request(table, { method: 'PATCH', query, body: patch });
export const upsert = (table, rows, onConflict = 'id') =>
  request(table, {
    method: 'POST',
    body: Array.isArray(rows) ? rows : [rows],
    headers: { Prefer: 'resolution=merge-duplicates' },
    query: { on_conflict: onConflict },
  });
export const remove = (table, query) => request(table, { method: 'DELETE', query });

/* ------------------------------------------------------------------ *
 * EventLoop domain API — the operations the UI actually performs.
 * Every function degrades to a no-op when Supabase is not configured.
 * ------------------------------------------------------------------ */

/** Sync a batch's lifecycle status (warehouse -> in-transit -> delivered). */
export async function syncBatchStatus(batchId, status, extra = {}) {
  return update('batches', { id: `eq.${batchId}` }, { status, ...extra });
}

/** Record a camera detection row. */
export async function recordDetection(row) {
  return insert('detections', {
    batch_id: row.batchId ?? null,
    detected_class: row.detectedClass ?? null,
    detected_count: row.detectedCount ?? null,
    expected_count: row.expectedCount ?? null,
    confidence: row.confidence ?? null,
    status: row.status ?? null,
    note: row.note ?? null,
    model: row.model ?? 'yolo11s',
    threshold: row.threshold ?? null,
  });
}

/** Create a transfer and flip the donor batch to in-transit atomically-ish. */
export async function createTransfer(transfer) {
  const row = {
    id: transfer.id,
    batch_id: transfer.batchId ?? null,
    from_id: transfer.fromId ?? null,
    to_id: transfer.toId ?? null,
    from_name: transfer.fromName ?? null,
    to_name: transfer.toName ?? null,
    transfer_qty: transfer.transferQty ?? null,
    type: transfer.type ?? null,
    status: transfer.status ?? 'approved',
    reason: transfer.reason ?? null,
    deadline: transfer.deadline ?? null,
  };
  const created = await insert('transfers', row);
  if (transfer.batchId) {
    await syncBatchStatus(transfer.batchId, 'in-transit');
  }
  return created;
}

/** Mark a transfer delivered and its batch delivered. */
export async function completeTransfer(transferId, batchId) {
  await update(
    'transfers',
    { id: `eq.${transferId}` },
    { status: 'delivered', delivered_at: new Date().toISOString() }
  );
  if (batchId) await syncBatchStatus(batchId, 'delivered');
}

/** Log an audit event. */
export async function logAudit(batchId, eventType, actor, detail) {
  return insert('audit_events', {
    batch_id: batchId ?? null,
    event_type: eventType,
    actor: actor ?? null,
    detail: detail ?? null,
  });
}

/** Fetch live stock levels across locations. */
export async function fetchStockLevels() {
  return select('batches', { select: 'id,name,location_id,status,contents' });
}

/** Health probe — used by the dashboard to show cloud connectivity. */
export async function pingSupabase() {
  if (!isSupabaseConfigured()) return { ok: false, configured: false };
  try {
    const rows = await select('locations', { limit: 1 });
    return { ok: true, configured: true, sample: rows };
  } catch (err) {
    return { ok: false, configured: true, error: err.message };
  }
}
