'use client';

import { isPendingFollowUp } from '@/lib/follow-ups';
import React, { useMemo } from 'react';
import {
  BarChart3,
  Calendar,
  Camera,
  ChevronRight,
  ClipboardList,
  Fuel,
  IndianRupee,
  MapPin,
  Navigation,
  ShoppingCart,
  Sigma,
  Store,
  Truck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  CallLogRecord,
  DealerRecord,
  ExpenseRecord,
  HomeHubTheme,
} from '@/lib/types';
import { formatINR } from '@/lib/seed-data';

interface FieldSalesHomeProps {
  hubTheme: HomeHubTheme;
  onChangeHubTheme: (theme: HomeHubTheme) => void;
  dealers: DealerRecord[];
  callLogs: CallLogRecord[];
  expenses: ExpenseRecord[];
  onStartAction: (
    action:
      | 'shop'
      | 'new-dealer'
      | 'visit'
      | 'visits'
      | 'visits-pending'
      | 'visits-completed'
      | 'verification'
      | 'product'
      | 'products'
      | 'order'
      | 'outcome'
      | 'expense'
      | 'dealers'
      | 'reports'
      | 'expense-history'
  ) => void;
}

const HUB_THEMES: Record<
  HomeHubTheme,
  {
    pill: string;
    title: string;
    subtitle: string;
    image: string;
    primaryAction:
      | 'dealers'
      | 'visit'
      | 'verification'
      | 'product'
      | 'products'
      | 'order'
      | 'outcome'
      | 'expense';
  }
> = {
  shop: {
    pill: 'Shop',
    title: 'Shop & Dealers',
    subtitle: 'Browse dealer directory (20 per scroll) & add new shops',
    image: '/images/banner_shop_visit.jpg',
    primaryAction: 'dealers',
  },
  visit: {
    pill: 'Visit',
    title: 'Field Visits',
    subtitle: 'Track where to visit, completed visits & add new visit',
    image: '/images/banner_visit_outcome.jpg',
    primaryAction: 'visit',
  },
  verification: {
    pill: 'Verification',
    title: 'Visit Verification',
    subtitle: 'Capture location & shop photo for visit proof',
    image: '/images/banner_visit_verification.jpg',
    primaryAction: 'verification',
  },
  product: {
    pill: 'Product',
    title: 'Products & Catalog',
    subtitle: 'Browse CP PLUS CCTV kits, prices & specs',
    image: '/images/banner_order_payment.jpg',
    primaryAction: 'products',
  },
  order: {
    pill: 'Order',
    title: 'Order & Payment',
    subtitle: 'Capture order, payment & dispatch details',
    image: '/images/banner_order_payment.jpg',
    primaryAction: 'order',
  },
  outcome: {
    pill: 'Follow-up',
    title: 'Visit Outcome & Follow-up',
    subtitle: 'Capture call outcome, set follow-up and next action',
    image: '/images/banner_visit_outcome.jpg',
    primaryAction: 'outcome',
  },
  expense: {
    pill: 'Expense',
    title: 'Expense & Tour Report',
    subtitle: 'Add travel, food, lodging & other expenses',
    image: '/images/banner_expense_report.jpg',
    primaryAction: 'expense',
  },
};

const HUB_ORDER: HomeHubTheme[] = [
  'shop',
  'outcome',
  'visit',
  'product',
  'order',
  'expense',
];

export default function FieldSalesHome({
  hubTheme,
  onChangeHubTheme,
  dealers,
  callLogs,
  expenses,
  onStartAction,
}: FieldSalesHomeProps) {
  const [todayStr] = React.useState(() =>
    new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 10)
  );

  const stats = useMemo(() => {
    const todayVisits = callLogs.filter((c) =>
      c.visitDate?.startsWith(todayStr)
    ).length;
    const totalVisits = callLogs.length;

    const ordersCount = callLogs.filter(
      (c) =>
        c.orderValuePreGst > 0 ||
        c.callOutcome === 'Order Booked'
    ).length;
    const totalOrderValue = callLogs.reduce(
      (sum, c) => sum + (Number(c.orderValuePreGst) || 0),
      0
    );
    const totalPaymentCollected = callLogs.reduce(
      (sum, c) => sum + (Number(c.paymentCollected) || 0),
      0
    );
    const verifiedVisits = callLogs.filter(
      (c) => Boolean(c.shopPhoto) || Boolean(c.gpsLocation)
    ).length;
    const pendingDispatch = callLogs.filter(
      (c) =>
        c.orderValuePreGst > 0 &&
        (!c.dispatchSent || c.dispatchSent.toLowerCase().includes('pending'))
    ).length;
    const followUpsCount = callLogs.filter(isPendingFollowUp).length;

    const uniqueRoutes = new Set(
      callLogs.map((c) => c.tourRouteName).filter(Boolean)
    );
    const uniqueSalesmen = new Set([
      ...callLogs.map((c) => c.salesmanName).filter(Boolean),
      ...dealers.map((d) => d.salesmanName).filter(Boolean),
    ]);

    const todayExpenseTotal = expenses
      .filter((e) => e.expenseDate?.startsWith(todayStr))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const totalExpense = expenses.reduce(
      (sum, e) => sum + (Number(e.amount) || 0),
      0
    );
    const fuelExpense = expenses.reduce(
      (sum, e) =>
        sum +
        (Number(e.fuelExpense) ||
          (e.category === 'Travel / Fuel' ? Number(e.amount) || 0 : 0)),
      0
    );
    const totalDistanceKm = expenses.reduce((sum, e) => {
      if (
        e.odoStartKm != null &&
        e.odoEndKm != null &&
        e.odoEndKm >= e.odoStartKm
      ) {
        return sum + (e.odoEndKm - e.odoStartKm);
      }
      return sum;
    }, 0);

    const completedVisitsCount = callLogs.filter(
      (c) => c.visitStatus !== 'planned'
    ).length;
    const plannedVisitsCount = callLogs.filter(
      (c) => c.visitStatus === 'planned'
    ).length;
    const visitedShopNames = new Set(
      callLogs
        .filter((c) => c.visitStatus !== 'planned')
        .map((c) => c.shopName.trim().toLowerCase())
    );
    const pendingDealersCount = dealers.filter(
      (d) => !visitedShopNames.has(d.shopName.trim().toLowerCase())
    ).length;
    const uniqueCitiesCount = new Set(
      dealers.map((d) => (d.cityDistrict || '').trim().toUpperCase()).filter(Boolean)
    ).size;

    const productItemsCount = callLogs.reduce(
      (sum, c) => sum + (c.orderItems?.length || (c.itemsOrdered?.trim() ? 1 : 0)),
      0
    );

    return {
      visitsDisplay: todayVisits > 0 ? todayVisits : completedVisitsCount,
      completedVisitsCount,
      plannedVisitsCount,
      pendingDealersCount,
      totalToVisitCount: plannedVisitsCount + pendingDealersCount,
      uniqueCitiesCount,
      ordersCount,
      productItemsCount,
      totalOrderValue,
      totalPaymentCollected,
      verifiedVisits,
      pendingDispatch,
      followUpsCount,
      routesCount: Math.max(uniqueRoutes.size, 0),
      salesmenCount: Math.max(uniqueSalesmen.size, 0),
      todayExpense:
        todayExpenseTotal > 0 ? todayExpenseTotal : expenses[0]?.amount || 0,
      totalExpense,
      fuelExpense,
      totalDistanceKm,
    };
  }, [dealers, callLogs, expenses, todayStr]);

  const activeBanner = HUB_THEMES[hubTheme];

  const kpiCards = useMemo(() => {
    if (hubTheme === 'expense') {
      return [
        {
          label: 'Today Expense',
          value: formatINR(stats.todayExpense),
          icon: Calendar,
        },
        {
          label: 'Total Distance',
          value: `${stats.totalDistanceKm} KM`,
          icon: Navigation,
        },
        {
          label: 'Fuel Expense',
          value: formatINR(stats.fuelExpense),
          icon: Fuel,
        },
        {
          label: 'Total Expense',
          value: formatINR(stats.totalExpense),
          icon: Sigma,
        },
      ];
    }
    if (hubTheme === 'verification') {
      return [
        { label: 'Total Visits', value: String(stats.visitsDisplay), icon: Store },
        { label: 'Orders', value: String(stats.ordersCount), icon: ShoppingCart },
        {
          label: 'Order Value',
          value: formatINR(stats.totalOrderValue),
          icon: IndianRupee,
        },
        {
          label: 'Verified Visits',
          value: String(stats.verifiedVisits),
          icon: MapPin,
        },
      ];
    }
    if (hubTheme === 'product') {
      return [
        {
          label: 'Total Orders',
          value: String(stats.ordersCount),
          icon: ShoppingCart,
        },
        {
          label: 'Product Entries',
          value: String(stats.productItemsCount),
          icon: ClipboardList,
        },
        {
          label: 'Order Value',
          value: formatINR(stats.totalOrderValue),
          icon: IndianRupee,
        },
        {
          label: 'Payment Collected',
          value: formatINR(stats.totalPaymentCollected),
          icon: Wallet,
        },
      ];
    }
    if (hubTheme === 'order') {
      return [
        {
          label: 'Total Orders',
          value: String(stats.ordersCount),
          icon: ShoppingCart,
        },
        {
          label: 'Order Value',
          value: formatINR(stats.totalOrderValue),
          icon: IndianRupee,
        },
        {
          label: 'Payment Collected',
          value: formatINR(stats.totalPaymentCollected),
          icon: Wallet,
        },
        {
          label: 'Pending Dispatch',
          value: String(stats.pendingDispatch),
          icon: Truck,
        },
      ];
    }
    if (hubTheme === 'outcome') {
      return [
        { label: 'Total Visits', value: String(stats.visitsDisplay), icon: Store },
        {
          label: 'Follow-ups',
          value: String(stats.followUpsCount),
          icon: ClipboardList,
        },
        { label: 'Orders', value: String(stats.ordersCount), icon: ShoppingCart },
        {
          label: 'Payment Collected',
          value: formatINR(stats.totalPaymentCollected),
          icon: IndianRupee,
        },
      ];
    }
    if (hubTheme === 'visit') {
      return [
        {
          label: 'To Visit',
          value: String(stats.totalToVisitCount),
          icon: MapPin,
        },
        {
          label: 'Visited Done',
          value: String(stats.completedVisitsCount),
          icon: UserCheck,
        },
        {
          label: 'Planned Visits',
          value: String(stats.plannedVisitsCount),
          icon: Calendar,
        },
        {
          label: 'Follow-ups',
          value: String(stats.followUpsCount),
          icon: ClipboardList,
        },
      ];
    }
    return [
      { label: 'Total Dealer', value: String(dealers.length), icon: Store },
      {
        label: 'Follow up',
        value: String(stats.followUpsCount),
        icon: ClipboardList,
      },
      {
        label: 'Visit',
        value: String(stats.completedVisitsCount),
        icon: MapPin,
      },
      {
        label: 'Expenses',
        value: formatINR(stats.totalExpense),
        icon: IndianRupee,
      },
    ];
  }, [hubTheme, stats, dealers.length]);

  const quickActions = useMemo(() => {
    const items: Array<{
      id:
        | 'shop'
        | 'new-dealer'
        | 'visit'
        | 'visits'
        | 'visits-pending'
        | 'visits-completed'
        | 'verification'
        | 'product'
        | 'products'
        | 'order'
        | 'outcome'
        | 'expense'
        | 'dealers'
        | 'reports'
        | 'expense-history';
      title: string;
      subtitle: string;
      icon: typeof Store;
      featured?: boolean;
    }> = [];

    if (hubTheme === 'expense') {
      items.push(
        {
          id: 'expense',
          title: 'Add Expense',
          subtitle: 'Add travel & other expenses',
          icon: IndianRupee,
          featured: true,
        },
        {
          id: 'expense-history',
          title: 'Expense History',
          subtitle: 'View all expense reports',
          icon: ClipboardList,
        },
        {
          id: 'reports',
          title: 'Expense Summary',
          subtitle: 'Total, category & month wise report',
          icon: BarChart3,
        },
        {
          id: 'visit',
          title: 'Add New Visit',
          subtitle: 'Plan or log a shop visit',
          icon: MapPin,
        }
      );
    } else if (hubTheme === 'verification') {
      items.push(
        {
          id: 'verification',
          title: 'Visit Verification',
          subtitle: 'Capture location, photo & verify',
          icon: Camera,
          featured: true,
        },
        {
          id: 'order',
          title: 'Order & Payment',
          subtitle: 'Add order, payment & dispatch',
          icon: ShoppingCart,
        },
        {
          id: 'outcome',
          title: 'Visit Outcome & Follow-up',
          subtitle: 'Call outcome, next action & remarks',
          icon: Calendar,
        },
        {
          id: 'reports',
          title: 'Reports',
          subtitle: 'Visit, order & follow-up reports',
          icon: BarChart3,
        }
      );
    } else if (hubTheme === 'product') {
      items.push(
        {
          id: 'products',
          title: 'Browse Products Catalog',
          subtitle: 'Photos, prices, specs & CP PLUS kits',
          icon: ShoppingCart,
          featured: true,
        },
        {
          id: 'product',
          title: 'Add Product Entry',
          subtitle: 'Pick items, quantity & unit price',
          icon: ClipboardList,
        },
        {
          id: 'order',
          title: 'Order & Payment',
          subtitle: 'Add order, payment & dispatch',
          icon: IndianRupee,
        },
        {
          id: 'reports',
          title: 'Reports',
          subtitle: 'Visit, order & follow-up reports',
          icon: BarChart3,
        }
      );
    } else if (hubTheme === 'order') {
      items.push(
        {
          id: 'order',
          title: 'Order & Payment',
          subtitle: 'Add order, payment & dispatch',
          icon: ShoppingCart,
          featured: true,
        },
        {
          id: 'visits',
          title: 'Visits Tracker',
          subtitle: 'To Visit & Visited shops',
          icon: MapPin,
        },
        {
          id: 'reports',
          title: 'Daily Visit Report',
          subtitle: "Today's visit summary",
          icon: Calendar,
        },
        {
          id: 'expense',
          title: 'Expense',
          subtitle: 'Add travel & other expense',
          icon: IndianRupee,
        }
      );
    } else if (hubTheme === 'outcome') {
      items.push(
        {
          id: 'outcome',
          title: 'Visit Outcome & Follow-up',
          subtitle: 'Add outcome, next action & remarks',
          icon: Calendar,
          featured: true,
        },
        {
          id: 'order',
          title: 'Order & Payment',
          subtitle: 'Add order, payment & dispatch',
          icon: ShoppingCart,
        },
        {
          id: 'visits',
          title: 'Visits Tracker',
          subtitle: 'Where to visit & completed visits',
          icon: MapPin,
        },
        {
          id: 'reports',
          title: 'Reports',
          subtitle: 'Visit, order & follow-up reports',
          icon: BarChart3,
        }
      );
    } else if (hubTheme === 'visit') {
      items.push(
        {
          id: 'visit',
          title: 'Add New Visit',
          subtitle: 'Plan a new visit or log completed visit',
          icon: MapPin,
          featured: true,
        },
        {
          id: 'visits-pending',
          title: `To Visit (${stats.totalToVisitCount})`,
          subtitle: 'Planned visits & pending dealers',
          icon: Calendar,
        },
        {
          id: 'visits-completed',
          title: `Visited (${stats.completedVisitsCount})`,
          subtitle: 'Shops already visited',
          icon: UserCheck,
        },
        {
          id: 'dealers',
          title: 'Shop / Dealer List',
          subtitle: 'View all dealers (20 per scroll)',
          icon: Users,
        }
      );
    } else {
      items.push(
        {
          id: 'dealers',
          title: `Shop / Dealer List (${dealers.length})`,
          subtitle: 'Loads 20 dealers, scroll for more',
          icon: Store,
          featured: true,
        },
        {
          id: 'new-dealer',
          title: 'Add New Shop / Dealer',
          subtitle: 'Register a new dealer record',
          icon: Users,
        },
        {
          id: 'visits',
          title: 'Visits (To Visit / Done)',
          subtitle: 'Check pending & completed visits',
          icon: MapPin,
        },
        {
          id: 'expense',
          title: 'Expense',
          subtitle: 'Add travel & other expense',
          icon: IndianRupee,
        }
      );
    }

    return items;
  }, [
    hubTheme,
    dealers.length,
    stats.completedVisitsCount,
    stats.totalToVisitCount,
  ]);

  return (
    <div className="flex-1 overflow-y-auto fs-scroll px-4 pt-2 pb-28 bg-white">
      {/* Compact Module Focus Switcher */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 no-scrollbar">
        {HUB_ORDER.map((id) => {
          const active = hubTheme === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeHubTheme(id)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                active
                  ? 'bg-[#0B357A] text-white shadow-xs'
                  : 'bg-[#F0F5FC] text-[#35507D] hover:bg-[#E2ECFB]'
              }`}
            >
              {HUB_THEMES[id].pill}
            </button>
          );
        })}
      </div>

      {/* Hero Gradient Banner Card matching all 5 mockups */}
      <button
        type="button"
        onClick={() => onStartAction(activeBanner.primaryAction)}
        className="relative w-full h-[132px] rounded-2xl overflow-hidden text-left bg-gradient-to-r from-[#064CC9] via-[#0B6EF3] to-[#1E88F5] shadow-md group cursor-pointer block active:scale-[0.99] transition-transform"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeBanner.image}
          alt={activeBanner.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {/* Measured scrim ensuring crisp WCAG contrast on left copy */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#064CC9]/95 via-[#095CE0]/75 to-transparent"
        />
        <div className="relative z-10 h-full flex flex-col justify-center px-5 max-w-[68%]">
          <h2 className="text-[20px] font-bold text-white leading-[1.18] tracking-[-0.015em] text-balance">
            {activeBanner.title}
          </h2>
          <p className="mt-1.5 text-[12.5px] font-medium text-white/90 leading-snug line-clamp-2">
            {activeBanner.subtitle}
          </p>
        </div>
      </button>

      {/* 2x2 KPI Summary Cards */}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-center gap-3 px-3 py-3 rounded-2xl bg-white border border-[#E1E8F3] fs-card-shadow"
            >
              <div className="w-10 h-10 rounded-xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-medium text-[#475E82] leading-tight truncate">
                  {card.label}
                </p>
                <p className="mt-0.5 text-[17px] font-extrabold text-[#0A2E6E] tabular-nums leading-tight truncate">
                  {card.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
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
                onClick={() => onStartAction(item.id)}
                className={`w-full min-h-[62px] px-3.5 py-2.5 rounded-2xl flex items-center gap-3 text-left transition-all active:scale-[0.99] cursor-pointer ${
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

      {/* Direct Access Tiles for Remaining Workflows */}
      <div className="mt-4 pt-3 border-t border-[#E6ECF5]">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onStartAction('products')}
            className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#EAF2FF] hover:bg-[#DCEBFF] border border-[#CBE0FF] flex items-center justify-center gap-1.5 text-[12px] font-bold text-[#0A2E6E] transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5 text-[#0B6EF3] shrink-0" />
            <span className="truncate">Products</span>
          </button>
          <button
            type="button"
            onClick={() => onStartAction('verification')}
            className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#F5F8FD] hover:bg-[#EAF2FF] border border-[#E1E8F3] flex items-center justify-center gap-1.5 text-[12px] font-semibold text-[#0A2E6E] transition-colors cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#0B6EF3] shrink-0" />
            <span className="truncate">Verify</span>
          </button>
          <button
            type="button"
            onClick={() => onStartAction('outcome')}
            className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#F5F8FD] hover:bg-[#EAF2FF] border border-[#E1E8F3] flex items-center justify-center gap-1.5 text-[12px] font-semibold text-[#0A2E6E] transition-colors cursor-pointer"
          >
            <ClipboardList className="w-3.5 h-3.5 text-[#0B6EF3] shrink-0" />
            <span className="truncate">Outcome</span>
          </button>
        </div>
      </div>
    </div>
  );
}
