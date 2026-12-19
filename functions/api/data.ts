import firebaseConfig from '../../lib/sales-firebase-config.json';

interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  all<T = unknown>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown[]>;
}

interface Env {
  SALES_DB: D1Database;
}

interface PagesContext {
  request: Request;
  env: Env;
}

const ALLOWED_KEYS = new Set([
  'dealer_master_records_v2',
  'dealer_call_logs_v2',
  'dealer_expenses_v2',
  'dealer_shops_catalog_v2',
  'dealer_salesmen_catalog_v2',
  'dealer_cities_catalog_v2',
]);

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  return !origin || origin === new URL(request.url).origin;
}

// Firebase verifies the ID token against the configured project. No admin key is bundled.
async function authorize(request: Request): Promise<Response | null> {
  const token = request.headers.get('Authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token || token.length > 8192) return json({ error: 'Login required.' }, 401);
  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
      }
    );
    if (response.status === 400 || response.status === 401) {
      return json({ error: 'Invalid or expired session.' }, 401);
    }
    if (!response.ok) return json({ error: 'Authentication service unavailable.' }, 503);
    const result = await response.json() as {
      users?: { localId?: string; email?: string; disabled?: boolean }[];
    };
    const user = result.users?.[0];
    if (!user?.localId || user.disabled || !/^\d{10}@sales\.sarkpe-d64ec\.firebaseapp\.com$/i.test(user.email || '')) {
      return json({ error: 'Sales account required.' }, 403);
    }
    return null;
  } catch {
    return json({ error: 'Authentication service unavailable.' }, 503);
  }
}

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  if (!isSameOrigin(request)) return json({ error: 'Forbidden' }, 403);
  const authError = await authorize(request);
  if (authError) return authError;
  try {
    const { results } = await env.SALES_DB
      .prepare('SELECT key, value FROM sales_meta')
      .all<{ key: string; value: string }>();
    const data: Record<string, unknown> = {};
    for (const key of ALLOWED_KEYS) {
      const exact = results.find((row) => row.key === key);
      const parts = results
        .filter((row) => row.key.startsWith(`${key}:`))
        .sort((a, b) => a.key.localeCompare(b.key));
      if (parts.length > 0) {
        const combined: unknown[] = [];
        for (const row of parts) {
          try {
            const value: unknown = JSON.parse(row.value);
            if (Array.isArray(value)) combined.push(...value);
          } catch {
            // Skip malformed chunks and keep readable records.
          }
        }
        data[key] = combined;
      } else if (exact) {
        try {
          data[key] = JSON.parse(exact.value);
        } catch {
          data[key] = null;
        }
      }
    }
    return json({ data });
  } catch {
    return json({ error: 'Could not read Sales data.' }, 500);
  }
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!isSameOrigin(request)) return json({ error: 'Forbidden' }, 403);
  const authError = await authorize(request);
  if (authError) return authError;
  try {
    const body = await request.text();
    if (body.length > 10_000_000) return json({ error: 'Payload too large.' }, 413);
    const parsed = JSON.parse(body) as { key?: unknown; value?: unknown };
    if (typeof parsed.key !== 'string' || !ALLOWED_KEYS.has(parsed.key)) {
      return json({ error: 'Invalid data key.' }, 400);
    }
    const rows = Array.isArray(parsed.value) ? parsed.value : [parsed.value];
    const chunkSize = 200;
    const chunks: unknown[][] = [];
    for (let index = 0; index < rows.length; index += chunkSize) {
      chunks.push(rows.slice(index, index + chunkSize));
    }
    if (chunks.length === 0) chunks.push([]);
    const statements: D1Statement[] = [
      env.SALES_DB
         .prepare('DELETE FROM sales_meta WHERE key = ? OR substr(key, 1, length(?)) = ?')
        .bind(parsed.key, `${parsed.key}:`, `${parsed.key}:`),
    ];
    for (let index = 0; index < chunks.length; index += 1) {
      const value = JSON.stringify(chunks[index]);
      statements.push(
        env.SALES_DB
          .prepare('INSERT OR REPLACE INTO sales_meta (key, value) VALUES (?, ?)')
          .bind(`${parsed.key}:${String(index).padStart(4, '0')}`, value)
      );
    }
    await env.SALES_DB.batch(statements);
    return json({ saved: true, records: rows.length, chunks: chunks.length });
  } catch {
    return json({ error: 'Could not save Sales data.' }, 500);
  }
}
