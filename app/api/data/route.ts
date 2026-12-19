import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_KEYS = new Set([
  'dealer_master_records_v2',
  'dealer_call_logs_v2',
  'dealer_expenses_v2',
  'dealer_shops_catalog_v2',
  'dealer_salesmen_catalog_v2',
  'dealer_cities_catalog_v2',
]);

// In-memory store for the AI Studio Node.js runtime (replaces Cloudflare D1).
const memoryStore = new Map<string, unknown>();

function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const keyParam = request.nextUrl.searchParams.get('key');
  const offsetParam = Number(request.nextUrl.searchParams.get('offset') ?? '0');
  const limitParam = Number(request.nextUrl.searchParams.get('limit') ?? '0');

  if (keyParam) {
    if (!ALLOWED_KEYS.has(keyParam)) {
      return NextResponse.json({ error: 'Invalid data key.' }, { status: 400 });
    }
    const raw = memoryStore.get(keyParam);
    if (Array.isArray(raw) && limitParam > 0) {
      const safeOffset = Math.max(0, Number.isFinite(offsetParam) ? offsetParam : 0);
      const safeLimit = Math.min(100, Math.max(1, limitParam));
      return NextResponse.json(
        {
          items: raw.slice(safeOffset, safeOffset + safeLimit),
          total: raw.length,
          offset: safeOffset,
          hasMore: safeOffset + safeLimit < raw.length,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return NextResponse.json(
      { data: { [keyParam]: raw ?? null } },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const data: Record<string, unknown> = {};
  for (const key of ALLOWED_KEYS) {
    if (memoryStore.has(key)) {
      data[key] = memoryStore.get(key);
    }
  }
  return NextResponse.json({ data }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const rawBody = await request.text();
    if (rawBody.length > 10_000_000) {
      return NextResponse.json({ error: 'Payload too large.' }, { status: 413 });
    }
    const parsed = JSON.parse(rawBody) as { key?: unknown; value?: unknown };
    if (typeof parsed.key !== 'string' || !ALLOWED_KEYS.has(parsed.key)) {
      return NextResponse.json({ error: 'Invalid data key.' }, { status: 400 });
    }
    memoryStore.set(parsed.key, parsed.value);
    const count = Array.isArray(parsed.value) ? parsed.value.length : 1;
    return NextResponse.json({ saved: true, records: count });
  } catch {
    return NextResponse.json({ error: 'Could not save Sales data.' }, { status: 500 });
  }
}
