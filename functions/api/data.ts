interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  all<T = unknown>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

interface Env {
  SALES_DB: {
    prepare(sql: string): D1Statement;
  };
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

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  if (!isSameOrigin(request)) return json({ error: 'Forbidden' }, 403);
  try {
    const { results } = await env.SALES_DB
      .prepare('SELECT key, value FROM sales_meta')
      .all<{ key: string; value: string }>();
    const data: Record<string, unknown> = {};
    for (const row of results) {
      if (!ALLOWED_KEYS.has(row.key)) continue;
      try {
        data[row.key] = JSON.parse(row.value);
      } catch {
        data[row.key] = null;
      }
    }
    return json({ data });
  } catch {
    return json({ error: 'Could not read Sales data.' }, 500);
  }
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  if (!isSameOrigin(request)) return json({ error: 'Forbidden' }, 403);
  try {
    const body = await request.text();
    if (body.length > 1_000_000) return json({ error: 'Payload too large.' }, 413);
    const parsed = JSON.parse(body) as { key?: unknown; value?: unknown };
    if (typeof parsed.key !== 'string' || !ALLOWED_KEYS.has(parsed.key)) {
      return json({ error: 'Invalid data key.' }, 400);
    }
    const value = JSON.stringify(parsed.value);
    if (typeof value !== 'string') return json({ error: 'Invalid data value.' }, 400);
    await env.SALES_DB
      .prepare('INSERT OR REPLACE INTO sales_meta (key, value) VALUES (?, ?)')
      .bind(parsed.key, value)
      .run();
    return json({ saved: true });
  } catch {
    return json({ error: 'Could not save Sales data.' }, 500);
  }
}
