'use client';

import React, { useCallback, useState, useSyncExternalStore } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  FileSpreadsheet,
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
import type { User } from 'firebase/auth';
import DealerMasterForm from './DealerMasterForm';
import CallLogForm from './CallLogForm';
import ExpenseForm from './ExpenseForm';
import SelectionModal from './SelectionModal';
import AppListViews from './AppListViews';
import GoogleSheetModal from './GoogleSheetModal';
import ConfirmDialog from './ConfirmDialog';
import {
  GOOGLE_SHEET_URL_STORAGE_KEY,
  fetchAllFromGoogleSheet,
  postToGoogleSheet,
  saveConfiguredSheetUrl,
} from '@/lib/google-sheets';
import {
  clearCachedToken,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from '@/lib/google-auth';
import {
  CALL_HEADERS,
  DEALER_HEADERS,
  DriveSpreadsheetFile,
  EXPENSE_HEADERS,
  SHEET_TABS,
  SPREADSHEET_ID_STORAGE_KEY,
  SPREADSHEET_NAME_STORAGE_KEY,
  SheetsAuthError,
  callToValues,
  createDealerSpreadsheet,
  dealerToValues,
  expenseToValues,
  listUserSpreadsheets,
  readAllFromSpreadsheet,
  writeAllToSpreadsheet,
  writeTabToSpreadsheet,
} from '@/lib/google-sheets-api';

const STORAGE_KEYS = {
  DEALERS: 'dealer_master_records_v2',
  CALL_LOGS: 'dealer_call_logs_v2',
  EXPENSES: 'dealer_expenses_v2',
  SHOPS: 'dealer_shops_catalog_v2',
  SALESMEN: 'dealer_salesmen_catalog_v2',
  CITIES: 'dealer_cities_catalog_v2',
};

const D1_STORAGE_KEYS = new Set(Object.values(STORAGE_KEYS));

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
        if (D1_STORAGE_KEYS.has(key)) {
          void fetch('/api/data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, value: next }),
          }).then((response) => {
            if (!response.ok) throw new Error('D1 save failed');
          }).catch(() => {
            window.dispatchEvent(new CustomEvent('d1-sync-error'));
          });
        }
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
    visitDate: new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10),
    tourRouteName: '',
    stateCode: '',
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
    shopPhoto: '',
    remarks: '',
    dispatchSent: '',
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
    tourRouteName: '',
    stateCode: '',
    odoStartKm: null,
    odoEndKm: null,
    fuelExpense: 0,
    hotelFoodExpense: 0,
    odoBillPhoto: '',
    gpsCheckIn: '',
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
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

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

  const [sheetUrl, setSheetUrl] = useLocalStorageState<string>(
    GOOGLE_SHEET_URL_STORAGE_KEY,
    (process.env.NEXT_PUBLIC_GOOGLE_SHEET_URL || '').trim()
  );
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] =
    useLocalStorageState<string>(SPREADSHEET_ID_STORAGE_KEY, '');
  const [selectedSpreadsheetName, setSelectedSpreadsheetName] =
    useLocalStorageState<string>(SPREADSHEET_NAME_STORAGE_KEY, '');
  const [sheetModalOpen, setSheetModalOpen] = useState(false);

  // In-memory OAuth state (tokens never stored in localStorage/sessionStorage)
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [spreadsheets, setSpreadsheets] = useState<DriveSpreadsheetFile[]>([]);
  const [loadingSheets, setLoadingSheets] = useState(false);

  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    destructive?: boolean;
    action: () => Promise<void>;
  } | null>(null);

  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  const initialSnapshotRef = React.useRef<Record<string, unknown>>({
    [STORAGE_KEYS.DEALERS]: dealers,
    [STORAGE_KEYS.CALL_LOGS]: callLogs,
    [STORAGE_KEYS.EXPENSES]: expenses,
    [STORAGE_KEYS.SHOPS]: shops,
    [STORAGE_KEYS.SALESMEN]: salesmen,
    [STORAGE_KEYS.CITIES]: cities,
  });

  React.useEffect(() => {
    let active = true;
    const localSnapshot = initialSnapshotRef.current;

    const hydrateFromServer = async () => {
      const response = await fetch('/api/data', { cache: 'no-store' });
      if (!response.ok) throw new Error('Could not load saved data.');
      const result = (await response.json()) as { data?: Record<string, unknown> };
      const serverData = result.data || {};

      for (const key of Object.values(STORAGE_KEYS)) {
        if (!active) return;
        let value = serverData[key];
        if (Object.prototype.hasOwnProperty.call(serverData, key)) {
          const serialized = JSON.stringify(value);
          window.localStorage.setItem(key, serialized);
          rawCache.set(key, serialized);
          parsedCache.set(key, value);
          window.dispatchEvent(new CustomEvent('local-store-change', { detail: key }));
        } else {
          const raw = window.localStorage.getItem(key);
          if (raw !== null) {
            try {
              value = JSON.parse(raw);
            } catch {
              value = localSnapshot[key];
            }
          } else {
            value = localSnapshot[key];
          }
          const saveResponse = await fetch('/api/data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, value }),
          });
          if (!saveResponse.ok) throw new Error('Could not initialize saved data.');
        }
      }
    };

    void hydrateFromServer().catch(() => {
      if (active) showToast('Server sync unavailable. Using local records.');
    });
    const handleSyncError = () => showToast('Server save failed. Saved locally.');
    window.addEventListener('d1-sync-error', handleSyncError);
    return () => {
      active = false;
      window.removeEventListener('d1-sync-error', handleSyncError);
    };
  }, [showToast]);

  const handleSheetsError = useCallback(
    (err: unknown, fallbackMessage: string) => {
      if (err instanceof SheetsAuthError) {
        clearCachedToken();
        setGoogleToken(null);
        setAuthNotice('Google session expired. Please sign in again.');
        setSheetModalOpen(true);
        showToast('Google session expired — sign in again.');
        return;
      }
      showToast(err instanceof Error ? err.message : fallbackMessage);
    },
    [showToast]
  );

  React.useEffect(() => {
    const unsub = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
        setAuthNotice(null);
      },
      (user) => {
        setGoogleUser(user);
        setGoogleToken(null);
      }
    );
    return () => unsub();
  }, []);

  const applySheetSnapshot = useCallback(
    (data: {
      dealers: DealerRecord[];
      callLogs: CallLogRecord[];
      expenses: ExpenseRecord[];
    }) => {
      if (data.dealers.length > 0) {
        setDealers(data.dealers);
        const sheetShops = data.dealers.map((d) => d.shopName).filter(Boolean);
        setShops((prev) => Array.from(new Set([...sheetShops, ...prev])));
        const sheetCities = data.dealers
          .map((d) => d.cityDistrict.toUpperCase())
          .filter(Boolean);
        setCities((prev) => Array.from(new Set([...sheetCities, ...prev])));
      }
      if (data.callLogs.length > 0) {
        setCallLogs((previous) => data.callLogs.map((call) => ({
          ...call,
          shopPhoto: call.shopPhoto || previous.find((saved) =>
            saved.callId === call.callId && saved.shopName === call.shopName
          )?.shopPhoto || '',
        })));
      }
      if (data.expenses.length > 0) {
        setExpenses((previous) => data.expenses.map((expense) => ({
          ...expense,
          odoBillPhoto: expense.odoBillPhoto || previous.find((saved) =>
            saved.expenseId === expense.expenseId
          )?.odoBillPhoto || '',
        })));
      }
    },
    [setDealers, setShops, setCities, setCallLogs, setExpenses]
  );

  React.useEffect(() => {
    const activeUrl = sheetUrl.trim();
    if (!activeUrl) return;
    let cancelled = false;
    fetchAllFromGoogleSheet(activeUrl)
      .then((data) => {
        if (!cancelled) {
          applySheetSnapshot(data);
        }
      })
      .catch(() => {
        // Keep cached local records if sheet is temporarily unreachable
      });
    return () => {
      cancelled = true;
    };
  }, [sheetUrl, applySheetSnapshot]);

  const refreshSpreadsheets = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || googleToken;
      if (!token) return;
      setLoadingSheets(true);
      try {
        const files = await listUserSpreadsheets(token);
        setSpreadsheets(files);
      } catch (err) {
        handleSheetsError(err, 'Could not load Google Spreadsheets.');
      } finally {
        setLoadingSheets(false);
      }
    },
    [googleToken, handleSheetsError]
  );

  const handleSignInGoogle = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const res = await googleSignIn();
      if (!res) return;
      setGoogleUser(res.user);
      setGoogleToken(res.accessToken);
      await refreshSpreadsheets(res.accessToken);
      if (selectedSpreadsheetId) {
        try {
          const snap = await readAllFromSpreadsheet(
            res.accessToken,
            selectedSpreadsheetId
          );
          applySheetSnapshot(snap);
          showToast(`Synced with "${snap.title}"`);
        } catch (err) {
          handleSheetsError(err, 'Connected Google account.');
        }
      } else {
        showToast('Signed in with Google.');
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthNotice(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOutGoogle = async () => {
    await logoutGoogle();
    setGoogleUser(null);
    setGoogleToken(null);
    setSpreadsheets([]);
    showToast('Signed out of Google Account.');
  };

  const handleSelectSpreadsheet = async (sheet: DriveSpreadsheetFile) => {
    if (!googleToken) return;
    try {
      const snap = await readAllFromSpreadsheet(googleToken, sheet.id);
      setSelectedSpreadsheetId(sheet.id);
      setSelectedSpreadsheetName(snap.title || sheet.name);
      const hasSheetRows =
        snap.dealers.length > 0 ||
        snap.callLogs.length > 0 ||
        snap.expenses.length > 0;
      if (hasSheetRows) {
        applySheetSnapshot(snap);
        showToast(`Loaded "${snap.title || sheet.name}"`);
      } else {
        setSheetModalOpen(false);
        setPendingConfirm({
          title: 'Initialize Empty Google Sheet?',
          message: `"${snap.title || sheet.name}" has no CRM records yet. Push your current Dealers, Daily Visits, and Expenses to this Google Sheet?`,
          confirmLabel: 'Push Records',
          action: async () => {
            await writeAllToSpreadsheet(
              googleToken,
              sheet.id,
              dealers,
              callLogs,
              expenses
            );
            showToast(`Initialized "${snap.title || sheet.name}"`);
          },
        });
      }
    } catch (err) {
      handleSheetsError(err, 'Could not connect to Google Sheet.');
    }
  };

  const handleCreateSpreadsheet = async (title: string) => {
    if (!googleToken) return;
    try {
      const created = await createDealerSpreadsheet(googleToken, title);
      setSelectedSpreadsheetId(created.id);
      setSelectedSpreadsheetName(created.name);
      await refreshSpreadsheets(googleToken);
      setSheetModalOpen(false);
      setPendingConfirm({
        title: 'Populate New Google Sheet?',
        message: `Created "${created.name}". Push your current Dealers, Daily Visits, and Expenses to the new sheet now?`,
        confirmLabel: 'Push Records',
        action: async () => {
          await writeAllToSpreadsheet(
            googleToken,
            created.id,
            dealers,
            callLogs,
            expenses
          );
          showToast(`Saved records to "${created.name}"`);
        },
      });
    } catch (err) {
      handleSheetsError(err, 'Could not create Google Sheet.');
    }
  };

  const handlePullFromGoogleApi = async () => {
    if (!googleToken || !selectedSpreadsheetId) return;
    try {
      const snap = await readAllFromSpreadsheet(
        googleToken,
        selectedSpreadsheetId
      );
      applySheetSnapshot(snap);
      showToast(`Synced from "${snap.title || selectedSpreadsheetName}"`);
    } catch (err) {
      handleSheetsError(err, 'Failed to read Google Sheet.');
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    if (googleToken && selectedSpreadsheetId) {
      try {
        const snap = await readAllFromSpreadsheet(
          googleToken,
          selectedSpreadsheetId
        );
        applySheetSnapshot(snap);
        showToast(`Synced with "${snap.title || selectedSpreadsheetName}"`);
      } catch (err) {
        handleSheetsError(err, 'Google Sheet sync failed — showing local records.');
      } finally {
        setSyncing(false);
      }
      return;
    }

    const activeUrl = sheetUrl.trim();
    if (activeUrl) {
      try {
        const data = await fetchAllFromGoogleSheet(activeUrl);
        applySheetSnapshot(data);
        showToast('Synced with Google Sheet.');
      } catch {
        showToast('Sheet unreachable — showing local records.');
      } finally {
        setSyncing(false);
      }
      return;
    }

    setTimeout(() => {
      setSyncing(false);
      showToast('Synced locally.');
    }, 450);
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
      setEditingExpenseId(null);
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
      setEditingExpenseId(null);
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

      let savedDealer: DealerRecord;
      let nextDealers: DealerRecord[];
      if (editingDealerId) {
        savedDealer = {
          ...dealerForm,
          cityDistrict: cityTrimmed || 'AGAR MALWA',
          id: editingDealerId,
          updatedAt: now,
        };
        nextDealers = dealers.map((d) =>
          d.id === editingDealerId ? savedDealer : d
        );
      } else {
        savedDealer = {
          ...dealerForm,
          cityDistrict: cityTrimmed || 'AGAR MALWA',
          id: `dlr-${Date.now()}`,
          updatedAt: now,
        };
        nextDealers = [savedDealer, ...dealers];
      }
      setDealers(nextDealers);

      if (googleToken && selectedSpreadsheetId) {
        const sheetName = selectedSpreadsheetName || 'Google Sheet';
        showToast(`Saved ${shopTrimmed} locally`);
        setPendingConfirm({
          title: 'Sync Dealer to Google Sheet?',
          message: `Write changes for "${shopTrimmed}" to "${sheetName}" (${SHEET_TABS.DEALERS} tab)?`,
          confirmLabel: 'Sync to Sheet',
          action: async () => {
            await writeTabToSpreadsheet(
              googleToken,
              selectedSpreadsheetId,
              SHEET_TABS.DEALERS,
              DEALER_HEADERS,
              nextDealers.map(dealerToValues)
            );
            showToast(`Synced ${shopTrimmed} to Google Sheet`);
          },
        });
      } else if (sheetUrl.trim()) {
        showToast(`Saving ${shopTrimmed} to Google Sheet...`);
        void postToGoogleSheet(sheetUrl.trim(), {
          action: 'upsertDealer',
          record: savedDealer,
        })
          .then(() => showToast(`Saved ${shopTrimmed} to Google Sheet`))
          .catch(() => showToast(`Saved ${shopTrimmed} locally (Sheet sync failed)`));
      } else {
        showToast(
          editingDealerId ? `Updated ${shopTrimmed}` : `Saved ${shopTrimmed}`
        );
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
      let savedCall: CallLogRecord;
      let nextCalls: CallLogRecord[];
      if (editingCallId) {
        savedCall = { ...callForm, stateCode: callStateCode, id: editingCallId };
        nextCalls = callLogs.map((c) =>
          c.id === editingCallId ? savedCall : c
        );
      } else {
        savedCall = {
          ...callForm,
          stateCode: callStateCode,
          id: `call-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        nextCalls = [savedCall, ...callLogs];
      }
      setCallLogs(nextCalls);

      if (googleToken && selectedSpreadsheetId) {
        const sheetName = selectedSpreadsheetName || 'Google Sheet';
        showToast(`Saved visit locally`);
        setPendingConfirm({
          title: 'Sync Visit to Google Sheet?',
          message: `Write call log for "${callForm.shopName}" to "${sheetName}" (${SHEET_TABS.CALLS} tab)?`,
          confirmLabel: 'Sync to Sheet',
          action: async () => {
            await writeTabToSpreadsheet(
              googleToken,
              selectedSpreadsheetId,
              SHEET_TABS.CALLS,
              CALL_HEADERS,
              nextCalls.map(callToValues)
            );
            showToast(`Synced to Google Sheet: ${callForm.callOutcome}`);
          },
        });
      } else if (sheetUrl.trim()) {
        showToast('Saving call log to Google Sheet...');
        void postToGoogleSheet(sheetUrl.trim(), {
          action: 'upsertCall',
          record: { ...savedCall, stateCode: callStateCode },
        })
          .then(() => showToast(`Saved to Google Sheet: ${callForm.callOutcome}`))
          .catch(() => showToast('Saved locally (Sheet sync failed)'));
      } else {
        showToast(
          editingCallId
            ? `Updated visit for ${callForm.shopName}`
            : `Saved call log: ${callForm.callOutcome}`
        );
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
      if (expenseForm.odoStartKm != null && expenseForm.odoEndKm != null && expenseForm.odoEndKm < expenseForm.odoStartKm) {
        showToast('Odo_End_KM must be at least Odo_Start_KM.');
        return;
      }

      setExpenseErrors({});
      let newExp: ExpenseRecord;
      let nextExpenses: ExpenseRecord[];
      if (editingExpenseId) {
        newExp = { ...expenseForm, id: editingExpenseId };
        nextExpenses = expenses.map((e) =>
          e.id === editingExpenseId ? newExp : e
        );
      } else {
        newExp = {
          ...expenseForm,
          id: `exp-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        nextExpenses = [newExp, ...expenses];
      }
      setExpenses(nextExpenses);

      if (googleToken && selectedSpreadsheetId) {
        const sheetName = selectedSpreadsheetName || 'Google Sheet';
        showToast(`Saved expense ₹${expenseForm.amount.toFixed(2)} locally`);
        setPendingConfirm({
          title: 'Sync Expense to Google Sheet?',
          message: `Write expense ₹${expenseForm.amount.toFixed(2)} to "${sheetName}" (${SHEET_TABS.EXPENSES} tab)?`,
          confirmLabel: 'Sync to Sheet',
          action: async () => {
            await writeTabToSpreadsheet(
              googleToken,
              selectedSpreadsheetId,
              SHEET_TABS.EXPENSES,
              EXPENSE_HEADERS,
              nextExpenses.map(expenseToValues)
            );
            showToast(
              `Synced expense ₹${expenseForm.amount.toFixed(2)} to Google Sheet`
            );
          },
        });
      } else if (sheetUrl.trim()) {
        void postToGoogleSheet(sheetUrl.trim(), {
          action: 'upsertExpense',
          record: newExp,
        })
          .then(() =>
            showToast(`Saved expense ₹${expenseForm.amount.toFixed(2)} to Google Sheet`)
          )
          .catch(() =>
            showToast(`Saved expense ₹${expenseForm.amount.toFixed(2)} locally`)
          );
      } else {
        showToast(
          editingExpenseId
            ? `Updated expense ₹${expenseForm.amount.toFixed(2)}`
            : `Saved expense ₹${expenseForm.amount.toFixed(2)}`
        );
      }

      setExpenseForm(createBlankExpense());
      setEditingExpenseId(null);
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
    setCallStateCode(call.stateCode || '');
    setEditingCallId(call.id);
    setCallErrors({});
    setActiveForm('call');
    setMobileScreen('form');
  };

  const handleSelectExpense = (expense: ExpenseRecord) => {
    setExpenseForm({ ...expense });
    setEditingExpenseId(expense.id);
    setExpenseErrors({});
    setActiveForm('expense');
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
            onSelectExpense={handleSelectExpense}
            onDeleteCallLog={(id) => {
              if (googleToken && selectedSpreadsheetId) {
                const target = callLogs.find((c) => c.id === id);
                setPendingConfirm({
                  title: 'Delete Visit from Google Sheet?',
                  message: `Remove visit for "${target?.shopName || 'this dealer'}" from both local records and "${selectedSpreadsheetName || 'Google Sheet'}"?`,
                  confirmLabel: 'Delete',
                  destructive: true,
                  action: async () => {
                    const nextCalls = callLogs.filter((c) => c.id !== id);
                    setCallLogs(nextCalls);
                    await writeTabToSpreadsheet(
                      googleToken,
                      selectedSpreadsheetId,
                      SHEET_TABS.CALLS,
                      CALL_HEADERS,
                      nextCalls.map(callToValues)
                    );
                    showToast('Call log deleted from Google Sheet.');
                  },
                });
                return;
              }
              setCallLogs((prev) => prev.filter((c) => c.id !== id));
              if (sheetUrl.trim()) {
                void postToGoogleSheet(sheetUrl.trim(), {
                  action: 'deleteCall',
                  id,
                }).catch(() => {});
              }
              showToast('Call log removed.');
            }}
            onDeleteExpense={(id) => {
              if (googleToken && selectedSpreadsheetId) {
                const target = expenses.find((e) => e.id === id);
                setPendingConfirm({
                  title: 'Delete Expense from Google Sheet?',
                  message: `Remove expense (${target?.category || 'Entry'} ₹${target?.amount ?? 0}) from both local records and "${selectedSpreadsheetName || 'Google Sheet'}"?`,
                  confirmLabel: 'Delete',
                  destructive: true,
                  action: async () => {
                    const nextExpenses = expenses.filter((e) => e.id !== id);
                    setExpenses(nextExpenses);
                    await writeTabToSpreadsheet(
                      googleToken,
                      selectedSpreadsheetId,
                      SHEET_TABS.EXPENSES,
                      EXPENSE_HEADERS,
                      nextExpenses.map(expenseToValues)
                    );
                    showToast('Expense deleted from Google Sheet.');
                  },
                });
                return;
              }
              setExpenses((prev) => prev.filter((e) => e.id !== id));
              if (sheetUrl.trim()) {
                void postToGoogleSheet(sheetUrl.trim(), {
                  action: 'deleteExpense',
                  id,
                }).catch(() => {});
              }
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

                    <div className="my-2 border-t border-[#E5E7EB]" />

                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        setSheetModalOpen(true);
                      }}
                      className="w-full px-5 py-3.5 flex items-center justify-between text-[15px] text-[#202124] hover:bg-[#F8F9FA]"
                    >
                      <span className="flex items-center gap-4">
                        <FileSpreadsheet className="w-5 h-5 text-[#188038]" />
                        <span>Google Sheet Sync</span>
                      </span>
                      <span className="text-[12px] text-[#5F6368]">
                        {(googleToken && selectedSpreadsheetId) || sheetUrl
                          ? 'Connected'
                          : 'Setup'}
                      </span>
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
                onNotify={showToast}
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

      {/* Google Sheet Integration Modal (Google OAuth + Sheets API & Apps Script URL) */}
      <GoogleSheetModal
        isOpen={sheetModalOpen}
        onClose={() => setSheetModalOpen(false)}
        googleUser={googleUser}
        googleToken={googleToken}
        isSigningIn={isSigningIn}
        authNotice={authNotice}
        spreadsheets={spreadsheets}
        loadingSheets={loadingSheets}
        selectedSpreadsheetId={selectedSpreadsheetId}
        selectedSpreadsheetName={selectedSpreadsheetName}
        onSignInGoogle={handleSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
        onRefreshSpreadsheets={() => refreshSpreadsheets()}
        onSelectSpreadsheet={handleSelectSpreadsheet}
        onCreateSpreadsheet={handleCreateSpreadsheet}
        onPullFromGoogleApi={handlePullFromGoogleApi}
        onRequestPushToGoogleApi={() => {
          if (!googleToken || !selectedSpreadsheetId) return;
          setPendingConfirm({
            title: 'Push All Local Data to Google Sheet?',
            message: `This will overwrite the ${SHEET_TABS.DEALERS}, ${SHEET_TABS.CALLS}, and ${SHEET_TABS.EXPENSES} tabs in "${selectedSpreadsheetName || 'Google Sheet'}" with your local records.`,
            confirmLabel: 'Overwrite Sheet',
            destructive: true,
            action: async () => {
              await writeAllToSpreadsheet(
                googleToken,
                selectedSpreadsheetId,
                dealers,
                callLogs,
                expenses
              );
              showToast(
                `Uploaded all records to "${selectedSpreadsheetName || 'Google Sheet'}"`
              );
            },
          });
        }}
        onDisconnectSpreadsheet={() => {
          setSelectedSpreadsheetId('');
          setSelectedSpreadsheetName('');
          showToast('Spreadsheet unselected.');
        }}
        currentWebhookUrl={sheetUrl}
        onSaveAndPullWebhook={async (url) => {
          const data = await fetchAllFromGoogleSheet(url);
          saveConfiguredSheetUrl(url);
          setSheetUrl(url);
          applySheetSnapshot(data);
          showToast('Connected and synced with Google Sheet.');
        }}
        onPushAllWebhook={async (url) => {
          await postToGoogleSheet(url, {
            action: 'syncAll',
            dealers,
            callLogs,
            expenses,
          });
          saveConfiguredSheetUrl(url);
          setSheetUrl(url);
          showToast('Uploaded all local records to Google Sheet.');
        }}
        onDisconnectWebhook={() => {
          saveConfiguredSheetUrl('');
          setSheetUrl('');
          showToast('Google Sheet URL disconnected.');
        }}
      />

      {/* Explicit Confirmation Dialog before Google Sheet API Mutations / Deletions */}
      <ConfirmDialog
        isOpen={pendingConfirm !== null}
        title={pendingConfirm?.title || ''}
        message={pendingConfirm?.message || ''}
        confirmLabel={pendingConfirm?.confirmLabel || 'Confirm'}
        destructive={pendingConfirm?.destructive}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const task = pendingConfirm;
          setPendingConfirm(null);
          if (!task) return;
          void task.action().catch((err) => {
            handleSheetsError(err, 'Google Sheet update failed.');
          });
        }}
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
