import type { CallLogRecord, FollowUpStatus } from './types';

export const FOLLOW_UP_STATUSES: readonly FollowUpStatus[] = ['Pending', 'Completed', 'Cancelled'];

export function parseFollowUpStatus(value: unknown): FollowUpStatus | undefined {
  const status = String(value ?? '').trim().toLowerCase();
  if (status === 'pending' || status === 'open' || status === 'overdue' || status === 'rescheduled') return 'Pending';
  if (status === 'completed' || status === 'done' || status === 'closed') return 'Completed';
  if (status === 'cancelled' || status === 'canceled') return 'Cancelled';
  return undefined;
}

export function followUpDay(value?: string): string {
  if (!value?.trim()) return '';
  const day = /^\d{4}-\d{2}-\d{2}/.exec(value)?.[0];
  const parsed = new Date(day || value);
  if (!Number.isFinite(parsed.getTime())) return '';
  const iso = parsed.toISOString().slice(0, 10);
  if (iso === '1970-01-01' || (day && day !== iso)) return '';
  return day || iso;
}

export function hasFollowUp(record: CallLogRecord): boolean {
  return Boolean(
    parseFollowUpStatus(record.followUpStatus) ||
    record.callOutcome === 'Follow-Up Needed' ||
    record.callOutcome === 'Hot Lead / Quote Sent' ||
    (followUpDay(record.followUpDate) &&
      (record.followUpDate !== '2026-12-17T00:00:00' || record.nextAction?.trim()))
  );
}

export function getFollowUpStatus(record: CallLogRecord): FollowUpStatus | '' {
  return parseFollowUpStatus(record.followUpStatus) || (hasFollowUp(record) ? 'Pending' : '');
}

export function isPendingFollowUp(record: CallLogRecord): boolean {
  return getFollowUpStatus(record) === 'Pending';
}

const normalize = (name?: string) => (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
const phone = (value?: string) => (value || '').replace(/\D/g, '').slice(-10);

export function belongsToSalesman(record: CallLogRecord, name: string, mobile?: string): boolean {
  const stored = phone(record.salesmanMobile), active = phone(mobile);
  return stored && active ? stored === active : !!normalize(name) && normalize(record.salesmanName) === normalize(name);
}

/** Select the latest completed visit to this shop without linking another salesperson's data. */
export function latestShopVisit(records: CallLogRecord[], shop: string, name: string, mobile?: string, isAdmin = false): CallLogRecord | undefined {
  return records
    .filter(record => record.id && record.visitStatus !== 'planned' &&
      normalize(record.shopName) === normalize(shop) &&
      (isAdmin || belongsToSalesman(record, name, mobile)))
    .sort((a, b) => (followUpDay(b.visitDate).localeCompare(followUpDay(a.visitDate)) ||
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))))[0];
}
