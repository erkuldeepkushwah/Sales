'use client';

import React, { useMemo } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  ChevronRight,
  CreditCard,
  IndianRupee,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Store,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import type {
  AdminSection,
  CallLogRecord,
  DealerRecord,
  ExpenseRecord,
} from '@/lib/types';
import { formatINR } from '@/lib/seed-data';
import {
  ADMIN_REPORT_CATALOG,
  AdminReportKind,
  AdminReportView,
  AdminReportsHub,
  SalesTargetMap,
} from './AdminReportsSuite';
import {
  AdminDownloadReportsView,
  AdminSalesmenView,
  AdminSettingsView,
  AdminTargetsView,
  AdminUsersView,
} from './AdminManagementViews';

export const ADMIN_SECTION_TITLES: Record<AdminSection, string> = {
  dashboard: 'Admin Panel',
  users: 'Manage Users',
  salesmen: 'Salesman Management',
  dealers: 'Dealer Management',
  targets: 'Target Management',
  'reports-hub': 'Reports',
  'sales-overview': 'Sales Overview',
  'state-performance': 'State-wise Performance',
  'salesman-performance': 'Salesman Performance',
  'daily-visit': 'Daily Visit Report',
  'new-dealer': 'New Dealer Report',
  'live-demo': 'Live Demo Report',
  'order-report': 'Order Report',
  'collection-report': 'Collection Report',
  'expense-report': 'Expense Report',
  'travel-distance': 'Travel & Distance Report',
  'followup-report': 'Follow-up Report',
  'download-reports': 'Download Reports',
  settings: 'Settings',
  profile: 'My Profile',
};

const REPORT_KINDS = new Set<string>(ADMIN_REPORT_CATALOG.map((r) => r.id));

interface AdminPanelProps {
  section: AdminSection;
  onChangeSection: (section: AdminSection) => void;
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
  salesmen: string[];
  targets: SalesTargetMap;
  onSaveTargets: (next: SalesTargetMap) => void;
  onAddSalesman: (name: string) => void;
  onSelectDealer: (d: DealerRecord) => void;
  onSelectCall: (c: CallLogRecord) => void;
  onSelectFollowUp: (c: CallLogRecord) => void;
  onSelectExpense: (e: ExpenseRecord) => void;
  onDeleteCall?: (id: string) => void;
  onDeleteExpense?: (id: string) => void;
  sheetConnectedName?: string;
  isOnline: boolean;
  syncing: boolean;
  onSyncNow: () => void;
  onOpenSheetModal: () => void;
  onOpenNotifications: () => void;
  onNotify: (msg: string) => void;
}

export default function AdminPanel({
  section,
  onChangeSection,
  dealers,
  callLogs,
  expenses,
  salesmen,
  targets,
  onSaveTargets,
  onAddSalesman,
  onSelectDealer,
  onSelectCall,
  onSelectFollowUp,
  onSelectExpense,
  onDeleteCall,
  onDeleteExpense,
  sheetConnectedName,
  isOnline,
  syncing,
  onSyncNow,
  onOpenSheetModal,
  onOpenNotifications,
  onNotify,
}: AdminPanelProps) {
  const stats = useMemo(() => {
    const totalSales = callLogs.reduce(
      (sum, c) => sum + (Number(c.orderValuePreGst) || 0),
      0
    );
    const totalExpenses = expenses.reduce(
      (sum, e) => sum + (Number(e.amount) || 0),
      0
    );
    const totalOrders = callLogs.filter(
      (c) =>
        (Number(c.orderValuePreGst) || 0) > 0 ||
        c.callOutcome === 'Order Booked'
    ).length;

    return {
      totalSales,
      totalExpenses,
      totalDealers: dealers.length,
      totalOrders,
    };
  }, [dealers.length, callLogs, expenses]);

  const kpiCards = [
    {
      label: 'Total Sales',
      value: formatINR(stats.totalSales),
      icon: TrendingUp,
      target: 'sales-overview' as AdminSection,
    },
    {
      label: 'Total Expenses',
      value: formatINR(stats.totalExpenses),
      icon: CreditCard,
      target: 'expense-report' as AdminSection,
    },
    {
      label: 'Total Dealers',
      value: String(stats.totalDealers),
      icon: Store,
      target: 'new-dealer' as AdminSection,
    },
    {
      label: 'Total Orders',
      value: String(stats.totalOrders),
      icon: ShoppingCart,
      target: 'order-report' as AdminSection,
    },
  ];

  const quickActions: Array<{
    id: AdminSection;
    title: string;
    subtitle: string;
    icon: typeof Store;
    featured?: boolean;
  }> = [
    {
      id: 'salesmen',
      title: 'Manage Sales',
      subtitle: 'Salesmen, team users & monthly targets',
      icon: UserCheck,
      featured: true,
    },
    {
      id: 'new-dealer',
      title: 'Dealer Report',
      subtitle: 'View all dealer records & tiers',
      icon: Store,
    },
    {
      id: 'daily-visit',
      title: 'Visit Report',
      subtitle: 'Daily field visits & outcomes',
      icon: MapPin,
    },
    {
      id: 'expense-report',
      title: 'Expense Report',
      subtitle: 'Travel, fuel, food & lodging claims',
      icon: IndianRupee,
    },
    {
      id: 'order-report',
      title: 'Order Report',
      subtitle: 'Orders, payments & dispatch status',
      icon: ShoppingCart,
    },
  ];

  const isReportView = REPORT_KINDS.has(section);

  if (section === 'dashboard') {
    return (
      <div className="flex-1 overflow-y-auto fs-scroll px-4 pt-3 pb-28 bg-white">
        {/* Hero Blue Gradient Banner matching Field Sales screenshot */}
        <div className="relative w-full min-h-[130px] rounded-2xl overflow-hidden bg-gradient-to-r from-[#064CC9] via-[#0B6EF3] to-[#1E88F5] shadow-md px-5 py-4 flex items-center justify-between gap-3">
          <div className="relative z-10 min-w-0 flex-1">
            <h2 className="text-[21px] font-extrabold text-white leading-[1.18] tracking-[-0.015em]">
              Admin Dashboard
            </h2>
            <p className="mt-1.5 text-[12.5px] font-medium text-white/90 leading-snug max-w-[230px]">
              Monitor sales, expenses, dealers, visits &amp; orders in one place
            </p>
          </div>
          <div className="relative z-10 w-[76px] h-[76px] rounded-full overflow-hidden ring-2 ring-white/45 shadow-lg shrink-0 bg-[#00409D]">
            <Image
              src="/assets/aistudio/file_0000000040e481fa8a76020b395b1354_c9cd6642.png"
              alt="Tech Exchange Indore Bhopal"
              width={76}
              height={76}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          {/* Soft decorative rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-10 w-36 h-36 rounded-full bg-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-6 -bottom-12 w-28 h-28 rounded-full bg-white/10"
          />
        </div>

        {/* 2x2 KPI Summary Cards: ONLY Total Sales, Total Expenses, Total Dealers, Total Orders */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => onChangeSection(card.target)}
                className="flex items-center gap-3 px-3 py-3.5 rounded-2xl bg-white border border-[#E1E8F3] hover:border-[#0B6EF3]/50 fs-card-shadow text-left transition-all active:scale-[0.98] cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-medium text-[#475E82] leading-tight truncate">
                    {card.label}
                  </p>
                  <p className="mt-0.5 text-[16.5px] font-extrabold text-[#0A2E6E] tabular-nums leading-tight truncate">
                    {card.value}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quick Actions: Exact 5 requested actions matching screenshot card style */}
        <div className="mt-5">
          <h3 className="text-[16px] font-bold text-[#0A2E6E] mb-2.5 px-0.5">
            Quick Actions
          </h3>
          <div className="space-y-2.5">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => onChangeSection(item.id)}
                  className={`w-full min-h-[64px] px-3.5 py-2.5 rounded-2xl flex items-center gap-3 text-left transition-all active:scale-[0.99] cursor-pointer ${
                    item.featured
                      ? 'bg-[#EAF2FF] border border-[#CBE0FF] hover:bg-[#DFECFF]'
                      : 'bg-white border border-[#E1E8F3] hover:border-[#BFD4F2] hover:bg-[#F8FBFF]'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      item.featured
                        ? 'bg-[#0B6EF3] text-white shadow-sm'
                        : 'bg-[#EEF3FA] text-[#0A2E6E]'
                    }`}
                  >
                    <Icon className="w-5 h-5 stroke-[2.1]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14.5px] font-bold text-[#0A2E6E] leading-snug truncate">
                      {item.title}
                    </p>
                    <p className="text-[12px] text-[#52698E] truncate">
                      {item.subtitle}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#0A2E6E]/70 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto fs-scroll px-4 pt-2 pb-28 bg-white space-y-3">
      {/* Sub-view navigation header */}
      <div className="flex items-center gap-2 pb-2 border-b border-[#EEF3FA]">
        <button
          type="button"
          onClick={() => onChangeSection(isReportView ? 'reports-hub' : 'dashboard')}
          aria-label="Back"
          className="w-9 h-9 rounded-xl bg-[#F5F8FD] hover:bg-[#EAF2FF] text-[#0A2E6E] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="text-[16px] font-extrabold text-[#0A2E6E] truncate">
            {ADMIN_SECTION_TITLES[section]}
          </h2>
        </div>
      </div>

      {section === 'users' && <AdminUsersView />}

      {section === 'salesmen' && (
        <AdminSalesmenView
          salesmen={salesmen}
          dealers={dealers}
          callLogs={callLogs}
          expenses={expenses}
          onAddSalesman={onAddSalesman}
          onOpenTargets={() => onChangeSection('targets')}
          onOpenUsers={() => onChangeSection('users')}
          onNotify={onNotify}
        />
      )}

      {section === 'targets' && (
        <AdminTargetsView
          salesmen={salesmen}
          callLogs={callLogs}
          targets={targets}
          onSaveTargets={onSaveTargets}
          onNotify={onNotify}
        />
      )}

      {section === 'reports-hub' && (
        <AdminReportsHub
          dealers={dealers}
          callLogs={callLogs}
          expenses={expenses}
          onOpenSection={onChangeSection}
        />
      )}

      {isReportView && (
        <AdminReportView
          kind={section as AdminReportKind}
          dealers={dealers}
          callLogs={callLogs}
          expenses={expenses}
          targets={targets}
          onSelectDealer={onSelectDealer}
          onSelectCall={onSelectCall}
          onSelectFollowUp={onSelectFollowUp}
          onSelectExpense={onSelectExpense}
          onDeleteCall={onDeleteCall}
          onDeleteExpense={onDeleteExpense}
          onNotify={onNotify}
        />
      )}

      {section === 'download-reports' && (
        <AdminDownloadReportsView
          dealers={dealers}
          callLogs={callLogs}
          expenses={expenses}
          targets={targets}
          salesmen={salesmen}
          onNotify={onNotify}
        />
      )}

      {section === 'settings' && (
        <AdminSettingsView
          sheetConnectedName={sheetConnectedName}
          isOnline={isOnline}
          syncing={syncing}
          onSyncNow={onSyncNow}
          onOpenSheetModal={onOpenSheetModal}
          excelReport={{ dealers, callLogs, expenses, salesmen, viewer: { name: 'Admin', isAdmin: true } }}
          onOpenNotifications={onOpenNotifications}
          onOpenDownloadReports={() => onChangeSection('download-reports')}
        />
      )}
    </div>
  );
}

