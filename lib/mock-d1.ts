import type { D1Database, D1Statement } from './server-sales-auth';
import type { SalesUserStatus } from './sales-roles';

interface SalesUserRecord {
  uid: string;
  name: string;
  mobile: string;
  status: SalesUserStatus;
  created_at: string;
  last_seen: string;
}

interface MockD1Store {
  salesUsers: Map<string, SalesUserRecord>;
  salesMeta: Map<string, string>;
}

const globalForD1 = globalThis as typeof globalThis & {
  __aiStudioMockD1Store?: MockD1Store;
};

function getStore(): MockD1Store {
  if (!globalForD1.__aiStudioMockD1Store) {
    globalForD1.__aiStudioMockD1Store = {
      salesUsers: new Map<string, SalesUserRecord>(),
      salesMeta: new Map<string, string>(),
    };
  }
  return globalForD1.__aiStudioMockD1Store;
}

function executeStatement(
  store: MockD1Store,
  rawSql: string,
  values: unknown[]
): { first: unknown | null; results: unknown[] } {
  const sql = rawSql.replace(/\s+/g, ' ').trim();
  const upper = sql.toUpperCase();

  if (upper.startsWith('CREATE TABLE')) {
    return { first: null, results: [] };
  }

  if (upper.startsWith('SELECT * FROM SALES_USERS WHERE UID = ?')) {
    const uid = String(values[0] ?? '');
    const row = store.salesUsers.get(uid) ?? null;
    return { first: row ? { ...row } : null, results: row ? [{ ...row }] : [] };
  }

  if (upper.startsWith('SELECT * FROM SALES_USERS ORDER BY CREATED_AT DESC')) {
    const rows = Array.from(store.salesUsers.values())
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((row) => ({ ...row }));
    return { first: rows[0] ?? null, results: rows };
  }

  if (upper.startsWith('INSERT INTO SALES_USERS')) {
    const uid = String(values[0] ?? '');
    const name = String(values[1] ?? '');
    const mobile = String(values[2] ?? '');
    const createdAt = String(values[3] ?? new Date().toISOString());
    const lastSeen = String(values[4] ?? new Date().toISOString());
    const existing = store.salesUsers.get(uid);

    if (existing) {
      const nextName =
        existing.name === existing.mobile && name !== mobile
          ? name
          : existing.name;
      store.salesUsers.set(uid, {
        ...existing,
        name: nextName,
        mobile,
        last_seen: lastSeen,
      });
    } else {
      store.salesUsers.set(uid, {
        uid,
        name,
        mobile,
        status: 'active',
        created_at: createdAt,
        last_seen: lastSeen,
      });
    }
    return { first: null, results: [] };
  }

  if (upper.startsWith('UPDATE SALES_USERS SET NAME = ? WHERE UID = ?')) {
    const name = String(values[0] ?? '');
    const uid = String(values[1] ?? '');
    const existing = store.salesUsers.get(uid);
    if (existing) {
      store.salesUsers.set(uid, { ...existing, name });
    }
    return { first: null, results: [] };
  }

  if (upper.startsWith('UPDATE SALES_USERS SET STATUS = ? WHERE UID = ?')) {
    const status = values[0] as SalesUserStatus;
    const uid = String(values[1] ?? '');
    const existing = store.salesUsers.get(uid);
    if (existing) {
      store.salesUsers.set(uid, { ...existing, status });
    }
    return { first: null, results: [] };
  }

  if (upper === 'SELECT KEY, VALUE FROM SALES_META') {
    const rows = Array.from(store.salesMeta.entries()).map(([key, value]) => ({
      key,
      value,
    }));
    return { first: rows[0] ?? null, results: rows };
  }

  if (upper.startsWith('SELECT KEY, VALUE FROM SALES_META WHERE KEY = ?')) {
    const exactKey = String(values[0] ?? '');
    const prefix = String(values[2] ?? values[1] ?? '');
    const rows: { key: string; value: string }[] = [];
    for (const [key, value] of store.salesMeta.entries()) {
      if (key === exactKey || (prefix && key.startsWith(prefix))) {
        rows.push({ key, value });
      }
    }
    return { first: rows[0] ?? null, results: rows };
  }

  if (upper.startsWith('DELETE FROM SALES_META WHERE KEY = ?')) {
    const exactKey = String(values[0] ?? '');
    const prefix = String(values[2] ?? values[1] ?? '');
    for (const key of Array.from(store.salesMeta.keys())) {
      if (key === exactKey || (prefix && key.startsWith(prefix))) {
        store.salesMeta.delete(key);
      }
    }
    return { first: null, results: [] };
  }

  if (upper.startsWith('INSERT OR REPLACE INTO SALES_META')) {
    const key = String(values[0] ?? '');
    const value = String(values[1] ?? '');
    store.salesMeta.set(key, value);
    return { first: null, results: [] };
  }

  return { first: null, results: [] };
}

class MockD1Statement implements D1Statement {
  private readonly store: MockD1Store;
  private readonly sql: string;
  private readonly values: unknown[];

  constructor(store: MockD1Store, sql: string, values: unknown[] = []) {
    this.store = store;
    this.sql = sql;
    this.values = values;
  }

  bind(...values: unknown[]): D1Statement {
    return new MockD1Statement(this.store, this.sql, values);
  }

  async first<T = unknown>(): Promise<T | null> {
    const { first } = executeStatement(this.store, this.sql, this.values);
    return (first as T | null) ?? null;
  }

  async all<T = unknown>(): Promise<{ results: T[] }> {
    const { results } = executeStatement(this.store, this.sql, this.values);
    return { results: results as T[] };
  }

  async run(): Promise<unknown> {
    executeStatement(this.store, this.sql, this.values);
    return { success: true };
  }
}

// MOCKED — in-memory Cloudflare D1 stub, data is lost on container restart
export function getMockD1(): D1Database {
  const store = getStore();
  return {
    prepare(sql: string): D1Statement {
      return new MockD1Statement(store, sql);
    },
    async batch(statements: D1Statement[]): Promise<unknown[]> {
      const results: unknown[] = [];
      for (const stmt of statements) {
        results.push(await stmt.run());
      }
      return results;
    },
  };
}
