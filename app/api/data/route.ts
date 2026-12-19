import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_KEYS = new Set([
  'dealer_master_records_v2',
  'dealer_call_logs_v2',
  'dealer_expenses_v2',
  'dealer_shops_catalog_v2',
  'dealer_salesmen_catalog_v2',
  'dealer_cities_catalog_v2',
]);

// In-memory store replacing Cloudflare D1 (SALES_DB) for Node.js runtime.
// Data persists for the lifetime of the server process; browser localStorage remains active.
const store = new Map<string, unknown>();

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);
    if (originUrl.origin === requestUrl.origin) return true;
    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
    const host = forwardedHost || request.headers.get('host');
    if (host && originUrl.host === host) return true;
    return false;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: 'Forbidden' },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const data: Record<string, unknown> = {};
  for (const key of ALLOWED_KEYS) {
    if (store.has(key)) {
      data[key] = store.get(key);
    }
  }

  return NextResponse.json({ data }, { headers: NO_STORE_HEADERS });
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: 'Forbidden' },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const body = await request.text();
    if (body.length > 10_000_000) {
      return NextResponse.json(
        { error: 'Payload too large.' },
        { status: 413, headers: NO_STORE_HEADERS }
      );
    }

    const parsed = JSON.parse(body) as { key?: unknown; value?: unknown };
    if (typeof parsed.key !== 'string' || !ALLOWED_KEYS.has(parsed.key)) {
      return NextResponse.json(
        { error: 'Invalid data key.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const rows = Array.isArray(parsed.value) ? parsed.value : [parsed.value];
    store.set(parsed.key, parsed.value);

    const chunkSize = 200;
    const chunks = Math.max(1, Math.ceil(rows.length / chunkSize));

    return NextResponse.json(
      { saved: true, records: rows.length, chunks },
      { headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { error: 'Could not save Sales data.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
