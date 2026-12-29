'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { getCallAttempts, type CallAttempt } from '@/lib/call-attempts';
import type { CallLogRecord, DealerRecord, ExpenseRecord } from '@/lib/types';
import { formatINR } from '@/lib/seed-data';

type Tab = 'dealers' | 'visits' | 'expenses' | 'followups' | 'calls';

export default function AdminSalesmanActivity({
  salesmanName,
  dealers,
  visits,
  expenses,
}: {
  salesmanName: string;
  dealers: DealerRecord[];
  visits: CallLogRecord[];
  expenses: ExpenseRecord[];
}) {
  const [tab, setTab] = useState<Tab>('dealers');
  const [attempts, setAttempts] = useState<CallAttempt[]>([]);

  useEffect(() => {
    const refresh = () =>
      setAttempts(getCallAttempts().filter((item) => item.salesmanName === salesmanName));
    refresh();
    window.addEventListener('sales-call-history-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('sales-call-history-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [salesmanName]);

  const rows = useMemo(
    () => ({
      dealers: dealers.filter((item) => item.salesmanName === salesmanName),
      visits: visits.filter((item) => item.salesmanName === salesmanName),
      expenses: expenses.filter((item) => item.salesmanName === salesmanName),
      followups: visits.filter(
        (item) => item.salesmanName === salesmanName && Boolean(item.followUpDate)
      ),
      calls: attempts,
    }),
    [dealers, visits, expenses, attempts, salesmanName]
  );

  const redialCount = useMemo(() => {
    const perDealer = new Map<string, number>();
    for (const attempt of attempts) {
      const key = attempt.dealerId || attempt.phone;
      perDealer.set(key, (perDealer.get(key) || 0) + 1);
    }
    return [...perDealer.values()].reduce((total, count) => total + Math.max(0, count - 1), 0);
  }, [attempts]);

  const tabs: Array<{ id: Tab; label: string; count: number }> = [
    { id: 'dealers', label: 'Dealer History', count: rows.dealers.length },
    { id: 'visits', label: 'Visit History', count: rows.visits.length },
    { id: 'expenses', label: 'Expenses History', count: rows.expenses.length },
    { id: 'followups', label: 'Follow-up History', count: rows.followups.length },
    { id: 'calls', label: 'Call History', count: rows.calls.length },
  ];

  return (
    <section className="rounded-2xl border border-[#DCE6F5] bg-white p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Salesman Activity</p>
          <h3 className="text-[16px] font-extrabold text-[#0A2E6E] truncate">{salesmanName}</h3>
        </div>
        <span className="rounded-xl bg-[#EAF2FF] px-2.5 py-1.5 text-[11px] font-bold text-[#0B6EF3]">Activity History</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-[#F5F8FD] border border-[#E1E8F3] p-3">
          <p className="text-[11px] text-[#52698E]">Total Call Attempts</p>
          <p className="text-xl font-extrabold text-[#0A2E6E] tabular-nums">{attempts.length}</p>
        </div>
        <div className="rounded-xl bg-[#FFF7ED] border border-[#FED7AA] p-3">
          <p className="text-[11px] text-[#9A3412]">Redial Count</p>
          <p className="text-xl font-extrabold text-[#9A3412] tabular-nums">{redialCount}</p>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`shrink-0 rounded-xl px-3 py-2 text-[11px] font-bold transition-colors ${
              tab === item.id ? 'bg-[#0B6EF3] text-white' : 'bg-[#EAF2FF] text-[#0A2E6E]'
            }`}
          >
            {item.label} ({item.count})
          </button>
        ))}
      </div>

      <div className="space-y-2 max-h-[460px] overflow-y-auto">
        {tab === 'dealers' &&
          rows.dealers.map((item) => (
            <article key={item.id} className="rounded-xl bg-[#F5F8FD] p-3 text-xs text-[#334155]">
              <b className="text-[#0A2E6E]">{item.shopName}</b>
              <p>{item.contactPerson} · {item.contactPhone || 'No phone'}</p>
              <p>{item.cityDistrict} · {item.updatedAt}</p>
            </article>
          ))}
        {tab === 'visits' &&
          rows.visits.map((item) => (
            <article key={item.id} className="rounded-xl bg-[#F5F8FD] p-3 text-xs text-[#334155]">
              <b className="text-[#0A2E6E]">{item.shopName}</b>
              <p>{item.visitDate} · {item.callOutcome || item.visitStatus || 'Visit'}</p>
              <p>{item.callNotes || item.remarks || 'No notes'}</p>
            </article>
          ))}
        {tab === 'expenses' &&
          rows.expenses.map((item) => (
            <article key={item.id} className="rounded-xl bg-[#F5F8FD] p-3 text-xs text-[#334155]">
              <b className="text-[#0A2E6E]">{item.category} — {formatINR(item.amount)}</b>
              <p>{item.expenseDate} · {item.tourRouteName || ''}</p>
              <p>{item.remarks}</p>
            </article>
          ))}
        {tab === 'followups' &&
          rows.followups.map((item) => (
            <article key={item.id} className="rounded-xl bg-[#F5F8FD] p-3 text-xs text-[#334155]">
              <b className="text-[#0A2E6E]">{item.shopName}</b>
              <p>Due: {item.followUpDate} · {item.followUpStatus || 'Pending'}</p>
              <p>{item.nextAction || item.callNotes}</p>
            </article>
          ))}
        {tab === 'calls' &&
          rows.calls.map((item) => (
            <article key={item.id} className="rounded-xl bg-[#F5F8FD] p-3 text-xs text-[#334155]">
              <b className="text-[#0A2E6E]">{item.dealerName} · {item.phone}</b>
              <p>{new Date(item.attemptedAt).toLocaleString()} · {item.status.replaceAll('_', ' ')}</p>
            </article>
          ))}
        {tabs.find((item) => item.id === tab)?.count === 0 && (
          <p className="py-7 text-center text-xs text-[#64748B]">No history available yet.</p>
        )}
      </div>

      <p className="text-[10px] leading-relaxed text-[#64748B]">
        Calls are counted when the device dialer opens. Redial Count means additional attempts
        after the first attempt for the same dealer. Connected status and call duration need
        telephony integration or user confirmation.
      </p>
    </section>
  );
}
