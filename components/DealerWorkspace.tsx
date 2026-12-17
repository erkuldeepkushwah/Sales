'use client';

import React, { useCallback, useState, useSyncExternalStore } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  List,
  Menu,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ActiveFormKind,
  CallLogRecord,
  DealerRecord,
  ExpenseRecord,
  PrimarySection,
  StateCode,
} from '@/lib/types';
import {
  CALL_OUTCOME_OPTIONS,
  DEFAULT_VISIT_ISO,
  INITIAL_CITIES,
  INITIAL_SALESMEN,
  INITIAL_SHOPS,
  PAYMENT_MODE_OPTIONS,
  SEED_CALL_LOGS,
  SEED_DEALERS,
  SEED_EXPENSES,
  generateShortId,
} from '@/lib/seed-data';
import DealerMasterForm from './DealerMasterForm';
import CallLogForm from './CallLogForm';
import ExpenseForm from './ExpenseForm';
import SelectionModal from './SelectionModal';
import AppListViews from './AppListViews';

const STORAGE_KEYS = {
  DEALERS: 'dealer_master_records_v2',
  CALL_LOGS: 'dealer_call_logs_v2',
  EXPENSES: 'dealer_expenses_v2',
  SHOPS: 'dealer_shops_catalog_v2',
  SALESMEN: 'dealer_salesmen_catalog_v2',
  CITIES: 'dealer_cities_catalog_v2',
};

const rawCache = new Map<string, string | null>();
const parsedCache = new Map<string, unknown>();

function readLocalStoreRaw(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function useLocalStorageState<T>(
  key: string,
  fallback: T
): [T, (updater: T | ((prev: T) => T)) => void] {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const handleStorage = (e: StorageEvent) => {
        if (e.key === key || e.key === null) onStoreChange();
      };
      const handleLocal = (e: Event) => {
        const custom = e as CustomEvent<string>;
        if (custom.detail === key) onStoreChange();
      };
      window.addEventListener('storage', handleStorage);
      window.addEventListener('local-store-change', handleLocal);
      return () => {
        window.removeEventListener('storage', handleStorage);
        window.removeEventListener('local-store-change', handleLocal);
      };
    },
    [key]
  );

  const getSnapshot = useCallback((): T => {
    const raw = readLocalStoreRaw(key);
    if (raw === null) return fallback;
    if (rawCache.get(key) === raw && parsedCache.has(key)) {
      return parsedCache.get(key) as T;
    }
    try {
      const parsed = JSON.parse(raw) as T;
      rawCache.set(key, raw);
      parsedCache.set(key, parsed);
      return parsed;
    } catch {
      return fallback;
    }
  }, [key, fallback]);

  const getServerSnapshot = useCallback((): T => fallback, [fallback]);

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setValue = useCallback(
    (updater: T | ((prev: T) => T)) => {
      const current = getSnapshot();
      const next =
        typeof updater === 'function'
          ? (updater as (prev: T) => T)(current)
          : updater;
      try {
        const serialized = JSON.stringify(next);
        window.localStorage.setItem(key, serialized);
        rawCache.set(key, serialized);
        parsedCache.set(key, next);
        window.dispatchEvent(
          new CustomEvent('local-store-change', { detail: key })
        );
      } catch {
        // Ignore storage quota errors
      }
    },
    [key, getSnapshot]
  );

  return [value, setValue];
}

function createBlankDealer(): DealerRecord {
  return {
    id: '',
    dealerId: generateShortId(),
    shopName: '',
    contactPerson: '',
    address: '',
    stateCode: '',
    cityDistrict: '',
    salesmanName: '',
    contactPhone: '',
    gstin: '',
    buyerCategory: '',
    dealerTier: '',
    openingOutstanding: 0.0,
    shopLatLong: '',
    lastVisitDate: DEFAULT_VISIT_ISO,
    updatedAt: new Date().toISOString(),
  };
}

function createBlankCallLog(): CallLogRecord {
  return {
    id: '',
    callId: generateShortId(),
    visitDate: '2026-12-17',
    tourRouteName: '',
    shopName: '',
    salesmanName: '',
    cityDistrict: '',
    dealerType: '',
    buyerCategory: '',
    liveDemoShown: '',
    itemsOrdered: '',
    orderValuePreGst: 0.0,
    paymentCollected: 0.0,
    callOutcome: '',
    paymentMode: '',
    followUpDate: DEFAULT_VISIT_ISO,
    callNotes: '',
    nextAction: '',
    gpsLocation: '',
    createdAt: new Date().toISOString(),
  };
}

function createBlankExpense(): ExpenseRecord {
  return {
    id: '',
    expenseId: generateShortId(),
    salesmanName: '',
    category: '',
    amount: 0.0,
    expenseDate: DEFAULT_VISIT_ISO,
    remarks: '',
    createdAt: new Date().toISOString(),
  };
}

export default function DealerWorkspace() {
  const [dealers, setDealers] = useLocalStorageState<DealerRecord[]>(
    STORAGE_KEYS.DEALERS,
    SEED_DEALERS
  );
  const [callLogs, setCallLogs] = useLocalStorageState<CallLogRecord[]>(
    STORAGE_KEYS.CALL_LOGS,
    SEED_CALL_LOGS
  );
  const [expenses, setExpenses] = useLocalStorageState<ExpenseRecord[]>(
    STORAGE_KEYS.EXPENSES,
    SEED_EXPENSES
  );
  const [shops, setShops] = useLocalStorageState<string[]>(
    STORAGE_KEYS.SHOPS,
    INITIAL_SHOPS
  );
  const [salesmen, setSalesmen] = useLocalStorageState<string[]>(
    STORAGE_KEYS.SALESMEN,
    INITIAL_SALESMEN
  );
  const [cities, setCities] = useLocalStorageState<string[]>(
    STORAGE_KEYS.CITIES,
    INITIAL_CITIES
  );

  // Navigation states
  const [section, setSection] = useState<PrimarySection>('dealers');
  const [mobileScreen, setMobileScreen] = useState<'list' | 'form'>('list');
  const [activeForm, setActiveForm] = useState<ActiveFormKind>('dealer');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showListSearch, setShowListSearch] = useState(false);
  const [listSearchQuery, setListSearchQuery] = useState('');

  // Form states
  const [dealerForm, setDealerForm] = useState<DealerRecord>(createBlankDealer);
  const [editingDealerId, setEditingDealerId] = useState<string | null>(null);

  const [callForm, setCallForm] = useState<CallLogRecord>(createBlankCallLog);
  const [callStateCode, setCallStateCode] = useState<string>('');
  const [editingCallId, setEditingCallId] = useState<string | null>(null);

  const [expenseForm, setExpenseForm] =
    useState<ExpenseRecord>(createBlankExpense);

  const [dealerErrors, setDealerErrors] = useState<{
    dealerId?: boolean;
    shopName?: boolean;
    openingOutstanding?: boolean;
  }>({});
  const [callErrors, setCallErrors] = useState<{
    shopName?: boolean;
    salesmanName?: boolean;
    callOutcome?: boolean;
  }>({});
  const [expenseErrors, setExpenseErrors] = useState<{
    salesmanName?: boolean;
    amount?: boolean;
  }>({});

  const [activeModal, setActiveModal] = useState<
    'shop' | 'salesman' | 'outcome' | 'payment' | 'city' | null
  >(null);

  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  const handleSync = () => {
    setSyncing(true);
    setTimeout(() => {
      setSyncing(false);
      showToast('Synced locally.');
    }, 500);
  };

  const openNewFormForSection = (targetSection: PrimarySection) => {
    if (targetSection === 'visits') {
      setCallForm(createBlankCallLog());
      setCallStateCode('');
      setEditingCallId(null);
      setCallErrors({});
      setActiveForm('call');
    } else if (targetSection === 'expenses') {
      setExpenseForm(createBlankExpense());
      setExpenseErrors({});
      setActiveForm('expense');
    } else {
      setDealerForm(createBlankDealer());
      setEditingDealerId(null);
      setDealerErrors({});
      setActiveForm('dealer');
    }
    setMobileScreen('form');
  };

  const handleCancelForm = () => {
    if (activeForm === 'dealer') {
      setDealerForm(createBlankDealer());
      setEditingDealerId(null);
      setDealerErrors({});
    } else if (activeForm === 'call') {
      setCallForm(createBlankCallLog());
      setCallStateCode('');
      setEditingCallId(null);
      setCallErrors({});
    } else {
      setExpenseForm(createBlankExpense());
      setExpenseErrors({});
    }
    setMobileScreen('list');
  };

  const handleSaveForm = () => {
    if (activeForm === 'dealer') {
      const nextErrors: {
        dealerId?: boolean;
        shopName?: boolean;
        openingOutstanding?: boolean;
      } = {};
      if (!dealerForm.dealerId.trim()) nextErrors.dealerId = true;
      if (!dealerForm.shopName.trim()) nextErrors.shopName = true;
      if (Number.isNaN(dealerForm.openingOutstanding)) {
        nextErrors.openingOutstanding = true;
      }

      if (Object.keys(nextErrors).length > 0) {
        setDealerErrors(nextErrors);
        showToast('Please enter Dealer_ID and Shop_Name.');
        return;
      }

      setDealerErrors({});
      const now = new Date().toISOString();

      // Add Shop_Name & City_District to picklists if new
      const shopTrimmed = dealerForm.shopName.trim();
      if (
        shopTrimmed &&
        !shops.some((s) => s.toLowerCase() === shopTrimmed.toLowerCase())
      ) {
        setShops((prev) => [shopTrimmed, ...prev]);
      }
      const cityTrimmed = dealerForm.cityDistrict.trim().toUpperCase();
      if (
        cityTrimmed &&
        !cities.some((c) => c.toLowerCase() === cityTrimmed.toLowerCase())
      ) {
        setCities((prev) => [cityTrimmed, ...prev]);
      }

      if (editingDealerId) {
        setDealers((prev) =>
          prev.map((d) =>
            d.id === editingDealerId
              ? {
                  ...dealerForm,
                  cityDistrict: cityTrimmed || 'AGAR MALWA',
                  id: editingDealerId,
                  updatedAt: now,
                }
              : d
          )
        );
        showToast(`Updated ${shopTrimmed}`);
      } else {
        const newDealer: DealerRecord = {
          ...dealerForm,
          cityDistrict: cityTrimmed || 'AGAR MALWA',
          id: `dlr-${Date.now()}`,
          updatedAt: now,
        };
        setDealers((prev) => [newDealer, ...prev]);
        showToast(`Saved ${shopTrimmed}`);
      }

      setDealerForm(createBlankDealer());
      setEditingDealerId(null);
      setSection('dealers');
      setMobileScreen('list');
    } else if (activeForm === 'call') {
      const nextErrors: {
        shopName?: boolean;
        salesmanName?: boolean;
        callOutcome?: boolean;
      } = {};
      if (!callForm.shopName.trim()) nextErrors.shopName = true;
      if (!callForm.salesmanName.trim()) nextErrors.salesmanName = true;
      if (!callForm.callOutcome.trim()) nextErrors.callOutcome = true;

      if (Object.keys(nextErrors).length > 0) {
        setCallErrors(nextErrors);
        showToast('Select Salesman_Name, Shop_Name, and Call_Outcome.');
        return;
      }

      setCallErrors({});
      if (editingCallId) {
        setCallLogs((prev) =>
          prev.map((c) =>
            c.id === editingCallId ? { ...callForm, id: editingCallId } : c
          )
        );
        showToast(`Updated visit for ${callForm.shopName}`);
      } else {
        const newCall: CallLogRecord = {
          ...callForm,
          id: `call-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        setCallLogs((prev) => [newCall, ...prev]);
        showToast(`Saved call log: ${callForm.callOutcome}`);
      }

      setCallForm(createBlankCallLog());
      setCallStateCode('');
      setEditingCallId(null);
      setSection('visits');
      setMobileScreen('list');
    } else {
      const nextErrors: { salesmanName?: boolean; amount?: boolean } = {};
      if (!expenseForm.salesmanName.trim()) nextErrors.salesmanName = true;
      if (Number.isNaN(expenseForm.amount) || expenseForm.amount <= 0) {
        nextErrors.amount = true;
      }

      if (Object.keys(nextErrors).length > 0) {
        setExpenseErrors(nextErrors);
        showToast('Select Salesman_Name and enter Amount.');
        return;
      }

      setExpenseErrors({});
      const newExp: ExpenseRecord = {
        ...expenseForm,
        id: `exp-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setExpenses((prev) => [newExp, ...prev]);
      showToast(`Saved expense ₹${expenseForm.amount.toFixed(2)}`);
      setExpenseForm(createBlankExpense());
      setSection('expenses');
      setMobileScreen('list');
    }
  };

  const handleSelectDealer = (dealer: DealerRecord) => {
    setDealerForm({ ...dealer });
    setEditingDealerId(dealer.id);
    setDealerErrors({});
    setActiveForm('dealer');
    setMobileScreen('form');
  };

  const handleQuickLogCall = (dealer: DealerRecord) => {
    setCallForm({
      ...createBlankCallLog(),
      shopName: dealer.shopName,
      salesmanName: dealer.salesmanName,
      cityDistrict: dealer.cityDistrict,
      dealerType: dealer.dealerTier,
      buyerCategory: dealer.buyerCategory,
      gpsLocation: dealer.shopLatLong,
    });
    setCallStateCode(dealer.stateCode || '');
    setEditingCallId(null);
    setCallErrors({});
    setActiveForm('call');
    setMobileScreen('form');
  };

  const handleSelectCallLog = (call: CallLogRecord) => {
    setCallForm({ ...call });
    setEditingCallId(call.id);
    setCallErrors({});
    setActiveForm('call');
    setMobileScreen('form');
  };

  const handleModalConfirm = (selected: string) => {
    if (activeModal === 'shop') {
      const matchedDealer = dealers.find(
        (d) => d.shopName.toLowerCase() === selected.toLowerCase()
      );
      setCallForm((prev) => ({
        ...prev,
        shopName: selected,
        cityDistrict: matchedDealer?.cityDistrict || prev.cityDistrict,
        dealerType: matchedDealer?.dealerTier || prev.dealerType,
        buyerCategory: matchedDealer?.buyerCategory || prev.buyerCategory,
        gpsLocation: matchedDealer?.shopLatLong || prev.gpsLocation,
      }));
      if (matchedDealer?.stateCode) {
        setCallStateCode(matchedDealer.stateCode as StateCode);
      }
      setCallErrors((prev) => ({ ...prev, shopName: false }));
    } else if (activeModal === 'salesman') {
      if (activeForm === 'expense') {
        setExpenseForm((prev) => ({ ...prev, salesmanName: selected }));
        setExpenseErrors((prev) => ({ ...prev, salesmanName: false }));
      } else {
        setCallForm((prev) => ({ ...prev, salesmanName: selected }));
        setCallErrors((prev) => ({ ...prev, salesmanName: false }));
      }
    } else if (activeModal === 'outcome') {
      setCallForm((prev) => ({
        ...prev,
        callOutcome: selected as CallLogRecord['callOutcome'],
      }));
      setCallErrors((prev) => ({ ...prev, callOutcome: false }));
    } else if (activeModal === 'payment') {
      setCallForm((prev) => ({
        ...prev,
        paymentMode: selected as CallLogRecord['paymentMode'],
      }));
    } else if (activeModal === 'city') {
      setDealerForm((prev) => ({
        ...prev,
        cityDistrict: selected.toUpperCase(),
      }));
    }
    setActiveModal(null);
  };

  const listTitle =
    section === 'dealers'
      ? 'Dealer List'
      : section === 'visits'
      ? 'Daily Visit'
      : section === 'expenses'
      ? 'Expense'
      : 'Assistant';

  const formTitle =
    activeForm === 'dealer'
      ? '2 Dealer Master Form'
      : activeForm === 'call'
      ? '3 Daily Call Log Form'
      : '4 Daily Expense Form';

  const currentModalValue =
    activeModal === 'shop'
      ? callForm.shopName
      : activeModal === 'salesman'
      ? activeForm === 'expense'
        ? expenseForm.salesmanName
        : callForm.salesmanName
      : activeModal === 'outcome'
      ? callForm.callOutcome
      : activeModal === 'payment'
      ? callForm.paymentMode
      : dealerForm.cityDistrict;

  return (
    <div className="min-h-dvh lg:min-h-screen bg-white lg:bg-[#F5F6F8]">
      <div className="lg:max-w-7xl lg:mx-auto lg:px-6 lg:py-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:h-screen">
        {/* LEFT / MOBILE PRIMARY SHELL: Dealer List, Daily Visit, Expense, Assistant */}
        <section
          aria-label={listTitle}
          className={`${
            mobileScreen === 'list' ? 'flex' : 'hidden lg:flex'
          } relative flex-col h-dvh lg:h-full lg:col-span-5 bg-white lg:border lg:border-[#E2E4E8] lg:rounded-[6px] lg:shadow-sm overflow-hidden`}
        >
          {/* AppSheet List Top Bar */}
          <header className="h-[56px] px-2 bg-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="w-[44px] h-[44px] flex items-center justify-center text-[#202124] hover:bg-[#F1F3F4] rounded-full transition-colors shrink-0"
              >
                <Menu className="w-[22px] h-[22px]" />
              </button>
              <h1 className="text-[19px] font-normal text-[#202124] truncate pl-1">
                {listTitle}
              </h1>
            </div>

            <div className="flex items-center shrink-0">
              {section !== 'assistant' && (
                <button
                  type="button"
                  onClick={() => {
                    setShowListSearch((prev) => !prev);
                    if (showListSearch) setListSearchQuery('');
                  }}
                  aria-label="Toggle search"
                  className={`w-[44px] h-[44px] flex items-center justify-center rounded-full transition-colors ${
                    showListSearch
                      ? 'text-[#2B73C7] bg-[#EBF3FC]'
                      : 'text-[#202124] hover:bg-[#F1F3F4]'
                  }`}
                >
                  <Search className="w-[21px] h-[21px]" />
                </button>
              )}
              <button
                type="button"
                onClick={handleSync}
                aria-label="Sync records"
                className="w-[44px] h-[44px] flex items-center justify-center text-[#202124] hover:bg-[#F1F3F4] rounded-full transition-colors"
              >
                <RefreshCw
                  className={`w-[21px] h-[21px] ${
                    syncing ? 'animate-spin text-[#2B73C7]' : ''
                  }`}
                />
              </button>
            </div>
          </header>

          {/* Expandable Search Input */}
          {showListSearch && section !== 'assistant' && (
            <div className="px-4 pb-2.5 pt-1 border-b border-[#ECEEF1] bg-white shrink-0">
              <div className="relative">
                <input
                  type="text"
                  value={listSearchQuery}
                  onChange={(e) => setListSearchQuery(e.target.value)}
                  placeholder={`Search ${listTitle.toLowerCase()}...`}
                  autoFocus
                  className="w-full h-[40px] pl-3 pr-9 border border-[#C4C7CC] rounded-[4px] text-[14.5px] text-[#202124] focus:outline-none focus:border-[#2B73C7]"
                />
                {listSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setListSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#5F6368] hover:text-[#202124]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Scrollable List / Assistant Content */}
          <AppListViews
            section={section}
            searchQuery={listSearchQuery}
            dealers={dealers}
            callLogs={callLogs}
            expenses={expenses}
            onSelectDealer={handleSelectDealer}
            onQuickLogCall={handleQuickLogCall}
            onSelectCallLog={handleSelectCallLog}
            onDeleteCallLog={(id) => {
              setCallLogs((prev) => prev.filter((c) => c.id !== id));
              showToast('Call log removed.');
            }}
            onDeleteExpense={(id) => {
              setExpenses((prev) => prev.filter((e) => e.id !== id));
              showToast('Expense removed.');
            }}
            onNotify={showToast}
          />

          {/* Floating Blue + FAB */}
          <button
            type="button"
            onClick={() => openNewFormForSection(section)}
            aria-label="Add new entry"
            className="absolute bottom-[78px] right-4 z-20 w-[56px] h-[56px] rounded-[16px] bg-[#4B8FE2] hover:bg-[#3A7ED3] active:scale-95 text-white shadow-lg flex items-center justify-center transition-all"
          >
            <Plus className="w-[28px] h-[28px] stroke-[2.25]" />
          </button>

          {/* Bottom 3-Tab Navigation Bar */}
          <nav
            aria-label="Primary views"
            className="h-[64px] bg-white border-t border-[#E5E7EB] grid grid-cols-3 shrink-0 z-10"
          >
            <button
              type="button"
              onClick={() => {
                setSection('dealers');
                setShowListSearch(false);
                setListSearchQuery('');
              }}
              className="flex flex-col items-center justify-center gap-1 min-h-[44px]"
            >
              <span
                className={`px-4 py-1 rounded-full transition-colors ${
                  section === 'dealers' ? 'bg-[#D7E7FA]' : ''
                }`}
              >
                <Briefcase
                  className={`w-[20px] h-[20px] ${
                    section === 'dealers'
                      ? 'text-[#2B73C7]'
                      : 'text-[#3C4043]'
                  }`}
                />
              </span>
              <span
                className={`text-[12px] font-medium leading-none ${
                  section === 'dealers' ? 'text-[#2B73C7]' : 'text-[#3C4043]'
                }`}
              >
                Dealer List
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSection('visits');
                setShowListSearch(false);
                setListSearchQuery('');
                setActiveForm('call');
              }}
              className="flex flex-col items-center justify-center gap-1 min-h-[44px]"
            >
              <span
                className={`px-4 py-1 rounded-full transition-colors ${
                  section === 'visits' ? 'bg-[#D7E7FA]' : ''
                }`}
              >
                <List
                  className={`w-[20px] h-[20px] ${
                    section === 'visits'
                      ? 'text-[#2B73C7]'
                      : 'text-[#3C4043]'
                  }`}
                />
              </span>
              <span
                className={`text-[12px] font-medium leading-none ${
                  section === 'visits' ? 'text-[#2B73C7]' : 'text-[#3C4043]'
                }`}
              >
                Daily Visit
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSection('expenses');
                setShowListSearch(false);
                setListSearchQuery('');
                setActiveForm('expense');
              }}
              className="flex flex-col items-center justify-center gap-1 min-h-[44px]"
            >
              <span
                className={`px-4 py-1 rounded-full transition-colors ${
                  section === 'expenses' ? 'bg-[#D7E7FA]' : ''
                }`}
              >
                <List
                  className={`w-[20px] h-[20px] ${
                    section === 'expenses'
                      ? 'text-[#2B73C7]'
                      : 'text-[#3C4043]'
                  }`}
                />
              </span>
              <span
                className={`text-[12px] font-medium leading-none ${
                  section === 'expenses' ? 'text-[#2B73C7]' : 'text-[#3C4043]'
                }`}
              >
                Expense
              </span>
            </button>
          </nav>

          {/* Slide-out Navigation Drawer (Hamburger Menu) */}
          <AnimatePresence>
            {drawerOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => setDrawerOpen(false)}
                className="absolute inset-0 z-40 bg-black/40 flex"
              >
                <motion.aside
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-[268px] h-full bg-white shadow-xl flex flex-col"
                >
                  <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                    <span className="text-[17px] font-semibold text-[#202124]">
                      Field Sales App
                    </span>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      aria-label="Close menu"
                      className="p-1.5 text-[#5F6368] hover:text-[#202124] rounded-full"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="py-2 flex-1">
                    {(
                      [
                        {
                          id: 'dealers' as const,
                          label: 'Dealer List',
                          icon: Briefcase,
                        },
                        {
                          id: 'visits' as const,
                          label: 'Daily Visit',
                          icon: List,
                        },
                        {
                          id: 'expenses' as const,
                          label: 'Expense',
                          icon: List,
                        },
                        {
                          id: 'assistant' as const,
                          label: 'Assistant',
                          icon: MessageSquare,
                        },
                      ] as const
                    ).map((item) => {
                      const Icon = item.icon;
                      const active = section === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSection(item.id);
                            setDrawerOpen(false);
                          }}
                          className={`w-full px-5 py-3.5 flex items-center gap-4 text-[15px] transition-colors ${
                            active
                              ? 'bg-[#EBF3FC] text-[#2B73C7] font-medium'
                              : 'text-[#202124] hover:bg-[#F8F9FA]'
                          }`}
                        >
                          <Icon className="w-5 h-5 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}

                    <div className="my-2 border-t border-[#E5E7EB]" />

                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        openNewFormForSection('dealers');
                      }}
                      className="w-full px-5 py-3.5 flex items-center gap-4 text-[15px] text-[#202124] hover:bg-[#F8F9FA]"
                    >
                      <Plus className="w-5 h-5 text-[#2B73C7]" />
                      <span>2 Dealer Master Form</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        openNewFormForSection('visits');
                      }}
                      className="w-full px-5 py-3.5 flex items-center gap-4 text-[15px] text-[#202124] hover:bg-[#F8F9FA]"
                    >
                      <Plus className="w-5 h-5 text-[#2B73C7]" />
                      <span>3 Daily Call Log Form</span>
                    </button>
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* RIGHT / MOBILE FORM SCREEN: 2 Dealer Master Form | 3 Daily Call Log Form | Expense Form */}
        <section
          aria-label={formTitle}
          className={`${
            mobileScreen === 'form' ? 'flex' : 'hidden lg:flex'
          } flex-col h-dvh lg:h-full lg:col-span-7 bg-white lg:border lg:border-[#E2E4E8] lg:rounded-[6px] lg:shadow-sm overflow-hidden`}
        >
          {/* Form Top Bar */}
          <header className="h-[56px] px-2 bg-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileScreen('list')}
                aria-label="Back"
                className="w-[44px] h-[44px] flex items-center justify-center text-[#202124] hover:bg-[#F1F3F4] rounded-full transition-colors shrink-0"
              >
                <ArrowLeft className="w-[22px] h-[22px]" />
              </button>
              <h2 className="text-[19px] font-normal text-[#202124] truncate pl-1">
                {formTitle}
              </h2>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Desktop quick form switcher */}
              <div className="hidden lg:flex items-center gap-1 mr-1 bg-[#F1F3F4] p-1 rounded-[4px]">
                <button
                  type="button"
                  onClick={() => setActiveForm('dealer')}
                  className={`px-2.5 py-1 text-[12.5px] font-medium rounded-[3px] transition-colors ${
                    activeForm === 'dealer'
                      ? 'bg-white text-[#202124] shadow-xs'
                      : 'text-[#5F6368] hover:text-[#202124]'
                  }`}
                >
                  Dealer Form
                </button>
                <button
                  type="button"
                  onClick={() => setActiveForm('call')}
                  className={`px-2.5 py-1 text-[12.5px] font-medium rounded-[3px] transition-colors ${
                    activeForm === 'call'
                      ? 'bg-white text-[#202124] shadow-xs'
                      : 'text-[#5F6368] hover:text-[#202124]'
                  }`}
                >
                  Call Log Form
                </button>
                <button
                  type="button"
                  onClick={() => setActiveForm('expense')}
                  className={`px-2.5 py-1 text-[12.5px] font-medium rounded-[3px] transition-colors ${
                    activeForm === 'expense'
                      ? 'bg-white text-[#202124] shadow-xs'
                      : 'text-[#5F6368] hover:text-[#202124]'
                  }`}
                >
                  Expense
                </button>
              </div>

              <button
                type="button"
                onClick={handleSync}
                aria-label="Sync records"
                className="w-[44px] h-[44px] flex items-center justify-center text-[#202124] hover:bg-[#F1F3F4] rounded-full transition-colors"
              >
                <RefreshCw
                  className={`w-[21px] h-[21px] ${
                    syncing ? 'animate-spin text-[#2B73C7]' : ''
                  }`}
                />
              </button>
            </div>
          </header>

          {/* Centered Page 1 Tab with Blue Underline matching screenshots */}
          <div className="border-b border-[#E5E7EB] bg-white flex items-center justify-center shrink-0">
            <div className="relative px-6 py-2.5 text-[15px] font-medium text-[#2B73C7]">
              Page 1
              <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#2B73C7] rounded-t-full" />
            </div>
          </div>

          {/* Scrollable Form Body */}
          <div className="flex-1 overflow-y-auto px-4 py-4 bg-white">
            {activeForm === 'dealer' ? (
              <DealerMasterForm
                formData={dealerForm}
                onChange={setDealerForm}
                onOpenCityPicker={() => setActiveModal('city')}
                onNotify={showToast}
                validationErrors={dealerErrors}
              />
            ) : activeForm === 'call' ? (
              <CallLogForm
                formData={callForm}
                stateCode={callStateCode}
                onStateCodeChange={setCallStateCode}
                onChange={setCallForm}
                onOpenShopPicker={() => setActiveModal('shop')}
                onOpenSalesmanPicker={() => setActiveModal('salesman')}
                onOpenOutcomePicker={() => setActiveModal('outcome')}
                onOpenPaymentModePicker={() => setActiveModal('payment')}
                onNotify={showToast}
                validationErrors={callErrors}
              />
            ) : (
              <ExpenseForm
                formData={expenseForm}
                onChange={setExpenseForm}
                onOpenSalesmanPicker={() => setActiveModal('salesman')}
                validationErrors={expenseErrors}
              />
            )}
          </div>

          {/* Sticky Bottom Cancel | Save Bar */}
          <footer className="h-[54px] bg-white border-t border-[#E5E7EB] grid grid-cols-2 shrink-0">
            <button
              type="button"
              onClick={handleCancelForm}
              className="h-full flex items-center justify-center text-[16px] font-normal text-[#202124] hover:bg-[#F8F9FA] active:bg-[#F1F3F4] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveForm}
              className="h-full flex items-center justify-center text-[16px] font-semibold text-[#2B73C7] hover:bg-[#EBF3FC] active:bg-[#DCEAF9] transition-colors whitespace-nowrap"
            >
              Save
            </button>
          </footer>
        </section>
      </div>

      {/* AppSheet Radio Picker Modals */}
      <SelectionModal
        isOpen={activeModal === 'shop'}
        title="Shop_Name"
        options={shops}
        value={currentModalValue}
        searchable
        allowCustomAdd
        onAddCustom={(newShop) => setShops((prev) => [newShop, ...prev])}
        onConfirm={handleModalConfirm}
        onClose={() => setActiveModal(null)}
      />

      <SelectionModal
        isOpen={activeModal === 'salesman'}
        title="Salesman_Name"
        options={salesmen}
        value={currentModalValue}
        searchable
        allowCustomAdd
        onAddCustom={(newSalesman) =>
          setSalesmen((prev) => [newSalesman, ...prev])
        }
        onConfirm={handleModalConfirm}
        onClose={() => setActiveModal(null)}
      />

      <SelectionModal
        isOpen={activeModal === 'outcome'}
        title="Call_Outcome"
        options={CALL_OUTCOME_OPTIONS}
        value={currentModalValue}
        searchable={false}
        onConfirm={handleModalConfirm}
        onClose={() => setActiveModal(null)}
      />

      <SelectionModal
        isOpen={activeModal === 'payment'}
        title="Payment_Mode"
        options={PAYMENT_MODE_OPTIONS}
        value={currentModalValue}
        searchable={false}
        onConfirm={handleModalConfirm}
        onClose={() => setActiveModal(null)}
      />

      <SelectionModal
        isOpen={activeModal === 'city'}
        title="City_District"
        options={cities}
        value={currentModalValue}
        searchable
        allowCustomAdd
        onAddCustom={(newCity) =>
          setCities((prev) => [newCity.toUpperCase(), ...prev])
        }
        onConfirm={handleModalConfirm}
        onClose={() => setActiveModal(null)}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#202124] text-white px-4 py-2.5 rounded-[4px] shadow-lg flex items-center gap-2 text-[13.5px] whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4 text-[#8AB4F8] shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
