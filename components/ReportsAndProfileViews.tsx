'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Calendar,
  CheckCircle2,
  ChevronRight,
  CloudCheck,
  FileSpreadsheet,
  Fuel,
  IndianRupee,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  Route,
  ShoppingCart,
  Store,
  ShieldCheck,
  Trash2,
  User,
  Utensils,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { CallLogRecord, DealerRecord, ExpenseRecord } from '@/lib/types';
import { formatINR, formatReadableDate } from '@/lib/seed-data';
import ExcelReportCard from './ExcelReportCard';
import type { SalesReportInput } from '@/lib/sales-excel';

export function ReportsView({
  dealers,
  callLogs,
  expenses,
  onSelectCall,
  onSelectExpense,
  onDeleteCall,
  onDeleteExpense,
  initialFilter = 'visits',
}: {
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
  onSelectCall: (c: CallLogRecord) => void;
  onSelectExpense: (e: ExpenseRecord) => void;
  onDeleteCall?: (id: string) => void;
  onDeleteExpense?: (id: string) => void;
  initialFilter?: 'visits' | 'expenses' | 'routes';
}) {
  const [tab, setTab] = useState<'visits' | 'expenses' | 'routes'>(initialFilter);

  const summary = useMemo(() => {
    const orderTotal = callLogs.reduce((s, c) => s + (c.orderValuePreGst || 0), 0);
    const paymentTotal = callLogs.reduce((s, c) => s + (c.paymentCollected || 0), 0);
    const expenseTotal = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const distanceTotal = expenses.reduce(
      (s, e) =>
        e.odoStartKm != null && e.odoEndKm != null && e.odoEndKm >= e.odoStartKm
          ? s + (e.odoEndKm - e.odoStartKm)
          : s,
      0
    );

    const catMap = new Map<string, number>();
    for (const e of expenses) {
      if (e.items && e.items.length > 0) {
        for (const it of e.items) {
          catMap.set(it.category, (catMap.get(it.category) || 0) + it.amount);
        }
      } else {
        const key = e.category || 'Other';
        catMap.set(key, (catMap.get(key) || 0) + e.amount);
      }
    }

    const routeMap = new Map<string, { visits: number; orders: number; value: number }>();
    for (const c of callLogs) {
      const r = c.tourRouteName || 'Unassigned Route';
      const cur = routeMap.get(r) || { visits: 0, orders: 0, value: 0 };
      cur.visits += 1;
      if (c.orderValuePreGst > 0) cur.orders += 1;
      cur.value += c.orderValuePreGst || 0;
      routeMap.set(r, cur);
    }

    return {
      orderTotal,
      paymentTotal,
      expenseTotal,
      distanceTotal,
      categories: Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]),
      routes: Array.from(routeMap.entries()).sort((a, b) => b[1].value - a[1].value),
    };
  }, [callLogs, expenses]);

  const catIcon = (name: string) => {
    if (name.includes('Travel') || name.includes('Fuel')) return Fuel;
    if (name.includes('Food')) return Utensils;
    if (name.includes('Lodging')) return BedDouble;
    return Package;
  };

  return (
    <div className="flex-1 overflow-y-auto fs-scroll px-4 pt-2 pb-28 bg-white space-y-4">
      {/* Summary Header KPIs */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#064CC9] to-[#1E88F5] text-white space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[12px] font-medium text-white/80">
              Tech Exchange Overview
            </p>
            <h2 className="text-[20px] font-bold">Reports &amp; Summary</h2>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="rounded-xl bg-white/12 px-2.5 py-2">
            <p className="text-[10.5px] text-white/80">Order Value</p>
            <p className="text-[14px] font-extrabold tabular-nums truncate">
              {formatINR(summary.orderTotal)}
            </p>
          </div>
          <div className="rounded-xl bg-white/12 px-2.5 py-2">
            <p className="text-[10.5px] text-white/80">Collected</p>
            <p className="text-[14px] font-extrabold tabular-nums truncate">
              {formatINR(summary.paymentTotal)}
            </p>
          </div>
          <div className="rounded-xl bg-white/12 px-2.5 py-2">
            <p className="text-[10.5px] text-white/80">Expense</p>
            <p className="text-[14px] font-extrabold tabular-nums truncate">
              {formatINR(summary.expenseTotal)}
            </p>
          </div>
        </div>
      </div>

      {/* Segmented Tab Filter */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EEF3FA]">
        {(
          [
            { id: 'visits', label: `Visits (${callLogs.length})` },
            { id: 'expenses', label: `Expenses (${expenses.length})` },
            { id: 'routes', label: 'Tour Plan' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`h-9 rounded-lg text-[12.5px] font-bold transition-all cursor-pointer ${
              tab === item.id
                ? 'bg-white text-[#0A2E6E] shadow-xs'
                : 'text-[#52698E] hover:text-[#0A2E6E]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'visits' && (
        <div className="space-y-2.5">
          {callLogs.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-[#CBD8EC] text-center text-[13.5px] text-[#52698E]">
              No daily visits recorded yet.
            </div>
          ) : (
            callLogs.map((call) => (
              <div
                key={call.id}
                onClick={() => onSelectCall(call)}
                className="p-3.5 rounded-2xl bg-white border border-[#DCE6F5] hover:border-[#0B6EF3]/60 fs-card-shadow cursor-pointer transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0 mt-0.5">
                      <Store className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-bold text-[#0A2E6E] truncate">
                        {call.shopName}
                      </p>
                      <p className="text-[12px] text-[#52698E] truncate">
                        {call.salesmanName} · {formatReadableDate(call.visitDate)}
                      </p>
                      <div className="mt-1.5 flex items-center flex-wrap gap-x-2 gap-y-1 text-[11.5px]">
                        <span className="font-bold text-[#15803D]">
                          {call.callOutcome || 'Logged'}
                        </span>
                        {call.tourRouteName && (
                          <span className="text-[#52698E]">
                            · {call.tourRouteName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-[13.5px] font-extrabold text-[#0A2E6E] tabular-nums">
                      {formatINR(call.orderValuePreGst)}
                    </span>
                    {onDeleteCall && (<button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCall(call.id);
                      }}
                      aria-label="Delete visit"
                      className="p-1 text-[#DC2626] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'expenses' && (
        <div className="space-y-4">
          {/* Category Breakdown */}
          {summary.categories.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-[#F8FAFD] border border-[#DCE6F5] space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-bold text-[#0A2E6E]">
                  Category-wise Summary
                </p>
                <span className="text-[12px] font-semibold text-[#15803D] tabular-nums">
                  {summary.distanceTotal} KM traveled
                </span>
              </div>
              {summary.categories.map(([cat, amt]) => {
                const Icon = catIcon(cat);
                const pct =
                  summary.expenseTotal > 0
                    ? Math.round((amt / summary.expenseTotal) * 100)
                    : 0;
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="flex items-center gap-1.5 font-semibold text-[#0A2E6E]">
                        <Icon className="w-3.5 h-3.5 text-[#0B6EF3]" />
                        {cat}
                      </span>
                      <span className="font-bold text-[#0A2E6E] tabular-nums">
                        {formatINR(amt)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E1E8F3] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0B6EF3]"
                        style={{ width: `${Math.max(6, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Expense History List */}
          <div className="space-y-2.5">
            {expenses.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-[#CBD8EC] text-center text-[13.5px] text-[#52698E]">
                No expense reports logged yet.
              </div>
            ) : (
              expenses.map((exp) => (
                <div
                  key={exp.id}
                  onClick={() => onSelectExpense(exp)}
                  className="p-3.5 rounded-2xl bg-white border border-[#DCE6F5] hover:border-[#0B6EF3]/60 fs-card-shadow cursor-pointer transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0 mt-0.5">
                        <IndianRupee className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-bold text-[#0A2E6E] truncate">
                          {exp.salesmanName}
                        </p>
                        <p className="text-[12px] text-[#52698E]">
                          {exp.category || 'Expense'} ·{' '}
                          {formatReadableDate(exp.expenseDate)}
                        </p>
                        {exp.remarks && (
                          <p className="text-[12px] text-[#3B5680] mt-1 line-clamp-1">
                            {exp.remarks}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[14px] font-extrabold text-[#0A2E6E] tabular-nums">
                        {formatINR(exp.amount)}
                      </span>
                      {onDeleteExpense && (<button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteExpense(exp.id);
                        }}
                        aria-label="Delete expense"
                        className="p-1 text-[#DC2626] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'routes' && (
        <div className="space-y-2.5">
          {summary.routes.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-[#CBD8EC] text-center text-[13.5px] text-[#52698E]">
              No active tour routes yet.
            </div>
          ) : (
            summary.routes.map(([route, data]) => (
              <div
                key={route}
                className="p-3.5 rounded-2xl bg-white border border-[#DCE6F5] flex items-center gap-3 fs-card-shadow"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
                  <Route className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-bold text-[#0A2E6E] truncate">
                    {route}
                  </p>
                  <p className="text-[12px] text-[#52698E] tabular-nums">
                    {data.visits} visits · {data.orders} orders
                  </p>
                </div>
                <span className="text-[14px] font-extrabold text-[#0A2E6E] tabular-nums">
                  {formatINR(data.value)}
                </span>
              </div>
            ))
          )}
          <div className="p-3.5 rounded-2xl bg-[#F5F8FD] border border-[#DCE6F5] flex items-center gap-3">
            <MapPin className="w-5 h-5 text-[#0B6EF3] shrink-0" />
            <p className="text-[12.5px] text-[#3B5680]">
              {dealers.length} total dealers registered across cities.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProfileView({
  dealersCount,
  visitsCount,
  expensesCount,
  userName,
  userMobile,
  isAdmin,
  onOpenAdmin,
  googleUserEmail,
  sheetConnectedName,
  isOnline,
  syncing,
  onSyncNow,
  onOpenSheetModal,
  excelReport,
  onOpenExpense,
  onOpenDealerForm,
  onLogout,
}: {
  dealersCount: number;
  visitsCount: number;
  expensesCount: number;
  userName?: string;
  userMobile?: string;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  googleUserEmail?: string | null;
  sheetConnectedName?: string;
  isOnline: boolean;
  syncing: boolean;
  onSyncNow: () => void;
  onOpenSheetModal: () => void;
  excelReport: Omit<SalesReportInput, 'month'>;
  onOpenExpense: () => void;
  onOpenDealerForm: () => void;
  onLogout?: () => void;
}) {
  return (
    <div className="flex-1 overflow-y-auto fs-scroll px-4 pt-2 pb-28 bg-white space-y-4">
      {/* Executive Card */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#064CC9] to-[#1E88F5] text-white flex items-center gap-3.5 shadow-sm">
        <div className="w-13 h-13 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
          <User className="w-7 h-7" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-bold truncate">
            {userName || 'Tech Exchange Executive'}{isAdmin ? ' · Admin' : ''}
          </h2>
          <p className="text-[12.5px] text-white/85 truncate tabular-nums">
            {userMobile ? `+91 ${userMobile}` : googleUserEmail || 'Local workspace active'}
          </p>
        </div>
      </div>

      {isAdmin && onOpenAdmin && <button type="button" onClick={onOpenAdmin} className="w-full p-3 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] text-sm font-bold flex items-center gap-2"><ShieldCheck className="w-5 h-5" /> Admin Dashboard &amp; Users <ChevronRight className="w-4 h-4 ml-auto" /></button>}
      {/* Quick Counts */}
      <div className="grid grid-cols-3 gap-2">
        <div className="p-3 rounded-2xl bg-[#F5F8FD] border border-[#DCE6F5] text-center">
          <p className="text-[19px] font-extrabold text-[#0A2E6E] tabular-nums">
            {dealersCount}
          </p>
          <p className="text-[11px] font-semibold text-[#52698E]">Dealers</p>
        </div>
        <div className="p-3 rounded-2xl bg-[#F5F8FD] border border-[#DCE6F5] text-center">
          <p className="text-[19px] font-extrabold text-[#0A2E6E] tabular-nums">
            {visitsCount}
          </p>
          <p className="text-[11px] font-semibold text-[#52698E]">Visits</p>
        </div>
        <div className="p-3 rounded-2xl bg-[#F5F8FD] border border-[#DCE6F5] text-center">
          <p className="text-[19px] font-extrabold text-[#0A2E6E] tabular-nums">
            {expensesCount}
          </p>
          <p className="text-[11px] font-semibold text-[#52698E]">Expenses</p>
        </div>
      </div>

      {/* Offline Mode / Draft Saved Card matching Image 1 bottom-right */}
      <div className="p-3.5 rounded-2xl bg-[#EAF2FF] border border-[#CFE0FF] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-white text-[#0B6EF3] flex items-center justify-center shrink-0">
            {isOnline ? (
              <CloudCheck className="w-5 h-5" />
            ) : (
              <WifiOff className="w-5 h-5 text-[#D97706]" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold text-[#0A2E6E]">
              {isOnline ? 'Online · Auto Sync Active' : 'Offline Mode (Draft Save)'}
            </p>
            <p className="text-[11.5px] text-[#476088] leading-snug">
              Drafts are saved on device and sync when connected.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Saved
        </span>
      </div>

      {/* Integrations & Actions */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onOpenSheetModal}
          className="w-full p-3.5 rounded-2xl bg-white border border-[#DCE6F5] hover:border-[#0B6EF3]/60 flex items-center gap-3 text-left cursor-pointer transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold text-[#0A2E6E]">
              Google Sheet Sync
            </p>
            <p className="text-[12px] text-[#52698E] truncate">
              {sheetConnectedName ? `Connected: ${sheetConnectedName}` : 'Connect spreadsheet or Apps Script'}
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-[#52698E]" />
        </button>

        <ExcelReportCard input={excelReport} />

        <button
          type="button"
          onClick={onSyncNow}
          className="w-full p-3.5 rounded-2xl bg-white border border-[#DCE6F5] hover:border-[#0B6EF3]/60 flex items-center gap-3 text-left cursor-pointer transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
            <RefreshCw className={`w-5 h-5 ${syncing ? 'animate-spin' : ''}`} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold text-[#0A2E6E]">
              Sync Records Now
            </p>
            <p className="text-[12px] text-[#52698E]">
              Refresh dealers, visits, and expenses
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-[#52698E]" />
        </button>

        <button
          type="button"
          onClick={onOpenDealerForm}
          className="w-full p-3.5 rounded-2xl bg-white border border-[#DCE6F5] hover:border-[#0B6EF3]/60 flex items-center gap-3 text-left cursor-pointer transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-[#EEF3FA] text-[#0A2E6E] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold text-[#0A2E6E]">
              Add New Dealer
            </p>
            <p className="text-[12px] text-[#52698E]">
              Open Dealer Master Form
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-[#52698E]" />
        </button>

        <button
          type="button"
          onClick={onOpenExpense}
          className="w-full p-3.5 rounded-2xl bg-white border border-[#DCE6F5] hover:border-[#0B6EF3]/60 flex items-center gap-3 text-left cursor-pointer transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-bold text-[#0A2E6E]">
              New Expense Report
            </p>
            <p className="text-[12px] text-[#52698E]">
              Launch 4-step Expense &amp; Tour Wizard
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-[#52698E]" />
        </button>
      </div>

      {/* Smart Features Reference Card matching Image 1 bottom-left */}
      <div className="p-3.5 rounded-2xl bg-[#F8FAFD] border border-[#DCE6F5] space-y-2">
        <p className="text-[13px] font-bold text-[#0A2E6E] flex items-center gap-1.5">
          <ShoppingCart className="w-4 h-4 text-[#0B6EF3]" />
          <span>Smart Auto Actions</span>
        </p>
        <div className="space-y-1.5 text-[12px] text-[#3B5680]">
          <div className="flex justify-between gap-2">
            <span className="font-semibold text-[#0A2E6E]">Salesman Select</span>
            <span className="text-right">Auto-fills Tour Route &amp; State</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold text-[#0A2E6E]">Shop Select</span>
            <span className="text-right">Auto-fills City, Tier &amp; GPS</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold text-[#0A2E6E]">Odometer KM</span>
            <span className="text-right">Auto-calculates Distance</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-semibold text-[#0A2E6E]">Multiple Expenses</span>
            <span className="text-right">Auto-sums Total Expense</span>
          </div>
        </div>
      </div>

      {onLogout && (
        <button
          type="button"
          onClick={onLogout}
          className="w-full h-[46px] rounded-2xl bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-[14px] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <LogOut className="w-4.5 h-4.5" />
          <span>Logout</span>
        </button>
      )}

      <p className="text-center text-[11.5px] text-[#7A8FA8] flex items-center justify-center gap-1.5">
        <Calendar className="w-3.5 h-3.5" />
        <span>Tech Exchange · Indore Bhopal</span>
      </p>
    </div>
  );
}

