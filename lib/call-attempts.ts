export type CallAttemptStatus = 'dialer_opened' | 'connected' | 'not_connected' | 'unknown';

export interface CallAttempt {
  id: string;
  dealerId: string;
  dealerName: string;
  salesmanName: string;
  phone: string;
  attemptedAt: string;
  status: CallAttemptStatus;
}

const STORAGE_KEY = 'sales_call_attempt_history_v1';

export function normalizeIndianPhoneNumbers(raw: string | undefined | null): string[] {
  if (!raw) return [];
  const candidates = raw.split(/[;,/|\n]+/);
  const unique = new Set<string>();
  for (const candidate of candidates) {
    let digits = candidate.replace(/\D/g, '');
    if (digits.startsWith('0091')) digits = digits.slice(4);
    else if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2);
    if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) unique.add(digits);
  }
  return [...unique];
}

export function getCallAttempts(): CallAttempt[] {
  if (typeof window === 'undefined') return [];
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value as CallAttempt[] : [];
  } catch {
    return [];
  }
}

export function recordDialAttempt(input: Omit<CallAttempt, 'id' | 'attemptedAt' | 'status'>): CallAttempt {
  const attempt: CallAttempt = {
    ...input,
    id: globalThis.crypto?.randomUUID?.() || `call-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    attemptedAt: new Date().toISOString(),
    status: 'dialer_opened',
  };
  if (typeof window !== 'undefined') {
    const history = getCallAttempts();
    localStorage.setItem(STORAGE_KEY, JSON.stringify([attempt, ...history].slice(0, 5000)));
    window.dispatchEvent(new CustomEvent('sales-call-history-updated'));
  }
  return attempt;
}

export function getDealerCallStats(dealerId: string, salesmanName?: string) {
  const rows = getCallAttempts().filter((row) => row.dealerId === dealerId && (!salesmanName || row.salesmanName === salesmanName));
  return { totalAttempts: rows.length, latestAttempt: rows[0] || null, history: rows };
}
