'use client';

import React, { useCallback, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ActiveFormTab, CallLogRecord, DealerRecord } from '@/lib/types';
import {
  CALL_OUTCOME_OPTIONS,
  DEFAULT_VISIT_ISO,
  INITIAL_SALESMEN,
  INITIAL_SHOPS,
  SEED_CALL_LOGS,
  SEED_DEALERS,
} from '@/lib/seed-data';
import DealerMasterForm from './DealerMasterForm';
import CallLogForm from './CallLogForm';
import SelectionModal from './SelectionModal';
import RecordsDirectory from './RecordsDirectory';

const STORAGE_KEYS = {
  DEALERS: 'dealer_master_records_v1',
  CALL_LOGS: 'dealer_call_logs_v1',
  SHOPS: 'dealer_shops_catalog_v1',
  SALESMEN: 'dealer_salesmen_catalog_v1',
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
    shopName: '',
    salesmanName: '',
    contactPhone: '',
    city: '',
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
    shopName: '',
    salesmanName: '',
    callOutcome: '',
    paymentCollected: 0.0,
    followUpDate: DEFAULT_VISIT_ISO,
    callNotes: '',
    nextAction: '',
    gpsLocation: '',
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
  const [shops, setShops] = useLocalStorageState<string[]>(
    STORAGE_KEYS.SHOPS,
    INITIAL_SHOPS
  );
  const [salesmen, setSalesmen] = useLocalStorageState<string[]>(
    STORAGE_KEYS.SALESMEN,
    INITIAL_SALESMEN
  );

  const [activeTab, setActiveTab] = useState<ActiveFormTab>('dealer');
  const [mobileView, setMobileView] = useState<'form' | 'directory'>('form');
  const [directoryTab, setDirectoryTab] = useState<'dealers' | 'calls'>(
    'dealers'
  );

  const [dealerForm, setDealerForm] = useState<DealerRecord>(createBlankDealer);
  const [editingDealerId, setEditingDealerId] = useState<string | null>(null);
  const [callForm, setCallForm] = useState<CallLogRecord>(createBlankCallLog);

  const [dealerErrors, setDealerErrors] = useState<{
    shopName?: boolean;
    openingOutstanding?: boolean;
  }>({});
  const [callErrors, setCallErrors] = useState<{
    shopName?: boolean;
    salesmanName?: boolean;
    callOutcome?: boolean;
  }>({});

  const [activeModal, setActiveModal] = useState<
    'shop' | 'salesman' | 'outcome' | null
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
      showToast('Synced records locally.');
    }, 500);
  };

  const handleCancel = () => {
    if (activeTab === 'dealer') {
      setDealerForm(createBlankDealer());
      setEditingDealerId(null);
      setDealerErrors({});
    } else {
      setCallForm(createBlankCallLog());
      setCallErrors({});
    }
    setMobileView('directory');
  };

  const handleSave = () => {
    if (activeTab === 'dealer') {
      const nextErrors: { shopName?: boolean; openingOutstanding?: boolean } =
        {};
      if (!dealerForm.shopName.trim()) {
        nextErrors.shopName = true;
      }
      if (Number.isNaN(dealerForm.openingOutstanding)) {
        nextErrors.openingOutstanding = true;
      }

      if (Object.keys(nextErrors).length > 0) {
        setDealerErrors(nextErrors);
        showToast('Please select Shop_Name before saving.');
        return;
      }

      setDealerErrors({});
      const now = new Date().toISOString();

      if (editingDealerId) {
        setDealers((prev) =>
          prev.map((d) =>
            d.id === editingDealerId
              ? { ...dealerForm, id: editingDealerId, updatedAt: now }
              : d
          )
        );
        showToast(`Updated ${dealerForm.shopName}`);
      } else {
        const newRecord: DealerRecord = {
          ...dealerForm,
          id: `dlr-${Date.now()}`,
          updatedAt: now,
        };
        setDealers((prev) => [newRecord, ...prev]);
        showToast(`Saved ${dealerForm.shopName}`);
      }

      setDealerForm(createBlankDealer());
      setEditingDealerId(null);
      setDirectoryTab('dealers');
    } else {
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
        showToast(
          'Please select Shop_Name, Salesman_Name, and Call_Outcome.'
        );
        return;
      }

      setCallErrors({});
      const newCall: CallLogRecord = {
        ...callForm,
        id: `call-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setCallLogs((prev) => [newCall, ...prev]);
      showToast(`Logged call: ${callForm.callOutcome}`);
      setCallForm(createBlankCallLog());
      setDirectoryTab('calls');
    }
  };

  const handleEditDealer = (dealer: DealerRecord) => {
    setDealerForm({ ...dealer });
    setEditingDealerId(dealer.id);
    setDealerErrors({});
    setActiveTab('dealer');
    setMobileView('form');
  };

  const handleLogCallForDealer = (dealer: DealerRecord) => {
    setCallForm({
      ...createBlankCallLog(),
      shopName: dealer.shopName,
      salesmanName: dealer.salesmanName,
      gpsLocation: dealer.shopLatLong,
    });
    setCallErrors({});
    setActiveTab('call');
    setMobileView('form');
  };

  const handleDeleteDealer = (id: string) => {
    setDealers((prev) => prev.filter((d) => d.id !== id));
    if (editingDealerId === id) {
      setDealerForm(createBlankDealer());
      setEditingDealerId(null);
    }
    showToast('Dealer removed.');
  };

  const handleDeleteCallLog = (id: string) => {
    setCallLogs((prev) => prev.filter((c) => c.id !== id));
    showToast('Call log removed.');
  };

  const currentModalValue =
    activeModal === 'shop'
      ? activeTab === 'dealer'
        ? dealerForm.shopName
        : callForm.shopName
      : activeModal === 'salesman'
      ? activeTab === 'dealer'
        ? dealerForm.salesmanName
        : callForm.salesmanName
      : callForm.callOutcome;

  const handleModalConfirm = (selected: string) => {
    if (activeModal === 'shop') {
      if (activeTab === 'dealer') {
        setDealerForm((prev) => ({ ...prev, shopName: selected }));
        setDealerErrors((prev) => ({ ...prev, shopName: false }));
      } else {
        setCallForm((prev) => ({ ...prev, shopName: selected }));
        setCallErrors((prev) => ({ ...prev, shopName: false }));
      }
    } else if (activeModal === 'salesman') {
      if (activeTab === 'dealer') {
        setDealerForm((prev) => ({ ...prev, salesmanName: selected }));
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
    }
    setActiveModal(null);
  };

  return (
    <div className="min-h-dvh lg:min-h-screen bg-white lg:bg-[#F5F6F8]">
      {/* Desktop 2-Column Layout + Mobile Fullscreen Edge-to-Edge Switch */}
      <div className="lg:max-w-7xl lg:mx-auto lg:px-6 lg:py-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:h-screen">
        {/* Left Column: Active AppSheet Form (Visible always on Desktop, or when mobileView === 'form') */}
        <section
          aria-label="Form Editor"
          className={`${
            mobileView === 'form' ? 'flex' : 'hidden lg:flex'
          } flex-col h-dvh lg:h-full lg:col-span-6 xl:col-span-5 bg-white lg:border lg:border-[#E2E4E8] lg:rounded-[6px] lg:shadow-sm overflow-hidden`}
        >
          {/* AppSheet Top Bar */}
          <header className="h-[56px] px-2 bg-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileView('directory')}
                aria-label="Back to Dealer Directory"
                className="w-[44px] h-[44px] flex items-center justify-center text-[#202124] hover:bg-[#F1F3F4] rounded-full transition-colors shrink-0"
              >
                <ArrowLeft className="w-[22px] h-[22px]" />
              </button>
              <h1 className="text-[19px] font-normal text-[#202124] truncate pl-1">
                {activeTab === 'dealer'
                  ? editingDealerId
                    ? 'Edit Dealer Master Form'
                    : '2 Dealer Master Form'
                  : 'Call Log Form'}
              </h1>
            </div>

            <button
              type="button"
              onClick={handleSync}
              aria-label="Sync records"
              title="Sync records"
              className="w-[44px] h-[44px] flex items-center justify-center text-[#202124] hover:bg-[#F1F3F4] rounded-full transition-colors shrink-0"
            >
              <RefreshCw
                className={`w-[21px] h-[21px] ${
                  syncing ? 'animate-spin text-[#2B73C7]' : ''
                }`}
              />
            </button>
          </header>

          {/* Page 1 / Call Log Tab Strip */}
          <nav
            aria-label="Form sections"
            className="border-b border-[#E5E7EB] bg-white flex items-center justify-center gap-8 shrink-0"
          >
            <button
              type="button"
              onClick={() => setActiveTab('dealer')}
              className={`relative px-4 py-3 text-[15px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'dealer'
                  ? 'text-[#2B73C7]'
                  : 'text-[#5F6368] hover:text-[#202124]'
              }`}
            >
              Page 1
              {activeTab === 'dealer' && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#2B73C7] rounded-t-full" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('call')}
              className={`relative px-4 py-3 text-[15px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'call'
                  ? 'text-[#2B73C7]'
                  : 'text-[#5F6368] hover:text-[#202124]'
              }`}
            >
              Call Log
              {activeTab === 'call' && (
                <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#2B73C7] rounded-t-full" />
              )}
            </button>
          </nav>

          {/* Scrollable Form Body */}
          <div className="flex-1 overflow-y-auto px-4 py-4 bg-white">
            {activeTab === 'dealer' ? (
              <DealerMasterForm
                formData={dealerForm}
                onChange={setDealerForm}
                onOpenShopPicker={() => setActiveModal('shop')}
                onOpenSalesmanPicker={() => setActiveModal('salesman')}
                onNotify={showToast}
                validationErrors={dealerErrors}
              />
            ) : (
              <CallLogForm
                formData={callForm}
                onChange={setCallForm}
                onOpenShopPicker={() => setActiveModal('shop')}
                onOpenSalesmanPicker={() => setActiveModal('salesman')}
                onOpenOutcomePicker={() => setActiveModal('outcome')}
                onNotify={showToast}
                validationErrors={callErrors}
              />
            )}
          </div>

          {/* Sticky Bottom Cancel | Save Bar */}
          <footer className="h-[54px] bg-white border-t border-[#E5E7EB] grid grid-cols-2 shrink-0">
            <button
              type="button"
              onClick={handleCancel}
              className="h-full flex items-center justify-center text-[16px] font-normal text-[#202124] hover:bg-[#F8F9FA] active:bg-[#F1F3F4] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-full flex items-center justify-center text-[16px] font-semibold text-[#2B73C7] hover:bg-[#EBF3FC] active:bg-[#DCEAF9] transition-colors whitespace-nowrap"
            >
              Save
            </button>
          </footer>
        </section>

        {/* Right Column: Saved Dealers & Call Logs Directory */}
        <section
          aria-label="Saved Records Directory"
          className={`${
            mobileView === 'directory' ? 'flex' : 'hidden lg:flex'
          } flex-col h-dvh lg:h-full lg:col-span-6 xl:col-span-7 bg-white lg:border lg:border-[#E2E4E8] lg:rounded-[6px] lg:shadow-sm overflow-hidden`}
        >
          {/* Mobile Directory Top Bar */}
          <div className="lg:hidden h-[56px] px-2 border-b border-[#E5E7EB] bg-white flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={() => setMobileView('form')}
              aria-label="Return to Form"
              className="w-[44px] h-[44px] flex items-center justify-center text-[#202124] hover:bg-[#F1F3F4] rounded-full transition-colors"
            >
              <ArrowLeft className="w-[22px] h-[22px]" />
            </button>
            <span className="text-[18px] font-medium text-[#202124]">
              Saved Records
            </span>
            <button
              type="button"
              onClick={handleSync}
              aria-label="Sync records"
              className="w-[44px] h-[44px] flex items-center justify-center text-[#202124] hover:bg-[#F1F3F4] rounded-full transition-colors"
            >
              <RefreshCw
                className={`w-[20px] h-[20px] ${
                  syncing ? 'animate-spin text-[#2B73C7]' : ''
                }`}
              />
            </button>
          </div>

          <div className="flex-1 min-h-0">
            <RecordsDirectory
              dealers={dealers}
              callLogs={callLogs}
              activeDirectoryTab={directoryTab}
              onDirectoryTabChange={setDirectoryTab}
              onEditDealer={handleEditDealer}
              onLogCallForDealer={handleLogCallForDealer}
              onDeleteDealer={handleDeleteDealer}
              onDeleteCallLog={handleDeleteCallLog}
              onNewDealer={() => {
                setDealerForm(createBlankDealer());
                setEditingDealerId(null);
                setDealerErrors({});
                setActiveTab('dealer');
                setMobileView('form');
              }}
              onNewCallLog={() => {
                setCallForm(createBlankCallLog());
                setCallErrors({});
                setActiveTab('call');
                setMobileView('form');
              }}
              editingDealerId={editingDealerId}
            />
          </div>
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

      {/* Non-intrusive Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-16 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#202124] text-white px-4 py-2.5 rounded-[4px] shadow-lg flex items-center gap-2 text-[13.5px] whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4 text-[#8AB4F8] shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
