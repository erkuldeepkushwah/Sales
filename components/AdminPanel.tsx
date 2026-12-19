'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, MapPin, Store, IndianRupee, RefreshCw, Search, ShieldCheck, Users, Pencil, Trash2 } from 'lucide-react';
import { authenticatedSalesFetch } from '@/lib/sales-auth';
import type { SalesDirectoryUser, SalesUserStatus } from '@/lib/sales-roles';

type Props = {
  dealers: number; visits: number; expenses: number;
  onDealers: () => void; onVisits: () => void; onExpenses: () => void; onReports: () => void;
};

export default function AdminPanel({ dealers, visits, expenses, onDealers, onVisits, onExpenses, onReports }: Props) {
  const [users, setUsers] = useState<SalesDirectoryUser[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'current' | 'removed'>('current');
  const [limit, setLimit] = useState(20);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [edit, setEdit] = useState<{ id: string; name: string } | null>(null);
  const [confirm, setConfirm] = useState<{ id: string; name: string; status: SalesUserStatus } | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await authenticatedSalesFetch('/api/users');
      const result = await response.json() as { users?: SalesDirectoryUser[]; error?: string };
      if (!response.ok || !result.users) throw new Error(result.error || 'Could not load users.');
      setUsers(result.users);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not load users.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const update = async (change: { id: string; name?: string; status?: SalesUserStatus }) => {
    setBusy(true); setError('');
    try {
      const response = await authenticatedSalesFetch('/api/users', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(change),
      });
      const data = await response.json() as { user?: SalesDirectoryUser; error?: string };
      if (!response.ok || !data.user) throw new Error(data.error || 'Could not update user.');
      setUsers((previous) => previous.map((item) => item.id === data.user!.id ? data.user! : item));
      setEdit(null); setConfirm(null);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update user.'); }
    finally { setBusy(false); }
  };

  const filtered = useMemo(() => users.filter((user) =>
    (status === 'removed' ? user.status === 'removed' : user.status !== 'removed') &&
    `${user.name} ${user.mobile}`.toLowerCase().includes(query.trim().toLowerCase())
  ), [users, query, status]);

  const shortcuts = [
    { label: 'Dealers', count: dealers, icon: Store, action: onDealers },
    { label: 'Daily visits', count: visits, icon: MapPin, action: onVisits },
    { label: 'Expenses', count: expenses, icon: IndianRupee, action: onExpenses },
    { label: 'Reports', count: null, icon: BarChart3, action: onReports },
  ];

  return (
    <div className="flex-1 overflow-y-auto fs-scroll px-4 pt-3 pb-28 space-y-4 bg-white">
      <div className="rounded-2xl bg-gradient-to-r from-[#064CC9] to-[#1E88F5] p-4 text-white flex items-center gap-3">
        <ShieldCheck className="w-8 h-8 shrink-0" />
        <div><h2 className="text-[18px] font-extrabold">Admin Dashboard</h2><p className="text-sm text-white/85">Manage sales records and staff access</p></div>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {shortcuts.map(({ label, count, icon: Icon, action }) => (
          <button key={label} type="button" onClick={action} className="text-left rounded-2xl p-3.5 border border-[#DCE6F5] bg-[#F5F8FD] hover:border-[#0B6EF3]">
            <Icon className="w-5 h-5 text-[#0B6EF3] mb-2" />
            <p className="font-bold text-[#0A2E6E] text-sm">{label}</p>
            {count !== null && <p className="text-xl font-extrabold text-[#0A2E6E] tabular-nums">{count}</p>}
          </button>
        ))}
      </div>
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-extrabold text-[#0A2E6E]"><Users className="w-5 h-5 text-[#0B6EF3]" /> Users ({users.filter(u => u.status !== 'removed').length})</h3>
          <button onClick={() => void load()} disabled={loading || busy} aria-label="Refresh users" className="p-2 rounded-lg bg-[#EAF2FF] text-[#0B6EF3] disabled:opacity-50"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /></button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-[#52698E]" />
          <input aria-label="Search users" placeholder="Search name or mobile" value={query} onChange={e => { setQuery(e.target.value); setLimit(20); }} className="w-full rounded-xl border border-[#D6E1F0] pl-10 pr-3 py-2.5 text-sm text-[#0A2E6E]" />
        </div>
        <div className="flex gap-2">
          {(['current', 'removed'] as const).map(item => <button key={item} onClick={() => { setStatus(item); setLimit(20); }} className={`px-3 py-2 rounded-lg text-xs font-bold ${status === item ? 'bg-[#0B6EF3] text-white' : 'bg-[#EAF2FF] text-[#0A2E6E]'}`}>{item === 'current' ? 'All users' : 'Removed'}</button>)}
        </div>
        {error && <p role="alert" className="rounded-xl bg-red-50 text-red-700 p-3 text-sm">{error}</p>}
        {loading ? <p className="text-sm text-[#52698E]">Loading users…</p> : filtered.length === 0 ? <p className="text-sm text-[#52698E]">No users found.</p> :
          filtered.slice(0, limit).map(user => (
            <div key={user.id} className="rounded-xl border border-[#DCE6F5] p-3 space-y-2">
              <div className="flex justify-between gap-2">
                <div className="min-w-0"><p className="font-bold text-[#0A2E6E] truncate">{user.name}</p><p className="text-xs text-[#52698E]">+91 {user.mobile}</p></div>
                <span className={`shrink-0 h-fit rounded-md px-2 py-1 text-xs font-bold ${user.role === 'admin' ? 'bg-[#EAF2FF] text-[#0B6EF3]' : user.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{user.role === 'admin' ? 'Admin' : user.status === 'active' ? 'Active' : user.status === 'blocked' ? 'Blocked' : 'Removed'}</span>
              </div>
              {user.role !== 'admin' && <div className="flex flex-wrap items-center gap-2">
                {user.status !== 'removed' && <button disabled={busy} onClick={() => setEdit({ id: user.id, name: user.name })} className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#EAF2FF] text-[#0B6EF3] flex items-center gap-1"><Pencil className="w-3 h-3" /> Edit name</button>}
                <button disabled={busy} onClick={() => setConfirm({ id: user.id, name: user.name, status: user.status === 'active' ? 'blocked' : 'active' })} className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[#F5F8FD] text-[#0A2E6E]">{user.status === 'active' ? 'Block' : 'Restore access'}</button>
                {user.status !== 'removed' && <button disabled={busy} onClick={() => setConfirm({ id: user.id, name: user.name, status: 'removed' })} className="px-2.5 py-1.5 rounded-md text-xs font-semibold text-red-700 bg-red-50 flex items-center gap-1"><Trash2 className="w-3 h-3" /> Remove</button>}
              </div>}
            </div>
          ))
        }
        {!loading && filtered.length > limit && <button onClick={() => setLimit(n => n + 20)} className="w-full rounded-xl border border-[#DCE6F5] py-2 text-sm text-[#0B6EF3] font-semibold">Load more</button>}
      </section>
      {(edit || confirm) && <div className="fixed inset-0 bg-black/40 z-[80] flex items-center justify-center p-5">
        <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white p-5 space-y-4">
          <h3 className="text-[#0A2E6E] text-lg font-bold">{edit ? 'Edit user name' : confirm?.status === 'removed' ? 'Remove user?' : confirm?.status === 'blocked' ? 'Block user?' : 'Restore access?'}</h3>
          {edit ? <input aria-label="User name" value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} className="w-full border rounded-xl p-3 text-[#0A2E6E]" maxLength={100} /> : <p className="text-sm text-[#52698E]">{confirm?.name}: {confirm?.status === 'active' ? 'allow Sales app access again.' : 'prevent access to the Sales app. Existing sales records are retained.'}</p>}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <div className="flex gap-2"><button disabled={busy} onClick={() => { setEdit(null); setConfirm(null); setError(''); }} className="flex-1 py-2.5 rounded-xl bg-[#F5F8FD] font-semibold text-[#0A2E6E]">Cancel</button><button disabled={busy || Boolean(edit && edit.name.trim().length < 2)} onClick={() => edit ? void update(edit) : confirm && void update({ id: confirm.id, status: confirm.status })} className="flex-1 py-2.5 rounded-xl bg-[#0B6EF3] text-white font-bold disabled:opacity-50">{busy ? 'Saving…' : 'Confirm'}</button></div>
        </div>
      </div>}
    </div>
  );
}
