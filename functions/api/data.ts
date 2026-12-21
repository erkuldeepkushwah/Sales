import { authorize, json, type D1Statement, type D1Database, type PagesContext } from '../../lib/server-sales-auth';

const ALLOWED_KEYS = new Set([
  'dealer_master_records_v2',
  'dealer_call_logs_v2',
  'dealer_expenses_v2',
  'dealer_shops_catalog_v2',
  'dealer_salesmen_catalog_v2',
  'dealer_cities_catalog_v2',
]);

const RECORD_KEYS = new Set([
  'dealer_master_records_v2', 'dealer_call_logs_v2', 'dealer_expenses_v2',
]);

async function readRows(db: D1Database, key: string): Promise<unknown[]> {
  const { results } = await db.prepare('SELECT key, value FROM sales_meta WHERE key = ? OR substr(key, 1, length(?)) = ?')
    .bind(key, `${key}:`, `${key}:`).all<{ key: string; value: string }>();
  const parts = results.filter(row => row.key.startsWith(`${key}:`)).sort((a,b) => a.key.localeCompare(b.key));
  const rows: unknown[] = [];
  for (const part of parts.length ? parts : results) {
    const value: unknown = JSON.parse(part.value);
    if (!Array.isArray(value)) throw new Error('Invalid record data');
    rows.push(...value);
  }
  return rows;
}

function recordId(record: unknown): unknown {
  return record && typeof record === 'object' && 'id' in record ? record.id : undefined;
}

async function writeRows(db: D1Database, key: string, rows: unknown[]): Promise<number> {
  // Photo-bearing records can be much larger than plain dealer rows. Split by
  // UTF-8 bytes as well as count so a single D1 value stays comfortably bounded.
  const chunks: unknown[][] = [];
  const encoder = new TextEncoder();
  let current: unknown[] = [];
  let bytes = 2;
  for (const row of rows) {
    const rowBytes = encoder.encode(JSON.stringify(row) ?? 'null').length + 1;
    if (current.length && (current.length >= 200 || bytes + rowBytes > 1_000_000)) {
      chunks.push(current);
      current = [];
      bytes = 2;
    }
    current.push(row);
    bytes += rowBytes;
  }
  if (current.length) chunks.push(current);
  if (!chunks.length) chunks.push([]);
  const statements: D1Statement[] = [db.prepare('DELETE FROM sales_meta WHERE key = ? OR substr(key, 1, length(?)) = ?').bind(key, `${key}:`, `${key}:`)];
  for (let index = 0; index < chunks.length; index++) {
    statements.push(db.prepare('INSERT OR REPLACE INTO sales_meta (key, value) VALUES (?, ?)').bind(`${key}:${String(index).padStart(4, '0')}`, JSON.stringify(chunks[index])));
  }
  await db.batch(statements);
  return chunks.length;
}

export async function onRequestDelete(context: PagesContext): Promise<Response> {
  const actor = await authorize(context);
  if (actor instanceof Response) return actor;
  if (actor.role !== 'admin') return json({ error: 'Admin access required.' }, 403);
  try {
    const url = new URL(context.request.url);
    const key = url.searchParams.get('key');
    const id = url.searchParams.get('id');
    if (!key || !RECORD_KEYS.has(key) || !id || id.length > 200) return json({ error: 'Invalid record.' }, 400);
    const rows = await readRows(context.env.SALES_DB, key);
    const remaining = rows.filter(row => recordId(row) !== id);
    if (remaining.length === rows.length) return json({ error: 'Record not found. Refresh and try again.' }, 404);
    await writeRows(context.env.SALES_DB, key, remaining);
    return json({ saved: true, value: remaining });
  } catch {
    return json({ error: 'Could not delete Sales record.' }, 500);
  }
}

export async function onRequestGet({ request, env }: PagesContext): Promise<Response> {
  const actor = await authorize({ request, env });
  if (actor instanceof Response) return actor;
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
  const actor = await authorize({ request, env });
  if (actor instanceof Response) return actor;
  try {
    const body = await request.text();
    if (body.length > 10_000_000) return json({ error: 'Payload too large.' }, 413);
    const parsed = JSON.parse(body) as { key?: unknown; value?: unknown };
    if (typeof parsed.key !== 'string' || !ALLOWED_KEYS.has(parsed.key)) {
      return json({ error: 'Invalid data key.' }, 400);
    }
    const rows = Array.isArray(parsed.value) ? parsed.value : [parsed.value];
    // Staff retain the shared add/edit workflow, but only the admin may remove
    // existing business records. A stale full-list upload must not drop records.
    if (actor.role !== 'admin' && RECORD_KEYS.has(parsed.key)) {
      const stored = await readRows(env.SALES_DB, parsed.key);
      const submittedIds = new Set(rows.map(recordId));
      if (stored.some(row => recordId(row) && !submittedIds.has(recordId(row)))) {
        return json({ error: 'Only the admin can delete records. Refresh and try again.' }, 403);
      }
    }
    const chunks = await writeRows(env.SALES_DB, parsed.key, rows);
    return json({ saved: true, records: rows.length, chunks });
  } catch {
    return json({ error: 'Could not save Sales data.' }, 500);
  }
}
