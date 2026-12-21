'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Calendar,
  Car,
  ChevronRight,
  CreditCard,
  Download,
  Fuel,
  IndianRupee,
  Map as MapIcon,
  MapPin,
  Package,
  Search,
  ShoppingCart,
  Store,
  Trash2,
  TrendingUp,
  Trophy,
  Tv,
  UserPlus,
  Utensils,
  Wallet,
} from 'lucide-react';
import {
  AdminSection,
  CallLogRecord,
  DealerRecord,
  ExpenseRecord,
} from '@/lib/types';
import { formatINR, formatReadableDate } from '@/lib/seed-data';
import { downloadAdminPdf } from '@/lib/admin-pdf';
import { getFollowUpStatus, hasFollowUp, isPendingFollowUp } from '@/lib/follow-ups';

export interface SalesTargetMap {
  [salesmanName: string]: number;
}

export type AdminReportKind =
  | 'sales-overview'
  | 'state-performance'
  | 'salesman-performance'
  | 'daily-visit'
  | 'new-dealer'
  | 'live-demo'
  | 'order-report'
  | 'collection-report'
  | 'expense-report'
  | 'travel-distance'
  | 'followup-report';

export const ADMIN_REPORT_CATALOG: Array<{
  id: AdminReportKind;
  title: string;
  subtitle: string;
  icon: typeof BarChart3;
  group: 'Performance' | 'Field Activity' | 'Finance & Travel';
}> = [
  {
    id: 'sales-overview',
    title: 'Sales Overview',
    subtitle: 'Revenue, collections, orders & expenses summary',
    icon: BarChart3,
    group: 'Performance',
  },
  {
    id: 'state-performance',
    title: 'State-wise Performance',
    subtitle: 'Dealers, visits & sales by state code',
    icon: MapIcon,
    group: 'Performance',
  },
  {
    id: 'salesman-performance',
    title: 'Salesman Performance',
    subtitle: 'Leaderboard, orders & target achievement',
    icon: Trophy,
    group: 'Performance',
  },
  {
    id: 'daily-visit',
    title: 'Daily Visit Report',
    subtitle: 'Completed and planned dealer visits',
    icon: MapPin,
    group: 'Field Activity',
  },
  {
    id: 'new-dealer',
    title: 'New Dealer Report',
    subtitle: 'Recently added shops & dealer directory',
    icon: UserPlus,
    group: 'Field Activity',
  },
  {
    id: 'live-demo',
    title: 'Live Demo Report',
    subtitle: 'Demo coverage & order conversion rate',
    icon: Tv,
    group: 'Field Activity',
  },
  {
    id: 'followup-report',
    title: 'Follow-up Report',
    subtitle: 'Upcoming calls, hot leads & pending actions',
    icon: Calendar,
    group: 'Field Activity',
  },
  {
    id: 'order-report',
    title: 'Order Report',
    subtitle: 'Order values, items & dispatch status',
    icon: ShoppingCart,
    group: 'Finance & Travel',
  },
  {
    id: 'collection-report',
    title: 'Collection Report',
    subtitle: 'Payments received & pending balances',
    icon: Wallet,
    group: 'Finance & Travel',
  },
  {
    id: 'expense-report',
    title: 'Expense Report',
    subtitle: 'Category breakdown & claim records',
    icon: CreditCard,
    group: 'Finance & Travel',
  },
  {
    id: 'travel-distance',
    title: 'Travel & Distance Report',
    subtitle: 'Odometer KM, fuel spend & cost per KM',
    icon: Car,
    group: 'Finance & Travel',
  },
];

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: unknown[][]
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportDealersCsv(dealers: DealerRecord[]) {
  downloadCsv(
    `dealers-report-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      'Dealer ID',
      'Shop Name',
      'Contact Person',
      'Phone',
      'City',
      'State',
      'Salesman',
      'Category',
      'Tier',
      'Opening Outstanding',
      'GSTIN',
      'Last Visit Date',
    ],
    dealers.map((d) => [
      d.dealerId,
      d.shopName,
      d.contactPerson,
      d.contactPhone,
      d.cityDistrict,
      d.stateCode,
      d.salesmanName,
      d.buyerCategory,
      d.dealerTier,
      d.openingOutstanding,
      d.gstin,
      d.lastVisitDate,
    ])
  );
}

export function exportVisitsCsv(callLogs: CallLogRecord[]) {
  downloadCsv(
    `visits-orders-report-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      'Call ID',
      'Visit Date',
      'Shop Name',
      'Salesman',
      'City',
      'State',
      'Route',
      'Status',
      'Live Demo',
      'Outcome',
      'Order Value',
      'Payment Collected',
      'Payment Mode',
      'Dispatch',
      'Follow-up Date',
      'Next Action',
      'Follow-up Status',
    ],
    callLogs.map((c) => [
      c.callId,
      c.visitDate,
      c.shopName,
      c.salesmanName,
      c.cityDistrict,
      c.stateCode || '',
      c.tourRouteName,
      c.visitStatus || 'completed',
      c.liveDemoShown,
      c.callOutcome,
      c.orderValuePreGst,
      c.paymentCollected,
      c.paymentMode,
      c.dispatchSent || '',
      c.followUpDate,
      c.nextAction,
      getFollowUpStatus(c),
    ])
  );
}

export function exportExpensesCsv(expenses: ExpenseRecord[]) {
  downloadCsv(
    `expenses-travel-report-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      'Expense ID',
      'Date',
      'Salesman',
      'Category',
      'Amount',
      'Fuel Expense',
      'Hotel/Food',
      'Odo Start KM',
      'Odo End KM',
      'Distance KM',
      'Route',
      'State',
      'Remarks',
    ],
    expenses.map((e) => {
      const dist =
        e.odoStartKm != null && e.odoEndKm != null && e.odoEndKm >= e.odoStartKm
          ? e.odoEndKm - e.odoStartKm
          : 0;
      return [
        e.expenseId,
        e.expenseDate,
        e.salesmanName,
        e.category,
        e.amount,
        e.fuelExpense || 0,
        e.hotelFoodExpense || 0,
        e.odoStartKm ?? '',
        e.odoEndKm ?? '',
        dist,
        e.tourRouteName || '',
        e.stateCode || '',
        e.remarks,
      ];
    })
  );
}

export function AdminReportsHub({
  dealers,
  callLogs,
  expenses,
  onOpenSection,
}: {
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
  onOpenSection: (section: AdminSection) => void;
}) {
  const totalSales = callLogs.reduce((s, c) => s + (Number(c.orderValuePreGst) || 0), 0);
  const totalExpenses = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const groups: Array<'Performance' | 'Field Activity' | 'Finance & Travel'> = [
    'Performance',
    'Field Activity',
    'Finance & Travel',
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-[#064CC9] via-[#0B6EF3] to-[#1E88F5] p-4 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[12px] font-medium text-white/80">Analytics Center</p>
            <h2 className="text-[20px] font-extrabold leading-tight">
              All Admin Reports
            </h2>
            <p className="text-[12px] text-white/85 mt-1 tabular-nums">
              {dealers.length} dealers · {callLogs.length} visits · {expenses.length} expenses
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          <div className="rounded-xl bg-white/15 px-3 py-2">
            <p className="text-[11px] text-white/80">Total Sales</p>
            <p className="text-[15px] font-extrabold tabular-nums truncate">
              {formatINR(totalSales)}
            </p>
          </div>
          <div className="rounded-xl bg-white/15 px-3 py-2">
            <p className="text-[11px] text-white/80">Total Expenses</p>
            <p className="text-[15px] font-extrabold tabular-nums truncate">
              {formatINR(totalExpenses)}
            </p>
          </div>
        </div>
      </div>

      {groups.map((group) => (
        <div key={group} className="space-y-2">
          <h3 className="text-[12.5px] font-bold uppercase tracking-wider text-[#52698E] px-1">
            {group}
          </h3>
          <div className="space-y-2">
            {ADMIN_REPORT_CATALOG.filter((item) => item.group === group).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenSection(item.id)}
                  className="w-full px-3.5 py-3 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 hover:bg-[#F8FBFF] fs-card-shadow flex items-center gap-3 text-left transition-all cursor-pointer active:scale-[0.99]"
                >
                  <div className="w-10 h-10 rounded-full bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 stroke-[2.1]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-[#0A2E6E] truncate">
                      {item.title}
                    </p>
                    <p className="text-[12px] text-[#52698E] truncate">
                      {item.subtitle}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#0A2E6E]/60 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={() => onOpenSection('download-reports')}
        className="w-full h-12 rounded-2xl bg-[#EAF2FF] border border-[#CBE0FF] text-[#0B6EF3] text-[14px] font-bold flex items-center justify-center gap-2 hover:bg-[#DCEAFF] cursor-pointer transition-colors"
      >
        <Download className="w-4.5 h-4.5" />
        <span>Download PDF Reports</span>
      </button>
    </div>
  );
}

function KpiMiniGrid({
  items,
}: {
  items: Array<{ label: string; value: string; icon: typeof Store }>;
}) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl bg-white border border-[#E1E8F3] fs-card-shadow"
          >
            <div className="w-9 h-9 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
              <Icon className="w-4.5 h-4.5 stroke-[2.2]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-[#475E82] truncate">
                {item.label}
              </p>
              <p className="text-[15px] font-extrabold text-[#0A2E6E] tabular-nums truncate">
                {item.value}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="p-8 rounded-2xl border border-dashed border-[#CBD8EC] text-center text-[13.5px] text-[#52698E]">
      {message}
    </div>
  );
}

function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative">
      <Search className="w-4 h-4 text-[#52698E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F5F8FD] border border-[#DCE6F5] text-[13.5px] text-[#0A2E6E] placeholder:text-[#7A8FA8] focus:outline-none focus:border-[#0B6EF3]"
      />
    </div>
  );
}

export function AdminReportView({
  kind,
  dealers,
  callLogs,
  expenses,
  targets,
  onSelectDealer,
  onSelectCall,
  onSelectFollowUp,
  onSelectExpense,
  onDeleteCall,
  onDeleteExpense,
  onNotify,
}: {
  kind: AdminReportKind;
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
  targets: SalesTargetMap;
  onSelectDealer: (d: DealerRecord) => void;
  onSelectCall: (c: CallLogRecord) => void;
  onSelectFollowUp: (c: CallLogRecord) => void;
  onSelectExpense: (e: ExpenseRecord) => void;
  onDeleteCall?: (id: string) => void;
  onDeleteExpense?: (id: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [demoFilter, setDemoFilter] = useState<'all' | 'yes' | 'no'>('all');

  const q = query.trim().toLowerCase();

  const metrics = useMemo(() => {
    const totalSales = callLogs.reduce((s, c) => s + (Number(c.orderValuePreGst) || 0), 0);
    const totalCollected = callLogs.reduce((s, c) => s + (Number(c.paymentCollected) || 0), 0);
    const totalExpenses = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const orderRows = callLogs.filter(
      (c) => (Number(c.orderValuePreGst) || 0) > 0 || c.callOutcome === 'Order Booked'
    );
    const totalKm = expenses.reduce((s, e) => {
      if (e.odoStartKm != null && e.odoEndKm != null && e.odoEndKm >= e.odoStartKm) {
        return s + (e.odoEndKm - e.odoStartKm);
      }
      return s;
    }, 0);
    const fuelTotal = expenses.reduce(
      (s, e) =>
        s +
        (Number(e.fuelExpense) ||
          (e.category === 'Travel / Fuel' ? Number(e.amount) || 0 : 0)),
      0
    );
    const demoYes = callLogs.filter((c) => c.liveDemoShown === 'Yes');
    const demoConverted = demoYes.filter(
      (c) => c.callOutcome === 'Order Booked' || (Number(c.orderValuePreGst) || 0) > 0
    );
    const followUps = callLogs
      .filter(hasFollowUp)
      .sort((a, b) => (a.followUpDate || '9999').localeCompare(b.followUpDate || '9999'));

    // State-wise aggregation
    const stateMap = new Map<
      string,
      { dealers: number; visits: number; orders: number; sales: number; collected: number; expenses: number }
    >();
    const ensureState = (code: string) => {
      const k = (code || 'Other').toUpperCase();
      let entry = stateMap.get(k);
      if (!entry) {
        entry = { dealers: 0, visits: 0, orders: 0, sales: 0, collected: 0, expenses: 0 };
        stateMap.set(k, entry);
      }
      return entry;
    };
    for (const d of dealers) ensureState(d.stateCode).dealers += 1;
    for (const c of callLogs) {
      const st = ensureState(c.stateCode || '');
      st.visits += 1;
      if ((Number(c.orderValuePreGst) || 0) > 0 || c.callOutcome === 'Order Booked') st.orders += 1;
      st.sales += Number(c.orderValuePreGst) || 0;
      st.collected += Number(c.paymentCollected) || 0;
    }
    for (const e of expenses) {
      ensureState(e.stateCode || '').expenses += Number(e.amount) || 0;
    }

    // Salesman aggregation
    const salesmanMap = new Map<
      string,
      { dealers: number; visits: number; orders: number; sales: number; collected: number; expenses: number; km: number }
    >();
    const ensureSm = (name: string) => {
      const k = name.trim() || 'Unassigned';
      let entry = salesmanMap.get(k);
      if (!entry) {
        entry = { dealers: 0, visits: 0, orders: 0, sales: 0, collected: 0, expenses: 0, km: 0 };
        salesmanMap.set(k, entry);
      }
      return entry;
    };
    for (const d of dealers) ensureSm(d.salesmanName).dealers += 1;
    for (const c of callLogs) {
      const sm = ensureSm(c.salesmanName);
      sm.visits += 1;
      if ((Number(c.orderValuePreGst) || 0) > 0 || c.callOutcome === 'Order Booked') sm.orders += 1;
      sm.sales += Number(c.orderValuePreGst) || 0;
      sm.collected += Number(c.paymentCollected) || 0;
    }
    for (const e of expenses) {
      const sm = ensureSm(e.salesmanName);
      sm.expenses += Number(e.amount) || 0;
      if (e.odoStartKm != null && e.odoEndKm != null && e.odoEndKm >= e.odoStartKm) {
        sm.km += e.odoEndKm - e.odoStartKm;
      }
    }

    // Payment mode breakdown
    const paymentModeMap = new Map<string, number>();
    for (const c of callLogs) {
      const amt = Number(c.paymentCollected) || 0;
      if (amt > 0) {
        const mode = c.paymentMode || 'Unspecified';
        paymentModeMap.set(mode, (paymentModeMap.get(mode) || 0) + amt);
      }
    }

    // Expense category breakdown
    const catMap = new Map<string, number>();
    for (const e of expenses) {
      if (e.items && e.items.length > 0) {
        for (const it of e.items) {
          catMap.set(it.category, (catMap.get(it.category) || 0) + (Number(it.amount) || 0));
        }
      } else {
        const cat = e.category || 'Other';
        catMap.set(cat, (catMap.get(cat) || 0) + (Number(e.amount) || 0));
      }
    }

    // Monthly sales breakdown
    const monthMap = new Map<string, number>();
    for (const c of callLogs) {
      const key = (c.visitDate || '').slice(0, 7) || 'Unknown';
      monthMap.set(key, (monthMap.get(key) || 0) + (Number(c.orderValuePreGst) || 0));
    }

    return {
      totalSales,
      totalCollected,
      pendingBalance: Math.max(0, totalSales - totalCollected),
      totalExpenses,
      orderRows,
      totalKm,
      fuelTotal,
      demoYes,
      demoConverted,
      followUps,
      states: Array.from(stateMap.entries()).sort((a, b) => b[1].sales - a[1].sales),
      salesmenStats: Array.from(salesmanMap.entries()).sort((a, b) => b[1].sales - a[1].sales),
      paymentModes: Array.from(paymentModeMap.entries()).sort((a, b) => b[1] - a[1]),
      categories: Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]),
      months: Array.from(monthMap.entries()).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 6),
    };
  }, [dealers, callLogs, expenses]);

  const handleExportCurrent = () => {
    try {
      downloadAdminPdf(kind, { dealers, callLogs, expenses, targets });
      onNotify('Report exported as PDF.');
    } catch {
      onNotify('PDF download failed. Please try again.');
    }
  };

  const catIcon = (name: string) => {
    if (name.includes('Travel') || name.includes('Fuel')) return Fuel;
    if (name.includes('Food')) return Utensils;
    if (name.includes('Lodging')) return BedDouble;
    return Package;
  };

  return (
    <div className="space-y-3.5">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleExportCurrent}
          className="px-3 py-1.5 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] text-[#0B6EF3] text-[12px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export PDF</span>
        </button>
      </div>

      {kind === 'sales-overview' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Total Sales', value: formatINR(metrics.totalSales), icon: TrendingUp },
              { label: 'Collected', value: formatINR(metrics.totalCollected), icon: Wallet },
              { label: 'Pending Balance', value: formatINR(metrics.pendingBalance), icon: IndianRupee },
              { label: 'Expense Ratio', value: metrics.totalSales > 0 ? `${Math.round((metrics.totalExpenses / metrics.totalSales) * 100)}%` : '0%', icon: CreditCard },
            ]}
          />

          <div className="p-3.5 rounded-2xl bg-[#F8FAFD] border border-[#DCE6F5] space-y-2.5">
            <h3 className="text-[13.5px] font-bold text-[#0A2E6E]">Monthly Sales Breakdown</h3>
            {metrics.months.length === 0 ? (
              <p className="text-[12.5px] text-[#52698E]">No monthly sales data yet.</p>
            ) : (
              metrics.months.map(([month, amt]) => {
                const max = Math.max(...metrics.months.map((m) => m[1]), 1);
                return (
                  <div key={month} className="space-y-1">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-semibold text-[#0A2E6E]">{month}</span>
                      <span className="font-bold text-[#0A2E6E] tabular-nums">{formatINR(amt)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E1E8F3] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0B6EF3]"
                        style={{ width: `${Math.max(4, Math.round((amt / max) * 100))}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-[14px] font-bold text-[#0A2E6E] px-0.5">Top Orders</h3>
            {metrics.orderRows
              .slice()
              .sort((a, b) => (b.orderValuePreGst || 0) - (a.orderValuePreGst || 0))
              .slice(0, 6)
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCall(c)}
                  className="w-full p-3 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-bold text-[#0A2E6E] truncate">{c.shopName}</p>
                    <p className="text-[11.5px] text-[#52698E] truncate">
                      {c.salesmanName} · {formatReadableDate(c.visitDate)}
                    </p>
                  </div>
                  <span className="text-[13.5px] font-extrabold text-[#0B6EF3] tabular-nums shrink-0">
                    {formatINR(c.orderValuePreGst)}
                  </span>
                </button>
              ))}
          </div>
        </>
      )}

      {kind === 'state-performance' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Active States', value: String(metrics.states.length), icon: MapIcon },
              { label: 'Total Dealers', value: String(dealers.length), icon: Store },
              { label: 'Total Sales', value: formatINR(metrics.totalSales), icon: IndianRupee },
              { label: 'Total Expenses', value: formatINR(metrics.totalExpenses), icon: CreditCard },
            ]}
          />
          <div className="space-y-2.5">
            {metrics.states.length === 0 ? (
              <EmptyState message="No state records found." />
            ) : (
              metrics.states.map(([state, data]) => {
                const pct = metrics.totalSales > 0 ? Math.round((data.sales / metrics.totalSales) * 100) : 0;
                return (
                  <div
                    key={state}
                    className="p-3.5 rounded-2xl bg-white border border-[#E1E8F3] fs-card-shadow space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] font-extrabold text-[12px] flex items-center justify-center">
                          {state.slice(0, 3)}
                        </div>
                        <div>
                          <p className="text-[14px] font-bold text-[#0A2E6E]">{state}</p>
                          <p className="text-[11.5px] text-[#52698E] tabular-nums">
                            {data.dealers} dealers · {data.visits} visits · {data.orders} orders
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[14px] font-extrabold text-[#0A2E6E] tabular-nums">
                          {formatINR(data.sales)}
                        </p>
                        <p className="text-[11px] font-semibold text-[#0B6EF3] tabular-nums">
                          {pct}% share
                        </p>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-[#E1E8F3] overflow-hidden">
                      <div className="h-full rounded-full bg-[#0B6EF3]" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[11.5px] text-[#52698E] tabular-nums">
                      <span>Collected: <strong className="text-[#15803D]">{formatINR(data.collected)}</strong></span>
                      <span>Expense: <strong className="text-[#0A2E6E]">{formatINR(data.expenses)}</strong></span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {kind === 'salesman-performance' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Active Team', value: String(metrics.salesmenStats.length), icon: Trophy },
              { label: 'Total Visits', value: String(callLogs.length), icon: MapPin },
              { label: 'Total Orders', value: String(metrics.orderRows.length), icon: ShoppingCart },
              { label: 'Total Sales', value: formatINR(metrics.totalSales), icon: IndianRupee },
            ]}
          />
          <SearchBox value={query} onChange={setQuery} placeholder="Search salesman..." />
          <div className="space-y-2.5">
            {metrics.salesmenStats
              .filter(([name]) => name.toLowerCase().includes(q))
              .map(([name, data], idx) => {
                const target = targets[name] || 0;
                const achievedPct = target > 0 ? Math.min(100, Math.round((data.sales / target) * 100)) : 0;
                return (
                  <div
                    key={name}
                    className="p-3.5 rounded-2xl bg-white border border-[#E1E8F3] fs-card-shadow space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[#EAF2FF] text-[#0B6EF3] font-extrabold text-[12.5px] flex items-center justify-center shrink-0 tabular-nums">
                          #{idx + 1}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{name}</p>
                          <p className="text-[11.5px] text-[#52698E] tabular-nums">
                            {data.dealers} dealers · {data.visits} visits · {data.orders} orders
                          </p>
                        </div>
                      </div>
                      <p className="text-[14px] font-extrabold text-[#0A2E6E] tabular-nums shrink-0">
                        {formatINR(data.sales)}
                      </p>
                    </div>
                    {target > 0 && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-[#52698E] tabular-nums">
                          <span>Target: {formatINR(target)}</span>
                          <span className="font-bold text-[#0B6EF3]">{achievedPct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#E1E8F3] overflow-hidden">
                          <div className="h-full rounded-full bg-[#0B6EF3]" style={{ width: `${achievedPct}%` }} />
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[11.5px] text-[#52698E] tabular-nums">
                      <span>Collected: <strong className="text-[#15803D]">{formatINR(data.collected)}</strong></span>
                      <span>Expense: <strong className="text-[#0A2E6E]">{formatINR(data.expenses)}</strong></span>
                    </div>
                  </div>
                );
              })}
          </div>
        </>
      )}

      {kind === 'daily-visit' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Total Visits', value: String(callLogs.length), icon: MapPin },
              { label: 'Completed', value: String(callLogs.filter((c) => c.visitStatus !== 'planned').length), icon: Store },
              { label: 'Planned', value: String(callLogs.filter((c) => c.visitStatus === 'planned').length), icon: Calendar },
              { label: 'Verified GPS', value: String(callLogs.filter((c) => Boolean(c.gpsLocation || c.shopPhoto)).length), icon: MapIcon },
            ]}
          />
          <SearchBox value={query} onChange={setQuery} placeholder="Search shop, salesman or city..." />
          <div className="space-y-2.5">
            {callLogs
              .filter((c) =>
                `${c.shopName} ${c.salesmanName} ${c.cityDistrict} ${c.tourRouteName}`
                  .toLowerCase()
                  .includes(q)
              )
              .map((c) => (
                <div
                  key={c.id}
                  onClick={() => onSelectCall(c)}
                  className="p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow cursor-pointer flex items-start justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{c.shopName}</p>
                    <p className="text-[12px] text-[#52698E] truncate">
                      {c.salesmanName} · {formatReadableDate(c.visitDate)}
                    </p>
                    <p className="text-[11.5px] font-semibold text-[#0B6EF3] mt-1">
                      {c.callOutcome || (c.visitStatus === 'planned' ? 'Planned Visit' : 'Visited')}
                      {c.cityDistrict ? ` · ${c.cityDistrict}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-[13.5px] font-extrabold text-[#0A2E6E] tabular-nums">
                      {formatINR(c.orderValuePreGst)}
                    </span>
                    {onDeleteCall && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCall(c.id);
                        }}
                        aria-label="Delete visit"
                        className="p-1 text-[#DC2626] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </>
      )}

      {kind === 'new-dealer' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Total Dealers', value: String(dealers.length), icon: Store },
              { label: 'Tier A', value: String(dealers.filter((d) => d.dealerTier.startsWith('A')).length), icon: Trophy },
              { label: 'States Covered', value: String(metrics.states.length), icon: MapIcon },
              { label: 'With GSTIN', value: String(dealers.filter((d) => Boolean(d.gstin)).length), icon: UserPlus },
            ]}
          />
          <SearchBox value={query} onChange={setQuery} placeholder="Search dealer, city or salesman..." />
          <div className="space-y-2.5">
            {dealers
              .slice()
              .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
              .filter((d) =>
                `${d.shopName} ${d.contactPerson} ${d.cityDistrict} ${d.salesmanName} ${d.stateCode}`
                  .toLowerCase()
                  .includes(q)
              )
              .map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDealer(d)}
                  className="w-full p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{d.shopName}</p>
                    <p className="text-[12px] text-[#52698E] truncate">
                      {d.cityDistrict || 'City N/A'} {d.stateCode ? `(${d.stateCode})` : ''} · {d.salesmanName || 'Unassigned'}
                    </p>
                    <p className="text-[11px] font-semibold text-[#0B6EF3] mt-0.5">
                      {d.dealerTier || d.buyerCategory || 'Dealer'} · {d.contactPhone || 'No phone'}
                    </p>
                  </div>
                  <ChevronRight className="w-4.5 h-4.5 text-[#52698E] shrink-0" />
                </button>
              ))}
          </div>
        </>
      )}

      {kind === 'live-demo' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Demos Shown', value: String(metrics.demoYes.length), icon: Tv },
              { label: 'Not Shown', value: String(callLogs.filter((c) => c.liveDemoShown !== 'Yes').length), icon: Store },
              { label: 'Orders Converted', value: String(metrics.demoConverted.length), icon: ShoppingCart },
              {
                label: 'Conversion Rate',
                value: metrics.demoYes.length > 0 ? `${Math.round((metrics.demoConverted.length / metrics.demoYes.length) * 100)}%` : '0%',
                icon: TrendingUp,
              },
            ]}
          />
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#EEF3FA]">
            {(['all', 'yes', 'no'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setDemoFilter(f)}
                className={`h-8 rounded-lg text-[12px] font-bold cursor-pointer ${
                  demoFilter === f ? 'bg-white text-[#0A2E6E] shadow-xs' : 'text-[#52698E]'
                }`}
              >
                {f === 'all' ? 'All Visits' : f === 'yes' ? 'Demo Yes' : 'No Demo'}
              </button>
            ))}
          </div>
          <div className="space-y-2.5">
            {callLogs
              .filter((c) =>
                demoFilter === 'all'
                  ? true
                  : demoFilter === 'yes'
                  ? c.liveDemoShown === 'Yes'
                  : c.liveDemoShown !== 'Yes'
              )
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCall(c)}
                  className="w-full p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{c.shopName}</p>
                    <p className="text-[12px] text-[#52698E] truncate">
                      {c.salesmanName} · {formatReadableDate(c.visitDate)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        c.liveDemoShown === 'Yes'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#EEF3FA] text-[#52698E]'
                      }`}
                    >
                      {c.liveDemoShown === 'Yes' ? 'Demo Yes' : 'No Demo'}
                    </span>
                    <p className="text-[12.5px] font-extrabold text-[#0A2E6E] tabular-nums mt-0.5">
                      {formatINR(c.orderValuePreGst)}
                    </p>
                  </div>
                </button>
              ))}
          </div>
        </>
      )}

      {kind === 'order-report' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Total Orders', value: String(metrics.orderRows.length), icon: ShoppingCart },
              { label: 'Order Value', value: formatINR(metrics.totalSales), icon: IndianRupee },
              { label: 'Collected', value: formatINR(metrics.totalCollected), icon: Wallet },
              {
                label: 'Pending Dispatch',
                value: String(
                  metrics.orderRows.filter(
                    (c) => !c.dispatchSent || c.dispatchSent.toLowerCase().includes('pending')
                  ).length
                ),
                icon: Package,
              },
            ]}
          />
          <SearchBox value={query} onChange={setQuery} placeholder="Search order shop or salesman..." />
          <div className="space-y-2.5">
            {metrics.orderRows.length === 0 ? (
              <EmptyState message="No orders recorded yet." />
            ) : (
              metrics.orderRows
                .filter((c) => `${c.shopName} ${c.salesmanName} ${c.itemsOrdered}`.toLowerCase().includes(q))
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectCall(c)}
                    className="w-full p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-start justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{c.shopName}</p>
                      <p className="text-[12px] text-[#52698E] truncate">
                        {c.salesmanName} · {formatReadableDate(c.visitDate)}
                      </p>
                      {c.itemsOrdered && (
                        <p className="text-[11.5px] text-[#3B5680] mt-1 line-clamp-1">{c.itemsOrdered}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[14px] font-extrabold text-[#0A2E6E] tabular-nums">
                        {formatINR(c.orderValuePreGst)}
                      </p>
                      <p className="text-[11px] font-semibold text-[#15803D] tabular-nums">
                        Paid: {formatINR(c.paymentCollected)}
                      </p>
                    </div>
                  </button>
                ))
            )}
          </div>
        </>
      )}

      {kind === 'collection-report' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Total Collected', value: formatINR(metrics.totalCollected), icon: Wallet },
              { label: 'Pending Balance', value: formatINR(metrics.pendingBalance), icon: IndianRupee },
              { label: 'Order Value', value: formatINR(metrics.totalSales), icon: ShoppingCart },
              {
                label: 'Recovery Rate',
                value: metrics.totalSales > 0 ? `${Math.round((metrics.totalCollected / metrics.totalSales) * 100)}%` : '0%',
                icon: TrendingUp,
              },
            ]}
          />

          <div className="p-3.5 rounded-2xl bg-[#F8FAFD] border border-[#DCE6F5] space-y-2">
            <h3 className="text-[13px] font-bold text-[#0A2E6E]">By Payment Mode</h3>
            {metrics.paymentModes.length === 0 ? (
              <p className="text-[12.5px] text-[#52698E]">No collections recorded yet.</p>
            ) : (
              metrics.paymentModes.map(([mode, amt]) => {
                const pct = metrics.totalCollected > 0 ? Math.round((amt / metrics.totalCollected) * 100) : 0;
                return (
                  <div key={mode} className="space-y-1">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="font-semibold text-[#0A2E6E]">{mode}</span>
                      <span className="font-bold text-[#0A2E6E] tabular-nums">
                        {formatINR(amt)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E1E8F3] overflow-hidden">
                      <div className="h-full rounded-full bg-[#15803D]" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-2.5">
            {callLogs
              .filter((c) => (Number(c.paymentCollected) || 0) > 0)
              .map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCall(c)}
                  className="w-full p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{c.shopName}</p>
                    <p className="text-[12px] text-[#52698E] truncate">
                      {c.paymentMode || 'Payment'} · {c.salesmanName} · {formatReadableDate(c.visitDate)}
                    </p>
                  </div>
                  <span className="text-[14px] font-extrabold text-[#15803D] tabular-nums shrink-0">
                    {formatINR(c.paymentCollected)}
                  </span>
                </button>
              ))}
          </div>
        </>
      )}

      {kind === 'expense-report' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Total Expenses', value: formatINR(metrics.totalExpenses), icon: CreditCard },
              { label: 'Fuel Expense', value: formatINR(metrics.fuelTotal), icon: Fuel },
              { label: 'Claims Count', value: String(expenses.length), icon: Package },
              { label: 'Total Distance', value: `${metrics.totalKm} KM`, icon: Car },
            ]}
          />

          {metrics.categories.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-[#F8FAFD] border border-[#DCE6F5] space-y-2.5">
              <h3 className="text-[13px] font-bold text-[#0A2E6E]">Category-wise Summary</h3>
              {metrics.categories.map(([cat, amt]) => {
                const Icon = catIcon(cat);
                const pct = metrics.totalExpenses > 0 ? Math.round((amt / metrics.totalExpenses) * 100) : 0;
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
                      <div className="h-full rounded-full bg-[#0B6EF3]" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <SearchBox value={query} onChange={setQuery} placeholder="Search salesman or category..." />
          <div className="space-y-2.5">
            {expenses.length === 0 ? (
              <EmptyState message="No expenses recorded yet." />
            ) : (
              expenses
                .filter((e) => `${e.salesmanName} ${e.category} ${e.remarks}`.toLowerCase().includes(q))
                .map((e) => (
                  <div
                    key={e.id}
                    onClick={() => onSelectExpense(e)}
                    className="p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{e.salesmanName}</p>
                      <p className="text-[12px] text-[#52698E] truncate">
                        {e.category || 'Expense'} · {formatReadableDate(e.expenseDate)}
                      </p>
                      {e.remarks && <p className="text-[11.5px] text-[#3B5680] mt-0.5 line-clamp-1">{e.remarks}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[14px] font-extrabold text-[#0A2E6E] tabular-nums">
                        {formatINR(e.amount)}
                      </span>
                      {onDeleteExpense && (
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onDeleteExpense(e.id);
                          }}
                          aria-label="Delete expense"
                          className="p-1 text-[#DC2626] hover:bg-[#FEE2E2] rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>
        </>
      )}

      {kind === 'travel-distance' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Total Distance', value: `${metrics.totalKm} KM`, icon: Car },
              { label: 'Fuel Expense', value: formatINR(metrics.fuelTotal), icon: Fuel },
              {
                label: 'Cost / KM',
                value: metrics.totalKm > 0 ? formatINR(metrics.fuelTotal / metrics.totalKm) : formatINR(0),
                icon: IndianRupee,
              },
              { label: 'Travel Logs', value: String(expenses.filter((e) => (e.odoEndKm ?? 0) > (e.odoStartKm ?? 0)).length), icon: MapPin },
            ]}
          />
          <div className="space-y-2.5">
            {expenses.map((e) => {
              const dist =
                e.odoStartKm != null && e.odoEndKm != null && e.odoEndKm >= e.odoStartKm
                  ? e.odoEndKm - e.odoStartKm
                  : 0;
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => onSelectExpense(e)}
                  className="w-full p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{e.salesmanName}</p>
                    <p className="text-[12px] text-[#52698E] truncate">
                      {e.tourRouteName || e.category || 'Tour'} · {formatReadableDate(e.expenseDate)}
                    </p>
                    <p className="text-[11px] text-[#3B5680] tabular-nums mt-0.5">
                      Odo: {e.odoStartKm ?? '-'} → {e.odoEndKm ?? '-'} KM
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[14px] font-extrabold text-[#0B6EF3] tabular-nums">{dist} KM</p>
                    <p className="text-[11.5px] font-semibold text-[#0A2E6E] tabular-nums">
                      {formatINR(e.fuelExpense || e.amount)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {kind === 'followup-report' && (
        <>
          <KpiMiniGrid
            items={[
              { label: 'Total Follow-ups', value: String(metrics.followUps.length), icon: Calendar },
              { label: 'Pending', value: String(metrics.followUps.filter(isPendingFollowUp).length), icon: MapPin },
              { label: 'Completed', value: String(metrics.followUps.filter(c => getFollowUpStatus(c) === 'Completed').length), icon: TrendingUp },
              { label: 'Cancelled', value: String(metrics.followUps.filter(c => getFollowUpStatus(c) === 'Cancelled').length), icon: Store },
            ]}
          />
          <div className="space-y-2.5">
            {metrics.followUps.length === 0 ? (
              <EmptyState message="No follow-ups recorded." />
            ) : (
              metrics.followUps.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectFollowUp(c)}
                  className="w-full p-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/60 fs-card-shadow flex items-start justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-[#0A2E6E] truncate">{c.shopName}</p>
                    <p className="text-[12px] text-[#52698E] truncate">
                      {c.salesmanName} · {c.callOutcome || 'Follow-up'}
                    </p>
                    <p className="text-[11px] font-bold mt-1 text-[#52698E]">Visit ID: {c.callId || '—'} · {getFollowUpStatus(c)}</p>
                    {c.nextAction && (
                      <p className="text-[11.5px] text-[#0B6EF3] font-medium mt-1 truncate">
                        Next: {c.nextAction}
                      </p>
                    )}
                  </div>
                  <span className="text-[11.5px] font-bold text-[#52698E] bg-[#F5F8FD] px-2 py-1 rounded-lg shrink-0 tabular-nums">
                    {c.followUpDate ? formatReadableDate(c.followUpDate) : 'No due date'}
                  </span>
                </button>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
