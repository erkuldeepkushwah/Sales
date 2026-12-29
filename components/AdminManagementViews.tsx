'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Store,
  Target,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { authenticatedSalesFetch } from '@/lib/sales-auth';
import type { SalesDirectoryUser, SalesUserStatus } from '@/lib/sales-roles';
import type { CallLogRecord, DealerRecord, ExpenseRecord } from '@/lib/types';
import { formatINR } from '@/lib/seed-data';
import {
  SalesTargetMap,
  ADMIN_REPORT_CATALOG,
} from './AdminReportsSuite';
import { downloadAdminPdf, type PdfKind } from '@/lib/admin-pdf';
import ExcelReportCard from './ExcelReportCard';
import type { SalesReportInput } from '@/lib/sales-excel';
import AdminSalesmanActivity from './AdminSalesmanActivity';

export function AdminUsersView() {
  const [users, setUsers] = useState<SalesDirectoryUser[]>([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'current' | 'removed'>('current');
  const [limit, setLimit] = useState(20);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [edit, setEdit] = useState<{ id: string; name: string } | null>(null);
  const [confirm, setConfirm] = useState<{
    id: string;
    name: string;
    status: SalesUserStatus;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await authenticatedSalesFetch('/api/users');
      const result = (await response.json()) as {
        users?: SalesDirectoryUser[];
        error?: string;
      };
      if (!response.ok || !result.users) {
        throw new Error(result.error || 'Could not load users.');
      }
      setUsers(result.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void authenticatedSalesFetch('/api/users')
      .then(async (response) => {
        const result = (await response.json()) as {
          users?: SalesDirectoryUser[];
          error?: string;
        };
        if (!response.ok || !result.users) {
          throw new Error(result.error || 'Could not load users.');
        }
        if (active) setUsers(result.users);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not load users.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const update = async (change: {
    id: string;
    name?: string;
    status?: SalesUserStatus;
  }) => {
    setBusy(true);
    setError('');
    try {
      const response = await authenticatedSalesFetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(change),
      });
      const data = (await response.json()) as {
        user?: SalesDirectoryUser;
        error?: string;
      };
      if (!response.ok || !data.user) {
        throw new Error(data.error || 'Could not update user.');
      }
      setUsers((previous) =>
        previous.map((item) => (item.id === data.user!.id ? data.user! : item))
      );
      setEdit(null);
      setConfirm(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update user.');
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(
    () =>
      users.filter(
        (user) =>
          (status === 'removed'
            ? user.status === 'removed'
            : user.status !== 'removed') &&
          `${user.name} ${user.mobile}`
            .toLowerCase()
            .includes(query.trim().toLowerCase())
      ),
    [users, query, status]
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-[15px] font-extrabold text-[#0A2E6E] leading-tight">
              Users ({users.filter((u) => u.status !== 'removed').length})
            </h3>
            <p className="text-[11.5px] text-[#52698E]">
              Approve, block or edit staff accounts
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading || busy}
          aria-label="Refresh users"
          className="p-2 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-3 w-4 h-4 text-[#52698E]" />
        <input
          aria-label="Search users"
          placeholder="Search name or mobile"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(20);
          }}
          className="w-full rounded-xl bg-[#F5F8FD] border border-[#DCE6F5] pl-9 pr-3 py-2.5 text-[13.5px] text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
        />
      </div>

      <div className="flex gap-2">
        {(['current', 'removed'] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setStatus(item);
              setLimit(20);
            }}
            className={`px-3.5 py-2 rounded-xl text-[12px] font-bold cursor-pointer ${
              status === item
                ? 'bg-[#0B6EF3] text-white'
                : 'bg-[#EAF2FF] text-[#0A2E6E]'
            }`}
          >
            {item === 'current' ? 'All Users' : 'Removed'}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 text-red-700 p-3 text-[13px]">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-[13px] text-[#52698E] py-4 text-center">Loading users…</p>
      ) : filtered.length === 0 ? (
        <div className="p-6 rounded-2xl border border-dashed border-[#CBD8EC] text-center text-[13px] text-[#52698E]">
          No users found.
        </div>
      ) : (
        filtered.slice(0, limit).map((user) => (
          <div
            key={user.id}
            className="rounded-2xl bg-white border border-[#E1E8F3] fs-card-shadow p-3.5 space-y-2.5"
          >
            <div className="flex justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-[#0A2E6E] text-[14.5px] truncate">
                  {user.name}
                </p>
                <p className="text-[12px] text-[#52698E] tabular-nums">
                  +91 {user.mobile}
                </p>
              </div>
              <span
                className={`shrink-0 h-fit rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                  user.role === 'admin'
                    ? 'bg-[#EAF2FF] text-[#0B6EF3]'
                    : user.status === 'active'
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'bg-[#FEE2E2] text-[#DC2626]'
                }`}
              >
                {user.role === 'admin'
                  ? 'Admin'
                  : user.status === 'active'
                  ? 'Active'
                  : user.status === 'blocked'
                  ? 'Blocked'
                  : 'Removed'}
              </span>
            </div>
            {user.role !== 'admin' && (
              <div className="flex flex-wrap items-center gap-2">
                {user.status !== 'removed' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setEdit({ id: user.id, name: user.name })}
                    className="px-2.5 py-1.5 rounded-lg text-[12px] font-semibold bg-[#EAF2FF] text-[#0B6EF3] flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" /> Edit Name
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    setConfirm({
                      id: user.id,
                      name: user.name,
                      status: user.status === 'active' ? 'blocked' : 'active',
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg text-[12px] font-semibold bg-[#F5F8FD] text-[#0A2E6E] cursor-pointer"
                >
                  {user.status === 'active' ? 'Block' : 'Restore'}
                </button>
                {user.status !== 'removed' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setConfirm({ id: user.id, name: user.name, status: 'removed' })
                    }
                    className="px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-[#DC2626] bg-[#FEF2F2] flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove
                  </button>
                )}
              </div>
            )}
          </div>
        ))
      )}

      {!loading && filtered.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + 20)}
          className="w-full rounded-xl border border-[#DCE6F5] py-2.5 text-[13px] text-[#0B6EF3] font-bold cursor-pointer"
        >
          Load more
        </button>
      )}

      {(edit || confirm) && (
        <div className="fixed inset-0 bg-black/45 z-[80] flex items-center justify-center p-5">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-3xl bg-white p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-[#0A2E6E] text-[17px] font-extrabold">
              {edit
                ? 'Edit user name'
                : confirm?.status === 'removed'
                ? 'Remove user?'
                : confirm?.status === 'blocked'
                ? 'Block user?'
                : 'Restore access?'}
            </h3>
            {edit ? (
              <input
                aria-label="User name"
                value={edit.name}
                onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                className="w-full border border-[#CED9EA] rounded-xl p-3 text-[#0A2E6E]"
                maxLength={100}
              />
            ) : (
              <p className="text-[13px] text-[#52698E]">
                {confirm?.name}:{' '}
                {confirm?.status === 'active'
                  ? 'allow Sales app access again.'
                  : 'prevent access to the Sales app. Existing sales records are retained.'}
              </p>
            )}
            {error && (
              <p role="alert" className="text-[12.5px] text-[#DC2626]">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setEdit(null);
                  setConfirm(null);
                  setError('');
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#F5F8FD] font-semibold text-[#0A2E6E] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || Boolean(edit && edit.name.trim().length < 2)}
                onClick={() =>
                  edit
                    ? void update(edit)
                    : confirm && void update({ id: confirm.id, status: confirm.status })
                }
                className="flex-1 py-2.5 rounded-xl bg-[#0B6EF3] text-white font-bold disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Saving…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminSalesmenView({
  salesmen,
  dealers,
  callLogs,
  expenses,
  onAddSalesman,
  onOpenTargets,
  onOpenUsers,
  onNotify,
}: {
  salesmen: string[];
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
  onAddSalesman: (name: string) => void;
  onOpenTargets: () => void;
  onOpenUsers: () => void;
  onNotify: (msg: string) => void;
}) {
  const [newName, setNewName] = useState('');
  const [query, setQuery] = useState('');
  const [selectedSalesman, setSelectedSalesman] = useState<string | null>(null);

  const allSalesmen = useMemo(() => {
    const names = new Set<string>();
    for (const s of salesmen) if (s.trim()) names.add(s.trim());
    for (const d of dealers) if (d.salesmanName?.trim()) names.add(d.salesmanName.trim());
    for (const c of callLogs) if (c.salesmanName?.trim()) names.add(c.salesmanName.trim());
    return Array.from(names)
      .map((name) => {
        const dCount = dealers.filter((d) => d.salesmanName === name).length;
        const cRows = callLogs.filter((c) => c.salesmanName === name);
        const sales = cRows.reduce((s, c) => s + (Number(c.orderValuePreGst) || 0), 0);
        const expense = expenses
          .filter((e) => e.salesmanName === name)
          .reduce((s, e) => s + (Number(e.amount) || 0), 0);
        return { name, dCount, visits: cRows.length, sales, expense };
      })
      .sort((a, b) => b.sales - a.sales);
  }, [salesmen, dealers, callLogs, expenses]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim();
    if (cleaned.length < 2) return;
    onAddSalesman(cleaned);
    setNewName('');
    onNotify(`Added salesman "${cleaned}".`);
  };

  return (
    <div className="space-y-3.5">
      {selectedSalesman && <div className="space-y-2"><button type="button" onClick={() => setSelectedSalesman(null)} className="rounded-xl bg-[#EAF2FF] px-3 py-2 text-xs font-bold text-[#0B6EF3]">← All Salesmen</button><AdminSalesmanActivity salesmanName={selectedSalesman} dealers={dealers} visits={callLogs} expenses={expenses} /></div>}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onOpenUsers}
          className="px-3 py-2.5 rounded-2xl bg-[#EAF2FF] border border-[#CBE0FF] text-[#0B6EF3] text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Users className="w-4 h-4" />
          <span>Manage Users</span>
        </button>
        <button
          type="button"
          onClick={onOpenTargets}
          className="px-3 py-2.5 rounded-2xl bg-white border border-[#E1E8F3] text-[#0A2E6E] text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Target className="w-4 h-4 text-[#0B6EF3]" />
          <span>Set Targets</span>
        </button>
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Add new salesman name..."
          className="flex-1 h-10 px-3 rounded-xl bg-[#F5F8FD] border border-[#DCE6F5] text-[13.5px] text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
        />
        <button
          type="submit"
          className="h-10 px-3.5 rounded-xl bg-[#0B6EF3] text-white text-[13px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </form>

      <div className="relative">
        <Search className="w-4 h-4 text-[#52698E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter salesmen..."
          className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F5F8FD] border border-[#DCE6F5] text-[13.5px] text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
        />
      </div>

      <div className="space-y-2.5">
        {allSalesmen
          .filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()))
          .map((s) => (
            <div
              key={s.name}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedSalesman(s.name)}
              onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') setSelectedSalesman(s.name); }}
              className="p-3.5 rounded-2xl bg-white border border-[#E1E8F3] fs-card-shadow flex items-center gap-3 cursor-pointer hover:border-[#0B6EF3]"
            >
              <div className="w-10 h-10 rounded-full bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{s.name}</p>
                <p className="text-[12px] text-[#52698E] tabular-nums">
                  {s.dCount} dealers · {s.visits} visits
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[13.5px] font-extrabold text-[#0A2E6E] tabular-nums">
                  {formatINR(s.sales)}
                </p>
                <p className="text-[11px] text-[#52698E] tabular-nums">
                  Exp: {formatINR(s.expense)}
                </p>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

export function AdminTargetsView({
  salesmen,
  callLogs,
  targets,
  onSaveTargets,
  onNotify,
}: {
  salesmen: string[];
  callLogs: CallLogRecord[];
  targets: SalesTargetMap;
  onSaveTargets: (next: SalesTargetMap) => void;
  onNotify: (msg: string) => void;
}) {
  const names = useMemo(() => {
    const set = new Set<string>();
    for (const s of salesmen) if (s.trim()) set.add(s.trim());
    for (const c of callLogs) if (c.salesmanName?.trim()) set.add(c.salesmanName.trim());
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [salesmen, callLogs]);

  const [draft, setDraft] = useState<SalesTargetMap>(() => ({ ...targets }));

  const totalTarget = names.reduce((sum, name) => sum + (Number(draft[name]) || 0), 0);
  const totalAchieved = callLogs.reduce((sum, c) => sum + (Number(c.orderValuePreGst) || 0), 0);
  const overallPct =
    totalTarget > 0 ? Math.min(100, Math.round((totalAchieved / totalTarget) * 100)) : 0;

  const handleSave = () => {
    onSaveTargets(draft);
    onNotify('Sales targets saved.');
  };

  return (
    <div className="space-y-3.5">
      <div className="rounded-2xl bg-gradient-to-r from-[#064CC9] to-[#1E88F5] p-4 text-white space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[12px] text-white/80">Total Monthly Target</p>
            <p className="text-[22px] font-extrabold tabular-nums">
              {formatINR(totalTarget)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
            <Target className="w-6 h-6" />
          </div>
        </div>
        <div className="flex items-center justify-between text-[12px] text-white/90 tabular-nums">
          <span>Achieved: {formatINR(totalAchieved)}</span>
          <span className="font-bold">{overallPct}%</span>
        </div>
        <div className="h-2 rounded-full bg-white/25 overflow-hidden">
          <div
            className="h-full rounded-full bg-white"
            style={{ width: `${overallPct}%` }}
          />
        </div>
      </div>

      <div className="space-y-2.5">
        {names.map((name) => {
          const achieved = callLogs
            .filter((c) => c.salesmanName === name)
            .reduce((s, c) => s + (Number(c.orderValuePreGst) || 0), 0);
          const target = Number(draft[name]) || 0;
          const pct = target > 0 ? Math.min(100, Math.round((achieved / target) * 100)) : 0;
          return (
            <div
              key={name}
              className="p-3.5 rounded-2xl bg-white border border-[#E1E8F3] fs-card-shadow space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{name}</p>
                  <p className="text-[11.5px] text-[#52698E] tabular-nums">
                    Achieved: {formatINR(achieved)} ({pct}%)
                  </p>
                </div>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  aria-label={`Target for ${name}`}
                  value={draft[name] ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      [name]: Number(e.target.value) || 0,
                    }))
                  }
                  placeholder="₹ Target"
                  className="w-28 h-9 px-2.5 rounded-xl bg-[#F5F8FD] border border-[#CED9EA] text-right text-[13px] font-bold text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
                />
              </div>
              {target > 0 && (
                <div className="h-1.5 rounded-full bg-[#E1E8F3] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0B6EF3]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleSave}
        className="w-full h-12 rounded-2xl bg-[#0B6EF3] hover:bg-[#075CD8] text-white text-[14.5px] font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
      >
        <Save className="w-4.5 h-4.5" />
        <span>Save Sales Targets</span>
      </button>
    </div>
  );
}

export function AdminDownloadReportsView({
  dealers, callLogs, expenses, salesmen, targets, onNotify,
}: {
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
  salesmen: string[];
  targets: SalesTargetMap;
  onNotify: (msg: string) => void;
}) {
  const items: Array<{ title: string; kind: PdfKind; subtitle: string }> = [
    { title: 'Dealer Master Report', kind: 'dealers', subtitle: `${dealers.length} dealers` },
    { title: 'Visits & Orders Report', kind: 'visits', subtitle: `${callLogs.length} visits` },
    { title: 'Expenses & Travel Report', kind: 'expenses', subtitle: `${expenses.length} expenses` },
    ...ADMIN_REPORT_CATALOG.map(item => ({ title: item.title, kind: item.id, subtitle: item.subtitle })),
  ];
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-gradient-to-r from-[#064CC9] to-[#1E88F5] p-4 text-white">
        <h3 className="text-[18px] font-extrabold">Download Reports</h3>
        <p className="text-[12.5px] text-white/85 mt-0.5">Download monthly Excel or individual PDF reports</p>
      </div>
      <ExcelReportCard input={{ dealers, callLogs, expenses, salesmen, viewer: { name: 'Admin', isAdmin: true } }} />
      {items.map(item => (
        <button
          key={item.kind}
          type="button"
          onClick={() => {
            try {
              downloadAdminPdf(item.kind, { dealers, callLogs, expenses, targets });
              onNotify(`${item.title} PDF downloaded.`);
            } catch {
              onNotify('PDF download failed. Please try again.');
            }
          }}
          className="w-full p-4 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-center gap-3 text-left cursor-pointer active:scale-[0.99] transition-all"
        >
          <div className="w-11 h-11 rounded-full bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0"><Download className="w-5 h-5" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[14.5px] font-bold text-[#0A2E6E]">{item.title}</p>
            <p className="text-[12px] text-[#52698E]">{item.subtitle}</p>
          </div>
          <span className="text-xs font-bold text-[#0B6EF3]">PDF</span>
        </button>
      ))}
    </div>
  );
}

export function AdminSettingsView({
  sheetConnectedName,
  isOnline,
  syncing,
  onSyncNow,
  onOpenSheetModal,
  excelReport,
  onOpenNotifications,
  onOpenDownloadReports,
}: {
  sheetConnectedName?: string;
  isOnline: boolean;
  syncing: boolean;
  onSyncNow: () => void;
  onOpenSheetModal: () => void;
  excelReport: Omit<SalesReportInput, 'month'>;
  onOpenNotifications: () => void;
  onOpenDownloadReports: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-[#F5F8FD] border border-[#DCE6F5] p-4 flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#0B6EF3] text-white flex items-center justify-center shrink-0">
          <Settings className="w-5.5 h-5.5" />
        </div>
        <div>
          <p className="text-[15px] font-extrabold text-[#0A2E6E]">Admin Settings</p>
          <p className="text-[12px] text-[#52698E]">
            {isOnline ? 'Connected · Ready to sync' : 'Offline · Saving locally'}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenSheetModal}
        className="w-full p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-center justify-between gap-3 text-left cursor-pointer"
      >
        <span className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-[14px] font-bold text-[#0A2E6E]">
              Google Sheet Sync
            </span>
            <span className="block text-[12px] text-[#52698E] truncate">
              {sheetConnectedName || 'Not connected'}
            </span>
          </span>
        </span>
        <span className="text-[12px] font-bold text-[#0B6EF3]">Configure</span>
      </button>

      <ExcelReportCard input={excelReport} />

      <button
        type="button"
        onClick={onSyncNow}
        className="w-full p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-center gap-3 text-left cursor-pointer"
      >
        <span className="w-10 h-10 rounded-full bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
          <RefreshCw className={`w-5 h-5 ${syncing ? 'animate-spin' : ''}`} />
        </span>
        <span>
          <span className="block text-[14px] font-bold text-[#0A2E6E]">Sync Records Now</span>
          <span className="block text-[12px] text-[#52698E]">
            Refresh dealers, visits &amp; expenses
          </span>
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenNotifications}
        className="w-full p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-center gap-3 text-left cursor-pointer"
      >
        <span className="w-10 h-10 rounded-full bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
          <Bell className="w-5 h-5" />
        </span>
        <span>
          <span className="block text-[14px] font-bold text-[#0A2E6E]">Notifications</span>
          <span className="block text-[12px] text-[#52698E]">
            View pending follow-up alerts
          </span>
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenDownloadReports}
        className="w-full p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-center gap-3 text-left cursor-pointer"
      >
        <span className="w-10 h-10 rounded-full bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
          <Download className="w-5 h-5" />
        </span>
        <span>
          <span className="block text-[14px] font-bold text-[#0A2E6E]">Backup &amp; Export</span>
          <span className="block text-[12px] text-[#52698E]">
            Download PDF reports
          </span>
        </span>
      </button>
    </div>
  );
}

