import firebaseConfig from './sales-firebase-config.json';
import { ADMIN_UID, type SalesDirectoryUser, type SalesUserStatus } from './sales-roles';

export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface D1Database {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown[]>;
}
export interface PagesContext {
  request: Request;
  env: { SALES_DB: D1Database };
}

interface UserRow {
  uid: string;
  name: string;
  mobile: string;
  status: SalesUserStatus;
  created_at: string;
  last_seen: string;
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export function toDirectoryUser(row: UserRow): SalesDirectoryUser {
  return {
    id: row.uid, name: row.name, mobile: row.mobile,
    role: row.uid === ADMIN_UID ? 'admin' : 'staff',
    status: row.uid === ADMIN_UID ? 'active' : row.status,
    createdAt: row.created_at, lastSeen: row.last_seen,
  };
}

export async function authorize({ request, env }: PagesContext, register = false): Promise<SalesDirectoryUser | Response> {
  const origin = request.headers.get('Origin');
  if (origin) {
    const allowedOrigins = new Set([new URL(request.url).origin]);
    const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
    const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';
    if (forwardedHost) {
      allowedOrigins.add(`${forwardedProto}://${forwardedHost}`);
      allowedOrigins.add(`http://${forwardedHost}`);
      allowedOrigins.add(`https://${forwardedHost}`);
    }
    if (!allowedOrigins.has(origin)) return json({ error: 'Forbidden' }, 403);
  }
  const token = request.headers.get('Authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token || token.length > 8192) return json({ error: 'Login required.' }, 401);
  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }) }
    );
    if (response.status === 400 || response.status === 401) return json({ error: 'Invalid or expired session.' }, 401);
    if (!response.ok) return json({ error: 'Authentication service unavailable.' }, 503);
    const result = await response.json() as {
      users?: { localId?: string; email?: string; displayName?: string; disabled?: boolean; createdAt?: string }[];
    };
    const account = result.users?.[0];
    const mobile = account?.email?.match(/^(\d{10})@sales\.sarkpe-d64ec\.firebaseapp\.com$/i)?.[1];
    if (!account?.localId || account.disabled || !mobile) return json({ error: 'Sales account required.' }, 403);
    const db = env.SALES_DB;
    // Additive migration: existing sales_meta business records are untouched.
    await db.prepare(`CREATE TABLE IF NOT EXISTS sales_users (
      uid TEXT PRIMARY KEY, name TEXT NOT NULL, mobile TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','blocked','removed')),
      created_at TEXT NOT NULL, last_seen TEXT NOT NULL
    )`).run();
    let row = await db.prepare('SELECT * FROM sales_users WHERE uid = ?').bind(account.localId).first<UserRow>();
    if (row && row.uid !== ADMIN_UID && row.status !== 'active') return json({ error: 'Your Sales account has been disabled. Contact the administrator.' }, 403);
    if (register || !row) {
      const now = new Date().toISOString();
      const milliseconds = Number(account.createdAt);
      const created = Number.isFinite(milliseconds) && milliseconds > 0 && milliseconds < 8.64e15 ? new Date(milliseconds).toISOString() : now;
      const name = account.displayName?.trim().slice(0, 100) || mobile;
      await db.prepare(`INSERT INTO sales_users(uid, name, mobile, created_at, last_seen)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(uid) DO UPDATE SET
          name = CASE WHEN sales_users.name = sales_users.mobile AND excluded.name <> excluded.mobile THEN excluded.name ELSE sales_users.name END,
          mobile = excluded.mobile, last_seen = excluded.last_seen`)
        .bind(account.localId, name, mobile, created, now).run();
      row = await db.prepare('SELECT * FROM sales_users WHERE uid = ?').bind(account.localId).first<UserRow>();
    }
    if (!row) return json({ error: 'Could not initialize account.' }, 503);
    if (row.uid !== ADMIN_UID && row.status !== 'active') return json({ error: 'Your Sales account has been disabled. Contact the administrator.' }, 403);
    return toDirectoryUser(row);
  } catch {
    return json({ error: 'Authentication service unavailable.' }, 503);
  }
}

export async function listUsers(db: D1Database): Promise<SalesDirectoryUser[]> {
  const { results } = await db.prepare('SELECT * FROM sales_users ORDER BY created_at DESC').all<UserRow>();
  return results.map(toDirectoryUser);
}

export async function changeUser(db: D1Database, id: string, changes: { name?: string; status?: SalesUserStatus }): Promise<SalesDirectoryUser | null> {
  if (changes.name !== undefined) await db.prepare('UPDATE sales_users SET name = ? WHERE uid = ?').bind(changes.name, id).run();
  if (changes.status !== undefined) await db.prepare('UPDATE sales_users SET status = ? WHERE uid = ?').bind(changes.status, id).run();
  const row = await db.prepare('SELECT * FROM sales_users WHERE uid = ?').bind(id).first<UserRow>();
  return row ? toDirectoryUser(row) : null;
}
