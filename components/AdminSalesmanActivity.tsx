'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { getCallAttempts, type CallAttempt } from '@/lib/call-attempts';
import type { CallLogRecord, DealerRecord, ExpenseRecord } from '@/lib/types';
import { formatINR } from '@/lib/seed-data';

type Tab = 'dealers' | 'visits' | 'expenses' | 'followups' | 'calls';

export default function AdminSalesmanActivity({
  salesmanName, dealers, visits, expenses,
}: {
  salesmanName: string;
  dealers: DealerRecord[];
  visits: CallLogRecord[];
  expenses: ExpenseRecord[];
}) {
  const [tab, setTab] = useState<Tab>('dealers');
  const [attempts, setAttempts] = useState<CallAttempt[]>([]);
  useEffect(() => {
    const refresh = () => setAttempts(getCallAttempts().filter(x => x.salesmanName === salesmanName));
    refresh();
    window.addEventListener('sales-call-history-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('sales-call-history-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [salesmanName]);

  const rows = useMemo(() => ({
    dealers: dealers.filter(x => x.salesmanName === salesmanName),
    visits: visits.filter(x => x.salesmanName === salesmanName),
    expenses: expenses.filter(x => x.salesmanName === salesmanName),
    followups: visits.filter(x => x.salesmanName === salesmanName && Boolean(x.followUpDate)),
    calls: attempts,
  }), [dealers, visits, expenses, attempts, salesmanName]);

  const tabs: Array<{id: Tab; label: string; count: number}> = [
    {id:'dealers',label:'Dealer',count:rows.dealers.length},
    {id:'visits',label:'Visit',count:rows.visits.length},
    {id:'expenses',label:'Expenses',count:rows.expenses.length},
    {id:'followups',label:'Follow-up',count:rows.followups.length},
    {id:'calls',label:'Call History',count:rows.calls.length},
  ];

  return <section className="rounded-2xl border border-[#DCE6F5] bg-white p-3 space-y-3">
    <h3 className="text-[15px] font-extrabold text-[#0A2E6E]">{salesmanName} — Activity History</h3>
    <div className="flex gap-2 overflow-x-auto pb-1">{tabs.map(x=><button key={x.id} onClick={()=>setTab(x.id)} className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold ${tab===x.id?'bg-[#0B6EF3] text-white':'bg-[#EAF2FF] text-[#0A2E6E]'}`}>{x.label} ({x.count})</button>)}</div>
    <div className="space-y-2 max-h-[420px] overflow-y-auto">
      {tab==='dealers' && rows.dealers.map(x=><article key={x.id} className="rounded-xl bg-[#F5F8FD] p-3 text-xs"><b>{x.shopName}</b><p>{x.contactPerson} · {x.contactPhone || 'No phone'}</p><p>{x.cityDistrict} · {x.updatedAt}</p></article>)}
      {tab==='visits' && rows.visits.map(x=><article key={x.id} className="rounded-xl bg-[#F5F8FD] p-3 text-xs"><b>{x.shopName}</b><p>{x.visitDate} · {x.callOutcome || x.visitStatus || 'Visit'}</p><p>{x.callNotes || x.remarks || 'No notes'}</p></article>)}
      {tab==='expenses' && rows.expenses.map(x=><article key={x.id} className="rounded-xl bg-[#F5F8FD] p-3 text-xs"><b>{x.category} — {formatINR(x.amount)}</b><p>{x.expenseDate} · {x.tourRouteName || ''}</p><p>{x.remarks}</p></article>)}
      {tab==='followups' && rows.followups.map(x=><article key={x.id} className="rounded-xl bg-[#F5F8FD] p-3 text-xs"><b>{x.shopName}</b><p>Due: {x.followUpDate} · {x.followUpStatus || 'Pending'}</p><p>{x.nextAction || x.callNotes}</p></article>)}
      {tab==='calls' && rows.calls.map(x=><article key={x.id} className="rounded-xl bg-[#F5F8FD] p-3 text-xs"><b>{x.dealerName} · {x.phone}</b><p>{new Date(x.attemptedAt).toLocaleString()} · {x.status.replace('_',' ')}</p></article>)}
      {tabs.find(x=>x.id===tab)?.count===0 && <p className="py-6 text-center text-xs text-[#64748B]">No history available yet.</p>}
    </div>
    <p className="text-[10px] text-[#64748B]">Call attempts are recorded when the device dialer is opened. Connected / not connected outcomes require user confirmation or supported telephony integration.</p>
  </section>;
}
