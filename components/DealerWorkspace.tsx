'use client';

import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Calendar,
  ChevronDown,
  Camera,
  Car,
  CheckCircle2,
  CreditCard,
  Download,
  FileSpreadsheet,
  Home,
  IndianRupee,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  Pencil,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Target,
  Trash2,
  Trophy,
  Tv,
  User as UserIcon,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ActiveFormKind,
  AdminSection,
  BottomTabId,
  CallLogRecord,
  DealerRecord,
  ExpenseRecord,
  HomeHubTheme,
  StateCode,
} from '@/lib/types';
import {
  CALL_OUTCOME_OPTIONS,
  DEFAULT_VISIT_ISO,
  INITIAL_CITIES,
  INITIAL_SALESMEN,
  INITIAL_SHOPS,
  PAYMENT_MODE_OPTIONS,
  SALESMAN_AUTOFILL,
  SEED_CALL_LOGS,
  SEED_DEALERS,
  SEED_EXPENSES,
  formatINR,
  formatReadableDate,
  generateShortId,
} from '@/lib/seed-data';
import type { User } from 'firebase/auth';
import DealerMasterForm from './DealerMasterForm';
import FieldSalesHome from './FieldSalesHome';
import {
  OrderPaymentForm,
  ShopVisitForm,
  VisitDetailsView,
  VisitOutcomeForm,
  VisitVerificationForm,
} from './FieldVisitFlows';
import ExpenseWizardForm from './ExpenseWizardForm';
import { ProfileView, ReportsView } from './ReportsAndProfileViews';
import SelectionModal from './SelectionModal';
import AppListViews from './AppListViews';
import ProductsCatalogView from './ProductsCatalogView';
import type { CatalogProduct } from '@/lib/products-catalog';
import GoogleSheetModal from './GoogleSheetModal';
import ExcelReportCard from './ExcelReportCard';
import ConfirmDialog from './ConfirmDialog';
import AuthScreen from './AuthScreen';
import AdminPanel, { ADMIN_SECTION_TITLES } from './AdminPanel';
import type { SalesTargetMap } from './AdminReportsSuite';
import { belongsToSalesman, followUpDay, getFollowUpStatus, hasFollowUp, isPendingFollowUp, latestShopVisit } from '@/lib/follow-ups';
import {
  SalesAuthUser,
  authenticatedDataFetch,
  authenticatedSalesFetch,
  subscribeSalesAuth,
  logoutSales,
} from '@/lib/sales-auth';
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
          void authenticatedDataFetch({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, value: next }),
          })
            .then((response) => {
              if (!response.ok) throw new Error('Save failed');
            })
            .catch(() => {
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
    shopPhoto: '',
    lastVisitDate: DEFAULT_VISIT_ISO,
    updatedAt: new Date().toISOString(),
  };
}

function createBlankCallLog(
  visitStatus: 'planned' | 'completed' = 'completed'
): CallLogRecord {
  return {
    id: '',
    callId: generateShortId(),
    visitDate: new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 10),
    tourRouteName: '',
    stateCode: '',
    shopName: '',
    salesmanName: '',
    cityDistrict: '',
    dealerType: '',
    buyerCategory: '',
    liveDemoShown: '',
    itemsOrdered: '',
    orderItems: [],
    orderValuePreGst: 0.0,
    paymentCollected: 0.0,
    callOutcome: '',
    paymentMode: '',
    followUpDate: '',
    callNotes: '',
    nextAction: '',
    gpsLocation: '',
    locationLabel: '',
    shopPhoto: '',
    remarks: '',
    dispatchSent: 'Pending',
    visitStatus,
    createdAt: new Date().toISOString(),
  };
}

function createBlankExpense(): ExpenseRecord {
  return {
    id: '',
    expenseId: generateShortId(),
    salesmanName: '',
    category: 'Travel / Fuel',
    amount: 0.0,
    expenseDate: new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 10),
    tourRouteName: '',
    stateCode: '',
    odoStartKm: null,
    odoEndKm: null,
    fuelExpense: 0,
    hotelFoodExpense: 0,
    items: [],
    odoBillPhoto: '',
    gpsCheckIn: '',
    locationLabel: '',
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
  const [activeTab, setActiveTab] = useState<BottomTabId>('home');
  const [adminSection, setAdminSection] = useState<AdminSection>('dashboard');
  const [adminTargets, setAdminTargets] = useLocalStorageState<SalesTargetMap>(
    'admin_sales_targets_v1',
    {}
  );
  const [hubTheme, setHubTheme] = useState<HomeHubTheme>('shop');
  const [visitFilter, setVisitFilter] = useState<'pending' | 'completed' | 'all'>('pending');
  const [reportsTab, setReportsTab] = useState<'visits' | 'expenses' | 'routes'>('visits');
  const [mobileScreen, setMobileScreen] = useState<'list' | 'form'>('list');
  const [activeForm, setActiveForm] = useState<ActiveFormKind>('call');
  const [productEntryOpen, setProductEntryOpen] = useState(false);
  const [quickFollowUp, setQuickFollowUp] = useState(false);
  const [detailViewMode, setDetailViewMode] = useState<
    null | 'visit' | 'order' | 'outcome'
  >(null);
  const [expenseStep, setExpenseStep] = useState<1 | 2 | 3 | 4>(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState<Record<string, boolean>>({ main: true, reports: false });
  const toggleAdminMenu = (group: string) => setAdminMenuOpen(prev => ({ ...prev, [group]: !prev[group] }));
  const [quickSheetOpen, setQuickSheetOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [showListSearch, setShowListSearch] = useState(false);
  const [listSearchQuery, setListSearchQuery] = useState('');
  const isHydrated = useSyncExternalStore(
    useCallback(() => () => {}, []),
    () => true,
    () => false
  );
  const [activeAuthUser, setActiveAuthUser] = useState<SalesAuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  useEffect(() => subscribeSalesAuth((user) => {
    setActiveAuthUser(user);
    setAuthReady(true);
  }), []);
  const activeAuthId = activeAuthUser?.id;
  const isAdmin = activeAuthUser?.role === 'admin';
  const loggedInSalesmanName = activeAuthUser?.name.trim() || '';
  const loggedInSalesmanMobile = activeAuthUser?.mobile || '';
  const applyLoggedInSalesman = <T extends { salesmanName: string; salesmanMobile?: string },>(
    record: T
  ): T =>
    isAdmin
      ? record
      : {
          ...record,
          salesmanName: loggedInSalesmanName,
          salesmanMobile: loggedInSalesmanMobile,
        };
  useEffect(() => {
    if (activeAuthId && isAdmin) {
      setActiveTab('admin');
      setAdminSection('dashboard');
      setMobileScreen('list');
    }
  }, [activeAuthId, isAdmin]);

  const navigateAdmin = useCallback((section: AdminSection) => {
    setDrawerOpen(false);
    setQuickSheetOpen(false);
    setMobileScreen('list');
    setShowListSearch(false);
    setListSearchQuery('');
    if (section === 'dealers') {
      setAdminSection('dealers');
      setActiveTab('dealers');
    } else if (section === 'profile') {
      setAdminSection('profile');
      setActiveTab('profile');
    } else {
      setAdminSection(section);
      setActiveTab('admin');
    }
  }, []);

  const isOnline = useSyncExternalStore(
    useCallback((cb: () => void) => {
      window.addEventListener('online', cb);
      window.addEventListener('offline', cb);
      return () => {
        window.removeEventListener('online', cb);
        window.removeEventListener('offline', cb);
      };
    }, []),
    () => (typeof navigator !== 'undefined' ? navigator.onLine : true),
    () => true
  );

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
  const [excelModalOpen, setExcelModalOpen] = useState(false);

  // In-memory OAuth state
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
    if (!activeAuthId) return;
    let active = true;
    const localSnapshot = initialSnapshotRef.current;

    const hydrateFromServer = async () => {
      const response = await authenticatedDataFetch({ cache: 'no-store' });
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
          const saveResponse = await authenticatedDataFetch({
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
  }, [activeAuthId, showToast]);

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
        setDealers((previous) => data.dealers.map((dealer) => {
          const saved = previous.find((d) => d.id === dealer.id ||
            (d.dealerId && d.dealerId === dealer.dealerId && d.shopName === dealer.shopName));
          if (!saved) return dealer;
          return {
            ...dealer,
            salesmanMobile: dealer.salesmanMobile || saved.salesmanMobile,
            shopLatLong: dealer.shopLatLong || saved.shopLatLong,
            shopPhoto: dealer.shopPhoto || saved.shopPhoto,
            locationLabel: dealer.locationLabel || saved.locationLabel,
            verifiedAt: dealer.verifiedAt || saved.verifiedAt,
          };
        }));
        const sheetShops = data.dealers.map((d) => d.shopName).filter(Boolean);
        setShops((prev) => Array.from(new Set([...sheetShops, ...prev])));
        const sheetCities = data.dealers
          .map((d) => d.cityDistrict.toUpperCase())
          .filter(Boolean);
        setCities((prev) => Array.from(new Set([...sheetCities, ...prev])));
      }
      if (data.callLogs.length > 0) {
        setCallLogs((previous) =>
          data.callLogs.map((call) => {
            const saved = previous.find((row) => row.id === call.id ||
              (row.callId && row.callId === call.callId && row.shopName === call.shopName));
            return {
              ...call,
              shopPhoto: call.shopPhoto || saved?.shopPhoto || '',
              followUpStatus: call.followUpStatus ||
                (saved && followUpDay(saved.followUpDate) === followUpDay(call.followUpDate) ? saved.followUpStatus : undefined),
            };
          })
        );
      }
      if (data.expenses.length > 0) {
        setExpenses((previous) =>
          data.expenses.map((expense) => ({
            ...expense,
            odoBillPhoto:
              expense.odoBillPhoto ||
              previous.find((saved) => saved.expenseId === expense.expenseId)
                ?.odoBillPhoto ||
              '',
          }))
        );
      }
    },
    [setDealers, setShops, setCities, setCallLogs, setExpenses]
  );

  React.useEffect(() => {
    if (!activeAuthId) return;
    const activeUrl = sheetUrl.trim();
    if (!activeUrl) return;
    let cancelled = false;
    fetchAllFromGoogleSheet(activeUrl)
      .then((data) => {
        if (!cancelled) applySheetSnapshot(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeAuthId, sheetUrl, applySheetSnapshot]);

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
        const snap = await readAllFromSpreadsheet(
          res.accessToken,
          selectedSpreadsheetId
        );
        applySheetSnapshot(snap);
        showToast(`Synced with "${snap.title}"`);
      } else {
        showToast('Signed in with Google.');
      }
    } catch (err) {
      setAuthNotice(
        err instanceof Error ? err.message : 'Google sign-in failed.'
      );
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
          message: `"${snap.title || sheet.name}" has no CRM records yet. Push your current records now?`,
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
        message: `Created "${created.name}". Push your current records to this sheet?`,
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
        handleSheetsError(err, 'Sync failed — showing local records.');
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
      showToast('All records synced.');
    }, 450);
  };

  /* -------------------- SAVE HANDLERS -------------------- */

  const handleSaveDealer = () => {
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
      showToast('Please enter Dealer ID and Shop Name.');
      return;
    }

    if (!editingDealerId && (!dealerForm.shopLatLong.trim() || !dealerForm.verifiedAt || !dealerForm.shopPhoto)) {
      showToast('Capture current GPS and add a shop photo before saving.');
      return;
    }
    setDealerErrors({});
    const now = new Date().toISOString();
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

    const identifiedDealer = editingDealerId ? dealerForm : applyLoggedInSalesman(dealerForm);
    const savedDealer: DealerRecord = {
      ...identifiedDealer,
      shopName: shopTrimmed,
      cityDistrict: cityTrimmed || 'AGAR MALWA',
      id: editingDealerId || `dlr-${Date.now()}`,
      updatedAt: now,
      verifiedAt: identifiedDealer.shopLatLong && identifiedDealer.shopPhoto
        ? identifiedDealer.verifiedAt : undefined,
    };

    const nextDealers = editingDealerId
      ? dealers.map((d) => (d.id === editingDealerId ? savedDealer : d))
      : [savedDealer, ...dealers];
    setDealers(nextDealers);

    if (sheetUrl.trim()) {
      void postToGoogleSheet(sheetUrl.trim(), {
        action: 'upsertDealer',
        record: savedDealer,
      }).catch(() => {});
    }

    showToast(editingDealerId ? `Updated ${shopTrimmed}` : `Saved ${shopTrimmed}`);
    setDealerForm(createBlankDealer());
    setEditingDealerId(null);
    setActiveTab('dealers');
    setMobileScreen('list');
  };

  const handleSaveCallRecord = (
    nextDetailMode: 'visit' | 'order' | 'outcome' | null = null
  ) => {
    const nextErrors: { shopName?: boolean; salesmanName?: boolean } = {};
    if (!callForm.shopName.trim()) nextErrors.shopName = true;
    if (!applyLoggedInSalesman(callForm).salesmanName.trim()) nextErrors.salesmanName = true;
    if (Object.keys(nextErrors).length > 0) {
      setCallErrors(nextErrors);
      showToast('Please select Salesman Name and Shop Name.');
      return;
    }
    if (activeForm === 'order' && !callForm.orderItems?.length && !callForm.itemsOrdered.trim() &&
        callForm.orderValuePreGst <= 0 && callForm.paymentCollected <= 0) {
      showToast('Add a product, an order value or a payment.');
      return;
    }
    if (activeForm === 'order' && callForm.paymentCollected > 0 && !callForm.paymentMode) {
      showToast('Please select a payment mode.');
      return;
    }
    if (activeForm === 'outcome' && !callForm.callOutcome) {
      setCallErrors({ callOutcome: true });
      showToast('Please select a Call Outcome.');
      return;
    }

    setCallErrors({});
    if (activeForm === 'outcome') {
      const visitDate = followUpDay(callForm.visitDate);
      const dueDate = followUpDay(callForm.followUpDate);
      if (!visitDate || !dueDate) {
        showToast('Please select Visit Date and Due Date.');
        return;
      }
      if (dueDate < visitDate) {
        showToast('Due Date cannot be before Visit Date.');
        return;
      }
      if (!callForm.nextAction.trim()) {
        showToast('Please select the next action.');
        return;
      }
    }
    const routeSummary =
      callForm.routeFrom?.trim() && callForm.routeTo?.trim()
        ? `${callForm.routeFrom.trim()} → ${callForm.routeTo.trim()}`
        : callForm.tourRouteName;
    const derivedConverted: 'Yes' | 'No' | '' =
      callForm.converted ||
      (callForm.callOutcome === 'Order Booked' || callForm.orderValuePreGst > 0
        ? 'Yes'
        : callForm.callOutcome
        ? 'No'
        : '');
    const identifiedCall = applyLoggedInSalesman<CallLogRecord>({
      ...callForm,
      callId: callForm.callId || generateShortId(),
      tourRouteName: routeSummary,
      converted: derivedConverted,
      verifiedAt:
        callForm.gpsLocation && callForm.shopPhoto
          ? callForm.verifiedAt || new Date().toISOString()
          : callForm.verifiedAt,
      followUpStatus: activeForm === 'outcome' ? getFollowUpStatus(callForm) || 'Pending' : callForm.followUpStatus,
      followUpDate: activeForm === 'outcome' ? followUpDay(callForm.followUpDate) : callForm.followUpDate,
      visitStatus: activeForm === 'order' && (callForm.orderValuePreGst > 0 || callForm.paymentCollected > 0)
        ? 'completed' : callForm.visitStatus,
      callOutcome: activeForm === 'order' && !callForm.callOutcome
        ? (callForm.orderValuePreGst > 0 ? 'Order Booked' : callForm.paymentCollected > 0 ? 'Payment Only' : '')
        : callForm.callOutcome,
    });
    const savedCall: CallLogRecord = editingCallId
      ? { ...identifiedCall, stateCode: callStateCode, id: editingCallId }
      : {
          ...identifiedCall,
          stateCode: callStateCode,
          id: `call-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };

    const nextCalls = editingCallId
      ? callLogs.map((c) => (c.id === editingCallId ? savedCall : c))
      : [savedCall, ...callLogs];

    setCallLogs(nextCalls);
    setCallForm(savedCall);
    setEditingCallId(savedCall.id);
    setQuickFollowUp(false);

    if (sheetUrl.trim()) {
      void postToGoogleSheet(sheetUrl.trim(), {
        action: 'upsertCall',
        record: savedCall,
      }).catch(() => {});
    }

    showToast(
      activeForm === 'verification'
        ? 'Visit verification saved!'
        : activeForm === 'order'
        ? `Order saved (${formatINR(savedCall.orderValuePreGst)})`
        : activeForm === 'outcome'
        ? `Follow-up saved: ${getFollowUpStatus(savedCall)}`
        : savedCall.visitStatus === 'planned'
        ? `Planned visit added for ${savedCall.shopName}`
        : `Visit saved for ${savedCall.shopName}`
    );

    if (savedCall.visitStatus === 'planned') {
      setVisitFilter('pending');
      setActiveTab('visits');
      setMobileScreen('list');
      return;
    }

    if (nextDetailMode) {
      setDetailViewMode(nextDetailMode);
    } else if (activeForm === 'verification') {
      setDetailViewMode('visit');
    }
  };

  const handleSaveExpenseReport = (finalRecord: ExpenseRecord) => {
    finalRecord = applyLoggedInSalesman(finalRecord);
    const saved: ExpenseRecord = editingExpenseId
      ? { ...finalRecord, id: editingExpenseId }
      : {
          ...finalRecord,
          id: `exp-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };

    const nextExpenses = editingExpenseId
      ? expenses.map((e) => (e.id === editingExpenseId ? saved : e))
      : [saved, ...expenses];

    setExpenses(nextExpenses);

    if (googleToken && selectedSpreadsheetId) {
      setPendingConfirm({
        title: 'Sync Expense to Google Sheet?',
        message: `Write expense ${formatINR(saved.amount)} to "${selectedSpreadsheetName || 'Google Sheet'}"?`,
        confirmLabel: 'Sync',
        action: async () => {
          await writeTabToSpreadsheet(
            googleToken,
            selectedSpreadsheetId,
            SHEET_TABS.EXPENSES,
            EXPENSE_HEADERS,
            nextExpenses.map(expenseToValues)
          );
          showToast(`Synced ${formatINR(saved.amount)} to Google Sheet`);
        },
      });
    } else if (sheetUrl.trim()) {
      void postToGoogleSheet(sheetUrl.trim(), {
        action: 'upsertExpense',
        record: saved,
      }).catch(() => {});
    }

    showToast(`Expense report saved (${formatINR(saved.amount)})`);
    setExpenseForm(createBlankExpense());
    setEditingExpenseId(null);
    setExpenseStep(1);
    setActiveTab('reports');
    setReportsTab('expenses');
    setMobileScreen('list');
  };

  const deleteSavedRecord = async (key: string, id: string) => {
    const params = new URLSearchParams({ key, id });
    const response = await authenticatedSalesFetch(`/api/data?${params}`, { method: 'DELETE' });
    const result = await response.json() as { value?: unknown[]; error?: string };
    if (!response.ok || !result.value) throw new Error(result.error || 'Could not delete record.');
    // Update local cache from the authoritative server response without a second bulk write.
    const serialized = JSON.stringify(result.value);
    window.localStorage.setItem(key, serialized);
    rawCache.set(key, serialized);
    parsedCache.set(key, result.value);
    window.dispatchEvent(new CustomEvent('local-store-change', { detail: key }));
  };

  const handleDeleteCallLog = (id: string) => {
    if (!isAdmin || !id) return;
    setPendingConfirm({ title: 'Delete visit?', message: 'This will remove the visit record.', confirmLabel: 'Delete', destructive: true, action: async () => {
      await deleteSavedRecord(STORAGE_KEYS.CALL_LOGS, id);
      if (editingCallId === id) {
        setCallForm(createBlankCallLog());
        setEditingCallId(null);
        setDetailViewMode(null);
        setMobileScreen('list');
      }
      if (sheetUrl.trim()) void postToGoogleSheet(sheetUrl.trim(), { action: 'deleteCall', id }).catch(() => {});
      showToast('Visit record removed.');
    }});
  };

  const handleDeleteExpense = (id: string) => {
    if (!isAdmin || !id) return;
    setPendingConfirm({ title: 'Delete expense?', message: 'This will remove the expense record.', confirmLabel: 'Delete', destructive: true, action: async () => {
      await deleteSavedRecord(STORAGE_KEYS.EXPENSES, id);
      if (sheetUrl.trim()) void postToGoogleSheet(sheetUrl.trim(), { action: 'deleteExpense', id }).catch(() => {});
      showToast('Expense removed.');
    }});
  };

  const handleDeleteDealer = (id: string) => {
    if (!isAdmin || !id) return;
    setPendingConfirm({ title: 'Delete dealer?', message: 'This will remove the dealer from the master list. Related visits and expenses are retained.', confirmLabel: 'Delete', destructive: true, action: async () => {
      await deleteSavedRecord(STORAGE_KEYS.DEALERS, id);
      if (sheetUrl.trim()) void postToGoogleSheet(sheetUrl.trim(), { action: 'deleteDealer', id }).catch(() => {});
      if (editingDealerId === id) { setEditingDealerId(null); setDealerForm(createBlankDealer()); setMobileScreen('list'); }
      showToast('Dealer removed.');
    }});
  };

  const handleShareRecord = async (record: CallLogRecord) => {
    const text = [
      `Tech Exchange Visit — ${record.shopName}`,
      `Date: ${formatReadableDate(record.visitDate)}`,
      `Salesman: ${record.salesmanName}`,
      `Route: ${record.tourRouteName || '-'}`,
      `Order Value: ${formatINR(record.orderValuePreGst)}`,
      `Payment Collected: ${formatINR(record.paymentCollected)}`,
      `Outcome: ${record.callOutcome || '-'}`,
      record.nextAction ? `Next Action: ${record.nextAction}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      if (navigator.share) {
        await navigator.share({ title: record.shopName, text });
        return;
      }
      await navigator.clipboard?.writeText(text);
      showToast('Visit details copied for sharing.');
    } catch {
      showToast('Ready to share visit details.');
    }
  };

  /* -------------------- QUICK ACTIONS & LAUNCHERS -------------------- */

  const openVisitSection = (kind: 'call' | 'verification' | 'order' | 'outcome', product = false) => {
    setDetailViewMode(null);
    setProductEntryOpen(product);
    setActiveForm(kind);
    setCallErrors({});
  };

  const startQuickCall = (kind: 'order' | 'outcome', product = false) => {
    const blank = applyLoggedInSalesman(createBlankCallLog('completed'));
    setQuickFollowUp(kind === 'outcome');
    setCallForm(kind === 'outcome' ? { ...blank, callOutcome: 'Follow-Up Needed', followUpDate: '', followUpStatus: 'Pending' } : blank);
    setCallStateCode('');
    setEditingCallId(null);
    setQuickSheetOpen(false);
    setDrawerOpen(false);
    setHubTheme(kind);
    openVisitSection(kind, product);
    setMobileScreen('form');
  };

  const startAction = (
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
  ) => {
    setQuickSheetOpen(false);
    setDrawerOpen(false);
    setProductEntryOpen(false);
    setQuickFollowUp(false);

    if (action === 'products') {
      setActiveTab('products');
      setHubTheme('product');
      setMobileScreen('list');
      return;
    }
    if (action === 'product') {
      startQuickCall('order', true);
      setHubTheme('product');
      return;
    }
    if (action === 'outcome') {
      startQuickCall('outcome');
      return;
    }
    if (action === 'dealers') {
      setActiveTab('dealers');
      setMobileScreen('list');
      return;
    }
    if (action === 'new-dealer') {
      setDealerForm(applyLoggedInSalesman(createBlankDealer()));
      setEditingDealerId(null);
      setDealerErrors({});
      setDetailViewMode(null);
      setActiveForm('dealer');
      setMobileScreen('form');
      return;
    }
    if (action === 'visits' || action === 'visits-pending') {
      setVisitFilter('pending');
      setActiveTab('visits');
      setMobileScreen('list');
      return;
    }
    if (action === 'visits-completed') {
      setVisitFilter('completed');
      setActiveTab('visits');
      setMobileScreen('list');
      return;
    }
    if (action === 'reports') {
      setActiveTab('reports');
      setReportsTab('visits');
      setMobileScreen('list');
      return;
    }
    if (action === 'expense-history') {
      setActiveTab('reports');
      setReportsTab('expenses');
      setMobileScreen('list');
      return;
    }
    if (action === 'expense') {
      setExpenseForm(applyLoggedInSalesman(createBlankExpense()));
      setEditingExpenseId(null);
      setExpenseStep(1);
      setDetailViewMode(null);
      setActiveForm('expense');
      setHubTheme('expense');
      setMobileScreen('form');
      return;
    }

    setDetailViewMode(null);
    setCallErrors({});
    if (action === 'shop' || action === 'visit') {
      setCallForm(
        applyLoggedInSalesman(
          createBlankCallLog(action === 'visit' ? 'planned' : 'completed')
        )
      );
      setCallStateCode('');
      setEditingCallId(null);
      setActiveForm('call');
      setHubTheme('visit');
    } else if (action === 'verification') {
      setActiveForm('verification');
      setHubTheme('verification');
    } else if (action === 'order') {
      setActiveForm('order');
      setHubTheme('order');
    }
    setMobileScreen('form');
  };

  const handleAddCatalogProductToOrder = (product: CatalogProduct) => {
    const blank = applyLoggedInSalesman(createBlankCallLog('completed'));
    const newItem = {
      id: `item-${product.id}`,
      name: product.shortName,
      unit: product.unit,
      qty: 1,
      price: product.price,
    };
    setQuickFollowUp(false);
    setCallForm({
      ...blank,
      callOutcome: 'Order Booked',
      orderItems: [newItem],
      itemsOrdered: `${product.shortName} (1 ${product.unit})`,
      orderValuePreGst: product.price,
    });
    setCallStateCode('');
    setEditingCallId(null);
    setQuickSheetOpen(false);
    setDrawerOpen(false);
    setHubTheme('order');
    openVisitSection('order', true);
    setMobileScreen('form');
    showToast(`Added ${product.shortName} to order.`);
  };

  const handleSelectDealer = (dealer: DealerRecord) => {
    setDealerForm({ ...dealer });
    setEditingDealerId(dealer.id);
    setDealerErrors({});
    setDetailViewMode(null);
    setActiveForm('dealer');
    setMobileScreen('form');
  };

  const handleAddNewDealer = () => {
    setDealerForm(applyLoggedInSalesman(createBlankDealer()));
    setEditingDealerId(null);
    setDealerErrors({});
    setDetailViewMode(null);
    setActiveForm('dealer');
    setMobileScreen('form');
  };

  const handleAddNewVisit = (status: 'planned' | 'completed' = 'planned') => {
    setQuickFollowUp(false);
    setProductEntryOpen(false);
    setCallForm(applyLoggedInSalesman(createBlankCallLog(status)));
    setCallStateCode('');
    setEditingCallId(null);
    setCallErrors({});
    setDetailViewMode(null);
    setActiveForm('call');
    setHubTheme('visit');
    setMobileScreen('form');
  };

  const handleQuickLogCall = (
    dealer: DealerRecord,
    status: 'planned' | 'completed' = 'completed'
  ) => {
    setQuickFollowUp(false);
    setProductEntryOpen(false);
    setCallForm({
      ...applyLoggedInSalesman(createBlankCallLog(status)),
      shopName: dealer.shopName,
      salesmanName: isAdmin ? dealer.salesmanName : loggedInSalesmanName,
      salesmanMobile: isAdmin ? undefined : loggedInSalesmanMobile,
      cityDistrict: dealer.cityDistrict,
      dealerType: dealer.dealerTier,
      buyerCategory: dealer.buyerCategory,
      gpsLocation: '',
    });
    setCallStateCode(dealer.stateCode || '');
    setEditingCallId(null);
    setCallErrors({});
    setDetailViewMode(null);
    setActiveForm('call');
    setHubTheme('visit');
    setMobileScreen('form');
  };

  const handleMarkVisitCompleted = (call: CallLogRecord) => {
    setQuickFollowUp(false);
    const completedCall: CallLogRecord = {
      ...call,
      visitStatus: 'completed',
      visitDate: new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 10),
    };
    setCallLogs((prev) =>
      prev.map((c) => (c.id === call.id ? completedCall : c))
    );
    if (sheetUrl.trim()) {
      void postToGoogleSheet(sheetUrl.trim(), {
        action: 'upsertCall',
        record: completedCall,
      }).catch(() => {});
    }
    setCallForm(completedCall);
    setCallStateCode(completedCall.stateCode || '');
    setEditingCallId(completedCall.id);
    setDetailViewMode('visit');
    setActiveForm('call');
    setVisitFilter('completed');
    showToast(`Marked ${call.shopName} as Visited!`);
  };

  const handleSelectCallLog = (call: CallLogRecord) => {
    setQuickFollowUp(false);
    setProductEntryOpen(false);
    setCallForm(applyLoggedInSalesman({ ...call, callId: call.callId || generateShortId() }));
    setCallStateCode(call.stateCode || '');
    setEditingCallId(call.id);
    setCallErrors({});
    setActiveForm('call');
    setDetailViewMode(
      call.orderValuePreGst > 0
        ? 'order'
        : call.callOutcome
        ? 'outcome'
        : 'visit'
    );
    setMobileScreen('form');
  };

  const handleOpenFollowUp = (call: CallLogRecord) => {
    if (!isAdmin && !belongsToSalesman(call, loggedInSalesmanName, loggedInSalesmanMobile)) {
      showToast('Select one of your own visits.');
      return;
    }
    setQuickFollowUp(false);
    setCallForm(applyLoggedInSalesman({
      ...call,
      callId: call.callId || generateShortId(),
      callOutcome: call.callOutcome || 'Follow-Up Needed',
      followUpDate: hasFollowUp(call) ? call.followUpDate : '',
      followUpStatus: getFollowUpStatus(call) || 'Pending',
    }));
    setCallStateCode(call.stateCode || '');
    setEditingCallId(call.id);
    openVisitSection('outcome');
    setMobileScreen('form');
  };

  const handleNewFollowUpVisit = () => {
    setCallForm({
      ...applyLoggedInSalesman(createBlankCallLog('completed')),
      shopName: callForm.shopName,
      cityDistrict: callForm.cityDistrict,
      stateCode: callStateCode,
      salesmanName: isAdmin ? callForm.salesmanName : loggedInSalesmanName,
      tourRouteName: callForm.tourRouteName,
      dealerType: callForm.dealerType,
      buyerCategory: callForm.buyerCategory,
      callOutcome: 'Follow-Up Needed',
      followUpStatus: 'Pending',
    });
    setEditingCallId(null);
  };

  const handleSelectExpense = (expense: ExpenseRecord) => {
    setExpenseForm(applyLoggedInSalesman({ ...expense }));
    setEditingExpenseId(expense.id);
    setExpenseStep(1);
    setDetailViewMode(null);
    setActiveForm('expense');
    setHubTheme('expense');
    setMobileScreen('form');
  };

  const handleModalConfirm = (selected: string) => {
    if (activeModal === 'shop') {
      const matchedDealer = dealers.find(
        (d) => d.shopName.toLowerCase() === selected.toLowerCase()
      );
      if (activeForm === 'outcome' && quickFollowUp) {
        const visit = latestShopVisit(callLogs, selected, loggedInSalesmanName, loggedInSalesmanMobile, isAdmin);
        if (visit) {
          setCallForm(applyLoggedInSalesman({
            ...visit,
            callId: visit.callId || generateShortId(),
            callOutcome: visit.callOutcome || 'Follow-Up Needed',
            followUpDate: hasFollowUp(visit) ? visit.followUpDate : '',
            followUpStatus: getFollowUpStatus(visit) || 'Pending',
          }));
          setEditingCallId(visit.id);
          setCallStateCode(visit.stateCode || matchedDealer?.stateCode || '');
        } else {
          const blank = applyLoggedInSalesman(createBlankCallLog('completed'));
          setCallForm({
            ...blank,
            shopName: selected,
            cityDistrict: matchedDealer?.cityDistrict || '',
            dealerType: matchedDealer?.dealerTier || '',
            buyerCategory: matchedDealer?.buyerCategory || '',
            salesmanName: isAdmin ? matchedDealer?.salesmanName || blank.salesmanName : loggedInSalesmanName,
            callOutcome: 'Follow-Up Needed',
            followUpStatus: 'Pending',
          });
          setEditingCallId(null);
          setCallStateCode(matchedDealer?.stateCode || '');
        }
        setCallErrors({});
        setActiveModal(null);
        return;
      }
      setCallForm((prev) => ({
        ...prev,
        shopName: selected,
        cityDistrict: matchedDealer?.cityDistrict || prev.cityDistrict,
        dealerType: matchedDealer?.dealerTier || prev.dealerType,
        buyerCategory: matchedDealer?.buyerCategory || prev.buyerCategory,
        gpsLocation: prev.shopName === selected ? prev.gpsLocation : '',
        shopPhoto: prev.shopName === selected ? prev.shopPhoto : '',
        locationLabel: prev.shopName === selected ? prev.locationLabel : '',
        verifiedAt: prev.shopName === selected ? prev.verifiedAt : undefined,
        salesmanName: isAdmin
          ? matchedDealer?.salesmanName || prev.salesmanName
          : loggedInSalesmanName,
        salesmanMobile: isAdmin ? prev.salesmanMobile : loggedInSalesmanMobile,
      }));
      if (matchedDealer?.stateCode) {
        setCallStateCode(matchedDealer.stateCode as StateCode);
      }
      setCallErrors((prev) => ({ ...prev, shopName: false }));
    } else if (activeModal === 'salesman') {
      const mapped = SALESMAN_AUTOFILL[selected];
      if (activeForm === 'expense') {
        setExpenseForm((prev) => ({
          ...prev,
          salesmanName: selected,
          tourRouteName: mapped?.route || prev.tourRouteName,
          stateCode: mapped?.stateCode || prev.stateCode,
        }));
      } else {
        setCallForm((prev) => ({
          ...prev,
          salesmanName: selected,
          tourRouteName: mapped?.route || prev.tourRouteName,
        }));
        if (mapped?.stateCode) setCallStateCode(mapped.stateCode);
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

  const rightHeaderTitle = detailViewMode
    ? detailViewMode === 'order'
      ? 'Order Details'
      : detailViewMode === 'outcome'
      ? 'Visit Outcome Details'
      : 'Visit Details'
    : activeForm === 'expense'
    ? expenseStep === 1
      ? 'Add Expense / Tour Report'
      : expenseStep === 2
      ? 'Expense Details'
      : expenseStep === 3
      ? 'Travel & Odometer Details'
      : 'Expense Verification'
    : activeForm === 'verification'
    ? 'Visit Verification'
    : activeForm === 'order'
    ? 'Order & Payment'
    : activeForm === 'outcome'
    ? 'Follow-up'
    : activeForm === 'dealer'
    ? editingDealerId
      ? 'Edit Shop / Dealer'
      : 'New Shop / Dealer'
    : callForm.visitStatus === 'planned'
    ? editingCallId
      ? 'Edit Planned Visit'
      : 'Plan New Visit'
    : editingCallId
    ? 'Edit Visit Details'
    : 'New Visit Details';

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

  const pendingFollowUps = callLogs.filter(
    (c) => isPendingFollowUp(c) && (isAdmin || belongsToSalesman(c, loggedInSalesmanName, loggedInSalesmanMobile))
  ).sort((a, b) => (followUpDay(a.followUpDate) || '9999').localeCompare(followUpDay(b.followUpDate) || '9999'));

  const handleLogout = async () => {
    try {
      await logoutSales();
    } catch {
      showToast('Could not log out. Please try again.');
      return;
    }
    setActiveAuthUser(null);
    setDrawerOpen(false);
    setActiveTab('home');
    setMobileScreen('list');
    showToast('Logged out successfully.');
  };

  if (!isHydrated || !authReady) {
    return (
      <div className="min-h-dvh w-full bg-[#EEF3FA] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-20 h-20 rounded-full overflow-hidden shadow-lg ring-2 ring-[#00409D]/15 bg-[#00409D]">
            <Image
              src="/assets/aistudio/file_0000000040e481fa8a76020b395b1354_c9cd6642.png"
              alt="Tech Exchange Indore Bhopal"
              width={80}
              height={80}
              priority
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <p className="text-[16px] font-extrabold text-[#0A2E6E] uppercase tracking-tight">
              Tech Exchange
            </p>
            <p className="text-[11.5px] font-semibold text-[#476088]">
              Indore Bhopal
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!activeAuthUser) {
    return (
      <>
        <AuthScreen
          initialMode="login"
          onAuthenticated={(user) => {
            setActiveAuthUser(user);
            showToast(`Welcome, ${user.name}!`);
          }}
        />
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18 }}
              role="status"
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] bg-[#0A2E6E] text-white text-[13px] font-semibold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 whitespace-nowrap max-w-[90vw] truncate"
            >
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
              <span className="truncate">{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  }

  return (
    <div className="min-h-dvh lg:min-h-screen bg-white lg:bg-[#EEF3FA]">
      <div className="lg:max-w-[1280px] lg:mx-auto lg:px-5 lg:py-5 lg:grid lg:grid-cols-12 lg:gap-5 lg:h-screen">
        {/* LEFT / MOBILE PRIMARY SHELL */}
        <section
          aria-label="Field Sales Hub"
          className={`${
            mobileScreen === 'list' ? 'flex' : 'hidden lg:flex'
          } relative flex-col h-dvh lg:h-full lg:col-span-5 bg-white lg:rounded-[28px] lg:border lg:border-[#D6E1F0] lg:shadow-xl overflow-hidden`}
        >
          {/* App Top Bar matching all 5 mockups */}
          <header className="h-[58px] px-3 bg-white flex items-center justify-between shrink-0 border-b border-[#EEF3FA] z-20">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="w-10 h-10 flex items-center justify-center rounded-xl text-[#0A2E6E] hover:bg-[#EAF2FF] transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5 stroke-[2.2]" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-full overflow-hidden shadow-xs shrink-0 bg-[#00409D] ring-1 ring-[#00409D]/15">
                <Image
                  src="/assets/aistudio/file_0000000040e481fa8a76020b395b1354_c9cd6642.png"
                  alt="Tech Exchange"
                  width={36}
                  height={36}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <h1 className="text-[17px] font-extrabold text-[#0A2E6E] tracking-[-0.015em] truncate">
                {isAdmin
                  ? activeTab === 'dealers'
                    ? 'Dealer Management'
                    : activeTab === 'products'
                    ? 'Products'
                    : activeTab === 'profile'
                    ? 'My Profile'
                    : ADMIN_SECTION_TITLES[adminSection]
                  : activeTab === 'dealers'
                  ? 'Shop / Dealers'
                  : activeTab === 'products'
                  ? 'Products'
                  : activeTab === 'visits'
                  ? 'Visits'
                  : activeTab === 'reports'
                  ? 'Reports'
                  : activeTab === 'admin'
                  ? 'Admin'
                  : activeTab === 'profile'
                  ? 'Profile'
                  : 'Tech Exchange'}
              </h1>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              {(activeTab === 'dealers' || activeTab === 'visits') && (
                <button
                  type="button"
                  onClick={() => {
                    setShowListSearch((v) => !v);
                    if (showListSearch) setListSearchQuery('');
                  }}
                  aria-label="Toggle search"
                  className={`w-10 h-10 flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    showListSearch
                      ? 'bg-[#EAF2FF] text-[#0B6EF3]'
                      : 'text-[#0A2E6E] hover:bg-[#EAF2FF]'
                  }`}
                >
                  <Search className="w-5 h-5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Follow-up notifications"
                className="relative w-10 h-10 flex items-center justify-center rounded-xl text-[#0A2E6E] hover:bg-[#EAF2FF] transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5 stroke-[2.2]" />
                {pendingFollowUps.length > 0 && (
                  <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#DC2626] ring-2 ring-white" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                aria-label="Profile"
                className={`w-9 h-9 flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  activeTab === 'profile'
                    ? 'bg-[#EAF2FF] text-[#0B6EF3]'
                    : 'text-[#0A2E6E] hover:bg-[#EAF2FF]'
                }`}
              >
                <UserIcon className="w-5 h-5 stroke-[2.1]" />
              </button>
            </div>
          </header>

          {/* Expandable Search for Shop and Visit tabs */}
          {(activeTab === 'dealers' || activeTab === 'visits') && showListSearch && (
            <div className="px-4 py-2.5 bg-white border-b border-[#E6ECF5] shrink-0">
              <div className="relative">
                <input
                  type="text"
                  value={listSearchQuery}
                  onChange={(e) => setListSearchQuery(e.target.value)}
                  placeholder={
                    activeTab === 'visits'
                      ? 'Search visit, shop, salesman, city, route...'
                      : 'Search shop, contact, city, GSTIN...'
                  }
                  autoFocus
                  className="w-full h-10 pl-3.5 pr-9 rounded-xl bg-[#F5F8FD] border border-[#CED9EA] text-[14px] text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
                />
                {listSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setListSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#52698E] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Notifications Popover */}
          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
                className="absolute top-[60px] right-3 z-40 w-[290px] rounded-2xl bg-white border border-[#DCE6F5] shadow-xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[13px] font-bold text-[#0A2E6E]">
                    Pending Follow-ups ({pendingFollowUps.length})
                  </p>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[#52698E] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {pendingFollowUps.length === 0 ? (
                  <p className="text-[12.5px] text-[#52698E] py-3 text-center">
                    All caught up! No pending follow-ups.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-[240px] overflow-y-auto">
                    {pendingFollowUps.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          handleOpenFollowUp(c);
                        }}
                        className="w-full p-2.5 rounded-xl bg-[#F5F8FD] hover:bg-[#EAF2FF] text-left cursor-pointer"
                      >
                        <p className="text-[12.5px] font-bold text-[#0A2E6E] truncate">
                          {c.shopName}
                        </p>
                        <p className="text-[11px] text-[#52698E]">
                          {c.callOutcome} · {formatReadableDate(c.followUpDate)}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Tab Content */}
          {activeTab === 'admin' && isAdmin && (
            <AdminPanel
              section={adminSection}
              onChangeSection={navigateAdmin}
              dealers={dealers}
              callLogs={callLogs}
              expenses={expenses}
              salesmen={salesmen}
              targets={adminTargets}
              onSaveTargets={setAdminTargets}
              onAddSalesman={(name) =>
                setSalesmen((prev) =>
                  prev.some((s) => s.toLowerCase() === name.toLowerCase())
                    ? prev
                    : [name, ...prev]
                )
              }
              onSelectDealer={handleSelectDealer}
              onSelectCall={handleSelectCallLog}
              onSelectFollowUp={handleOpenFollowUp}
              onSelectExpense={handleSelectExpense}
              onDeleteCall={handleDeleteCallLog}
              onDeleteExpense={handleDeleteExpense}
              sheetConnectedName={
                selectedSpreadsheetName || (sheetUrl ? 'Apps Script Sheet' : '')
              }
              isOnline={isOnline}
              syncing={syncing}
              onSyncNow={handleSync}
              onOpenSheetModal={() => setSheetModalOpen(true)}
              onOpenNotifications={() => setNotifOpen(true)}
              onNotify={showToast}
            />
          )}
          {activeTab === 'home' && !isAdmin && (
            <FieldSalesHome
              hubTheme={hubTheme}
              onChangeHubTheme={setHubTheme}
              dealers={dealers}
              callLogs={callLogs}
              expenses={expenses}
              onStartAction={startAction}
            />
          )}

          {activeTab === 'dealers' && (
            <AppListViews
              section="dealers"
              searchQuery={listSearchQuery}
              dealers={dealers}
              callLogs={callLogs}
              expenses={expenses}
              onSelectDealer={handleSelectDealer}
              onAddNewDealer={handleAddNewDealer}
              onQuickLogCall={handleQuickLogCall}
              onAddNewVisit={handleAddNewVisit}
              onMarkVisitCompleted={handleMarkVisitCompleted}
              onSelectCallLog={handleSelectCallLog}
              onSelectFollowUp={handleOpenFollowUp}
              onSelectExpense={handleSelectExpense}
              onDeleteCallLog={isAdmin ? handleDeleteCallLog : undefined}
              onDeleteExpense={isAdmin ? handleDeleteExpense : undefined}
              onNotify={showToast}
            />
          )}

          {activeTab === 'visits' && (
            <AppListViews
              section="visits"
              searchQuery={listSearchQuery}
              dealers={dealers}
              callLogs={callLogs}
              expenses={expenses}
              visitFilter={visitFilter}
              onVisitFilterChange={setVisitFilter}
              onSelectDealer={handleSelectDealer}
              onAddNewDealer={handleAddNewDealer}
              onQuickLogCall={handleQuickLogCall}
              onAddNewVisit={handleAddNewVisit}
              onMarkVisitCompleted={handleMarkVisitCompleted}
              onSelectCallLog={handleSelectCallLog}
              onSelectFollowUp={handleOpenFollowUp}
              onSelectExpense={handleSelectExpense}
              onDeleteCallLog={isAdmin ? handleDeleteCallLog : undefined}
              onDeleteExpense={isAdmin ? handleDeleteExpense : undefined}
              onNotify={showToast}
            />
          )}

          {activeTab === 'products' && (
            <ProductsCatalogView
              onAddToOrder={handleAddCatalogProductToOrder}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              dealers={dealers}
              callLogs={callLogs}
              expenses={expenses}
              initialFilter={reportsTab}
              onSelectCall={handleSelectCallLog}
              onSelectExpense={handleSelectExpense}
              onDeleteCall={isAdmin ? handleDeleteCallLog : undefined}
              onDeleteExpense={isAdmin ? handleDeleteExpense : undefined}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              dealersCount={dealers.length}
              visitsCount={callLogs.length}
              expensesCount={expenses.length}
              userName={activeAuthUser.name}
              userMobile={activeAuthUser.mobile}
              isAdmin={isAdmin}
              onOpenAdmin={() => setActiveTab('admin')}
              googleUserEmail={googleUser?.email}
              sheetConnectedName={selectedSpreadsheetName || (sheetUrl ? 'Apps Script Sheet' : '')}
              isOnline={isOnline}
              syncing={syncing}
              onSyncNow={handleSync}
              onOpenSheetModal={() => setSheetModalOpen(true)}
              onOpenExpense={() => startAction('expense')}
              excelReport={{dealers, callLogs, expenses, salesmen, viewer: { name: activeAuthUser.name, mobile: activeAuthUser.mobile, isAdmin }}}
              onLogout={handleLogout}
              onOpenDealerForm={() => {
                setDealerForm(createBlankDealer());
                setEditingDealerId(null);
                setActiveForm('dealer');
                setDetailViewMode(null);
                setMobileScreen('form');
              }}
            />
          )}

          {/* Bottom Navigation Bar */}
          {isAdmin ? (
            <nav
              aria-label="Admin navigation"
              className="absolute bottom-0 left-0 right-0 h-[68px] pb-safe bg-white border-t border-[#E6ECF5] fs-nav-shadow grid grid-cols-[1fr_1fr_auto_1fr_1fr] items-center z-20 px-0.5"
            >
              <NavTabButton
                active={activeTab === 'admin' && adminSection === 'dashboard'}
                icon={Home}
                label="Home"
                compact
                onClick={() => navigateAdmin('dashboard')}
              />
              <NavTabButton
                active={
                  activeTab === 'admin' &&
                  (adminSection === 'users' ||
                    adminSection === 'salesmen' ||
                    adminSection === 'targets')
                }
                icon={Users}
                label="Team"
                compact
                onClick={() => navigateAdmin('users')}
              />

              {/* Elevated Center + Quick Action FAB */}
              <div className="flex items-center justify-center px-1">
                <button
                  type="button"
                  onClick={() => setQuickSheetOpen(true)}
                  aria-label="Quick action"
                  className="-mt-6 w-[48px] h-[48px] rounded-full bg-gradient-to-b from-[#1E88F5] to-[#0B6EF3] hover:from-[#1578E8] hover:to-[#0758D4] active:scale-95 text-white flex items-center justify-center fs-fab-shadow ring-4 ring-white cursor-pointer transition-transform"
                >
                  <Plus className="w-6 h-6 stroke-[2.6]" />
                </button>
              </div>

              <NavTabButton
                active={
                  activeTab === 'admin' &&
                  adminSection !== 'dashboard' &&
                  adminSection !== 'users' &&
                  adminSection !== 'salesmen' &&
                  adminSection !== 'targets' &&
                  adminSection !== 'settings'
                }
                icon={BarChart3}
                label="Reports"
                compact
                onClick={() => navigateAdmin('reports-hub')}
              />
              <NavTabButton
                active={activeTab === 'profile'}
                icon={UserIcon}
                label="Profile"
                compact
                onClick={() => navigateAdmin('profile')}
              />
            </nav>
          ) : (
            <nav
              aria-label="Primary navigation"
              className="absolute bottom-0 left-0 right-0 h-[68px] pb-safe bg-white border-t border-[#E6ECF5] fs-nav-shadow grid grid-cols-5 items-center z-20 px-1"
            >
              <NavTabButton
                active={activeTab === 'home'}
                icon={Home}
                label="Home"
                onClick={() => setActiveTab('home')}
              />
              <NavTabButton
                active={activeTab === 'dealers'}
                icon={Store}
                label="Shop"
                onClick={() => setActiveTab('dealers')}
              />

              {/* Elevated Center + FAB */}
              <div className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setQuickSheetOpen(true)}
                  aria-label="Create new entry"
                  className="-mt-7 w-[54px] h-[54px] rounded-full bg-gradient-to-b from-[#1E88F5] to-[#0B6EF3] hover:from-[#1578E8] hover:to-[#0758D4] active:scale-95 text-white flex items-center justify-center fs-fab-shadow ring-4 ring-white cursor-pointer transition-transform"
                >
                  <Plus className="w-7 h-7 stroke-[2.6]" />
                </button>
              </div>

              <NavTabButton
                active={activeTab === 'visits'}
                icon={MapPin}
                label="Visit"
                onClick={() => setActiveTab('visits')}
              />
              <NavTabButton
                active={activeTab === 'reports'}
                icon={BarChart3}
                label="Reports"
                onClick={() => setActiveTab('reports')}
              />
            </nav>
          )}

          {/* Center + Quick Action Bottom Sheet */}
          <AnimatePresence>
            {quickSheetOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setQuickSheetOpen(false)}
                className="absolute inset-0 z-40 bg-black/45 flex items-end"
              >
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full bg-white rounded-t-3xl p-5 pb-7 space-y-3 shadow-2xl"
                >
                  <div className="w-10 h-1 rounded-full bg-[#CBD8EC] mx-auto mb-1" />
                  <h3 className="text-[16px] font-bold text-[#0A2E6E] text-center">
                    {isAdmin ? 'Admin Quick Action' : 'Quick Create'}
                  </h3>
                  {isAdmin ? (
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      {[
                        { label: 'Manage Sales', icon: UserCheck, onClick: () => navigateAdmin('salesmen') },
                        { label: 'Dealer Report', icon: Store, onClick: () => navigateAdmin('new-dealer') },
                        { label: 'Visit Report', icon: MapPin, onClick: () => navigateAdmin('daily-visit') },
                        { label: 'Expense Report', icon: IndianRupee, onClick: () => navigateAdmin('expense-report') },
                        { label: 'Order Report', icon: ShoppingCart, onClick: () => navigateAdmin('order-report') },
                        { label: 'Download PDF', icon: Download, onClick: () => navigateAdmin('download-reports') },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={item.onClick}
                            className="p-3 rounded-2xl bg-[#F5F8FD] hover:bg-[#EAF2FF] border border-[#DCE6F5] flex items-center gap-2.5 text-left cursor-pointer transition-colors"
                          >
                            <div className="w-9 h-9 rounded-xl bg-[#0B6EF3] text-white flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className="text-[13px] font-bold text-[#0A2E6E] leading-tight">
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      {[
                        { id: 'followup', label: 'Follow-up', icon: Calendar, onClick: () => startQuickCall('outcome') },
                        { id: 'visit', label: 'Visit', icon: MapPin, onClick: () => startAction('visit') },
                        { id: 'products', label: 'Products Catalog', icon: Package, onClick: () => startAction('products') },
                        { id: 'expense', label: 'Expenses', icon: IndianRupee, onClick: () => startAction('expense') },
                        { id: 'new-dealer', label: 'New Shop / Dealer', icon: Store, onClick: () => startAction('new-dealer') },
                        { id: 'order', label: 'Order & Payment', icon: ShoppingCart, onClick: () => startQuickCall('order') },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={item.onClick}
                            className="p-3 rounded-2xl bg-[#F5F8FD] hover:bg-[#EAF2FF] border border-[#DCE6F5] flex items-center gap-2.5 text-left cursor-pointer transition-colors"
                          >
                            <div className="w-9 h-9 rounded-xl bg-[#0B6EF3] text-white flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className="text-[13px] font-bold text-[#0A2E6E] leading-tight">
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Drawer */}
          <AnimatePresence>
            {drawerOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => setDrawerOpen(false)}
                className="absolute inset-0 z-40 bg-black/45 flex"
              >
                <motion.aside
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-[286px] h-full bg-white shadow-2xl flex flex-col"
                >
                  <div className="px-5 py-4 bg-gradient-to-r from-[#064CC9] to-[#1E88F5] text-white flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full overflow-hidden ring-2 ring-white/40 bg-[#00409D] shrink-0 shadow-sm">
                        <Image
                          src="/assets/aistudio/file_0000000040e481fa8a76020b395b1354_c9cd6642.png"
                          alt="Tech Exchange"
                          width={44}
                          height={44}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-[15.5px] font-extrabold leading-tight uppercase tracking-tight truncate">
                          Tech Exchange
                        </span>
                        <span className="block text-[11px] text-white/85 font-medium truncate">
                          {isAdmin ? `Admin Panel · ${activeAuthUser.name}` : 'Indore Bhopal'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      aria-label="Close menu"
                      className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {isAdmin ? (
                    <div className="p-3 space-y-4 flex-1 overflow-y-auto fs-scroll">
                      {/* MAIN MENU */}
                      <div className="space-y-0.5">
                        <button type="button" aria-expanded={Boolean(adminMenuOpen.main)} onClick={() => toggleAdminMenu('main')} className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-[12px] font-bold uppercase tracking-wide text-[#52698E] hover:bg-[#F5F8FD] cursor-pointer"><span>Main Menu</span><ChevronDown className={`w-4 h-4 transition-transform ${adminMenuOpen.main ? 'rotate-180' : ''}`} /></button>
                        {adminMenuOpen.main && (<>
                        {[
                          { label: 'Admin Dashboard', icon: Home, section: 'dashboard' as AdminSection },
                          { label: 'Manage Users', icon: Users, section: 'users' as AdminSection },
                          { label: 'Salesman Management', icon: UserCheck, section: 'salesmen' as AdminSection },
                          { label: 'Dealer Management', icon: Store, section: 'dealers' as AdminSection },
                          { label: 'Target Management', icon: Target, section: 'targets' as AdminSection },
                        ].map((item) => {
                          const Icon = item.icon;
                          const active =
                            (item.section === 'dealers' && activeTab === 'dealers') ||
                            (activeTab === 'admin' && adminSection === item.section);
                          return (
                            <button
                              key={item.label}
                              type="button"
                              onClick={() => navigateAdmin(item.section)}
                              className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] font-semibold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#EAF2FF] text-[#0B6EF3]'
                                  : 'text-[#0A2E6E] hover:bg-[#F5F8FD]'
                              }`}
                            >
                              <Icon className="w-4.5 h-4.5 text-[#0B6EF3] shrink-0" />
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => startAction('products')}
                          className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] font-semibold transition-colors cursor-pointer ${
                            activeTab === 'products'
                              ? 'bg-[#EAF2FF] text-[#0B6EF3]'
                              : 'text-[#0A2E6E] hover:bg-[#F5F8FD]'
                          }`}
                        >
                          <Package className="w-4.5 h-4.5 text-[#0B6EF3] shrink-0" />
                          <span>Products Catalog</span>
                        </button>
                      </>)}
                      </div>

                      {/* REPORTS */}
                      <div className="space-y-0.5 pt-2 border-t border-[#E6ECF5]">
                        <button type="button" aria-expanded={Boolean(adminMenuOpen.reports)} onClick={() => toggleAdminMenu('reports')} className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-[12px] font-bold uppercase tracking-wide text-[#52698E] hover:bg-[#F5F8FD] cursor-pointer"><span>Reports</span><ChevronDown className={`w-4 h-4 transition-transform ${adminMenuOpen.reports ? 'rotate-180' : ''}`} /></button>
                        {adminMenuOpen.reports && (<>
                        {[
                          { label: 'Sales Overview', icon: BarChart3, section: 'sales-overview' as AdminSection },
                          { label: 'State-wise Performance', icon: MapIcon, section: 'state-performance' as AdminSection },
                          { label: 'Salesman Performance', icon: Trophy, section: 'salesman-performance' as AdminSection },
                          { label: 'Daily Visit Report', icon: MapPin, section: 'daily-visit' as AdminSection },
                          { label: 'New Dealer Report', icon: UserPlus, section: 'new-dealer' as AdminSection },
                          { label: 'Live Demo Report', icon: Tv, section: 'live-demo' as AdminSection },
                          { label: 'Order Report', icon: ShoppingCart, section: 'order-report' as AdminSection },
                          { label: 'Collection Report', icon: Wallet, section: 'collection-report' as AdminSection },
                          { label: 'Expense Report', icon: CreditCard, section: 'expense-report' as AdminSection },
                          { label: 'Travel & Distance Report', icon: Car, section: 'travel-distance' as AdminSection },
                          { label: 'Follow-up Report', icon: Calendar, section: 'followup-report' as AdminSection },
                        ].map((item) => {
                          const Icon = item.icon;
                          const active = activeTab === 'admin' && adminSection === item.section;
                          return (
                            <button
                              key={item.label}
                              type="button"
                              onClick={() => navigateAdmin(item.section)}
                              className={`w-full px-3 py-2 rounded-xl flex items-center gap-3 text-[13.5px] font-semibold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#EAF2FF] text-[#0B6EF3]'
                                  : 'text-[#0A2E6E] hover:bg-[#F5F8FD]'
                              }`}
                            >
                              <Icon className="w-4 h-4 text-[#0B6EF3] shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </button>
                          );
                        })}
                      </>)}
                      </div>

                      {/* DATA MANAGEMENT */}
                      <div className="space-y-0.5 pt-2 border-t border-[#E6ECF5]">
                        <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#52698E]">Data Management</p>
                        <button
                          type="button"
                          onClick={() => navigateAdmin('download-reports')}
                          className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] font-semibold cursor-pointer ${
                            activeTab === 'admin' && adminSection === 'download-reports'
                              ? 'bg-[#EAF2FF] text-[#0B6EF3]'
                              : 'text-[#0A2E6E] hover:bg-[#F5F8FD]'
                          }`}
                        >
                          <Download className="w-4.5 h-4.5 text-[#0B6EF3] shrink-0" />
                          <span>Download Reports</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerOpen(false);
                            setSheetModalOpen(true);
                          }}
                          className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-[13.5px] font-semibold text-[#0A2E6E] hover:bg-[#F5F8FD] cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <FileSpreadsheet className="w-4.5 h-4.5 text-[#15803D]" />
                            <span>Google Sheet Sync</span>
                          </span>
                          <span className="text-[11px] font-bold text-[#15803D]">
                            {(googleToken && selectedSpreadsheetId) || sheetUrl ? 'On' : 'Setup'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerOpen(false);
                            setExcelModalOpen(true);
                          }}
                          className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-[13.5px] font-semibold text-[#0A2E6E] hover:bg-[#F5F8FD] cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <Download className="w-4.5 h-4.5 text-[#15803D]" />
                            <span>Download Excel (.xlsx)</span>
                          </span>
                          <span className="text-[11px] font-bold text-[#15803D]">
                            All
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerOpen(false);
                            handleSync();
                          }}
                          className="w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] font-semibold text-[#0A2E6E] hover:bg-[#F5F8FD] cursor-pointer"
                        >
                          <RefreshCw className={`w-4.5 h-4.5 text-[#0B6EF3] shrink-0 ${syncing ? 'animate-spin' : ''}`} />
                          <span>Sync Records</span>
                        </button>
                      
                      </div>

                      {/* SETTINGS */}
                      <div className="space-y-0.5 pt-2 border-t border-[#E6ECF5] pb-4">
                        <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#52698E]">Settings</p>
                        <button
                          type="button"
                          onClick={() => navigateAdmin('profile')}
                          className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] font-semibold cursor-pointer ${
                            activeTab === 'profile'
                              ? 'bg-[#EAF2FF] text-[#0B6EF3]'
                              : 'text-[#0A2E6E] hover:bg-[#F5F8FD]'
                          }`}
                        >
                          <UserIcon className="w-4.5 h-4.5 text-[#0B6EF3] shrink-0" />
                          <span>My Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDrawerOpen(false);
                            setNotifOpen(true);
                          }}
                          className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-[13.5px] font-semibold text-[#0A2E6E] hover:bg-[#F5F8FD] cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <Bell className="w-4.5 h-4.5 text-[#0B6EF3] shrink-0" />
                            <span>Notifications</span>
                          </span>
                          {pendingFollowUps.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] text-[11px] font-bold tabular-nums">
                              {pendingFollowUps.length}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateAdmin('settings')}
                          className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] font-semibold cursor-pointer ${
                            activeTab === 'admin' && adminSection === 'settings'
                              ? 'bg-[#EAF2FF] text-[#0B6EF3]'
                              : 'text-[#0A2E6E] hover:bg-[#F5F8FD]'
                          }`}
                        >
                          <Settings className="w-4.5 h-4.5 text-[#0B6EF3] shrink-0" />
                          <span>Settings</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] font-semibold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <LogOut className="w-4.5 h-4.5 shrink-0" />
                          <span>Logout</span>
                        </button>
                      
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 space-y-1 flex-1 overflow-y-auto">
                      {[
                        { label: 'Shop / Dealer List', icon: Store, onClick: () => startAction('dealers') },
                        { label: 'Products Catalog', icon: Package, onClick: () => startAction('products') },
                        { label: 'Visits', icon: MapPin, onClick: () => startAction('visits') },
                        { label: 'Order & Payment', icon: ShoppingCart, onClick: () => startQuickCall('order') },
                        { label: 'Follow-up', icon: Calendar, onClick: () => startQuickCall('outcome') },
                        { label: 'Expense', icon: IndianRupee, onClick: () => startAction('expense') },
                        { label: 'Reports & Summary', icon: BarChart3, onClick: () => startAction('reports') },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.label}
                            type="button"
                            onClick={item.onClick}
                            className="w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-[14px] font-semibold text-[#0A2E6E] hover:bg-[#EAF2FF] transition-colors cursor-pointer"
                          >
                            <Icon className="w-4.5 h-4.5 text-[#0B6EF3] shrink-0" />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}

                      <div className="my-2 border-t border-[#E6ECF5]" />

                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          setSheetModalOpen(true);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-[14px] font-semibold text-[#0A2E6E] hover:bg-[#EAF2FF] cursor-pointer"
                      >
                        <span className="flex items-center gap-3">
                          <FileSpreadsheet className="w-4.5 h-4.5 text-[#15803D]" />
                          <span>Google Sheet Sync</span>
                        </span>
                        <span className="text-[11px] font-bold text-[#15803D]">
                          {(googleToken && selectedSpreadsheetId) || sheetUrl
                            ? 'On'
                            : 'Setup'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          setExcelModalOpen(true);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-[14px] font-semibold text-[#0A2E6E] hover:bg-[#EAF2FF] cursor-pointer"
                      >
                        <span className="flex items-center gap-3">
                          <Download className="w-4.5 h-4.5 text-[#15803D]" />
                          <span>Download Excel (.xlsx)</span>
                        </span>
                        <span className="text-[11px] font-bold text-[#15803D]">
                          .xlsx
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-[14px] font-semibold text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <LogOut className="w-4.5 h-4.5 shrink-0" />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* RIGHT / MOBILE FORM & DETAILS SCREEN */}
        <section
          aria-label={rightHeaderTitle}
          className={`${
            mobileScreen === 'form' ? 'flex' : 'hidden lg:flex'
          } flex-col h-dvh lg:h-full lg:col-span-7 bg-white lg:rounded-[28px] lg:border lg:border-[#D6E1F0] lg:shadow-xl overflow-hidden`}
        >
          {/* Form / Detail Top Bar */}
          <header className="h-[58px] px-3 bg-white flex items-center justify-between border-b border-[#EEF3FA] shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (activeForm === 'expense' && expenseStep > 1 && !detailViewMode) {
                    setExpenseStep((prev) => Math.max(1, prev - 1) as 1 | 2 | 3 | 4);
                  } else if (detailViewMode) {
                    setDetailViewMode(null);
                    setMobileScreen('list');
                  } else {
                    setMobileScreen('list');
                  }
                }}
                aria-label="Back"
                className="w-10 h-10 flex items-center justify-center rounded-xl text-[#0A2E6E] hover:bg-[#EAF2FF] transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-5 h-5 stroke-[2.2]" />
              </button>
              <h2 className="text-[17px] font-extrabold text-[#0A2E6E] truncate">
                {rightHeaderTitle}
              </h2>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {detailViewMode ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const targetForm: ActiveFormKind =
                        detailViewMode === 'order'
                          ? 'order'
                          : detailViewMode === 'outcome'
                          ? 'outcome'
                          : 'call';
                      setActiveForm(targetForm);
                      setDetailViewMode(null);
                    }}
                    aria-label="Edit record"
                    className="w-9 h-9 flex items-center justify-center rounded-xl text-[#0A2E6E] hover:bg-[#EAF2FF] cursor-pointer"
                  >
                    <Pencil className="w-4.5 h-4.5" />
                  </button>{isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCallLog(callForm.id)}
                    aria-label="Delete record"
                    className="w-9 h-9 flex items-center justify-center rounded-xl text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>)}
                </>
              ) : isAdmin && activeForm === 'dealer' && editingDealerId ? (
                <button type="button" onClick={() => handleDeleteDealer(editingDealerId)} aria-label="Delete dealer" className="w-9 h-9 flex items-center justify-center rounded-xl text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"><Trash2 className="w-4.5 h-4.5" /></button>
              ) : (
                <button
                  type="button"
                  onClick={handleSync}
                  aria-label="Sync records"
                  className="w-9 h-9 flex items-center justify-center rounded-xl text-[#0A2E6E] hover:bg-[#EAF2FF] cursor-pointer"
                >
                  <RefreshCw className={`w-4.5 h-4.5 ${syncing ? 'animate-spin text-[#0B6EF3]' : ''}`} />
                </button>
              )}
            </div>
          </header>

          {/* Form Pages Top Filters (Visit / Outcome workflow) — consistent on mobile & desktop */}
          {!detailViewMode && ['call', 'verification', 'order', 'outcome'].includes(activeForm) && (
            <div className="flex items-center gap-1.5 px-3 py-2 bg-[#F5F8FD] border-b border-[#E6ECF5] overflow-x-auto shrink-0" aria-label="Visit workflow">
              {([
                { kind: 'call', label: 'Visit', product: false },
                { kind: 'verification', label: 'Verification', product: false },
                { kind: 'order', label: 'Product', product: true },
                { kind: 'order', label: 'Order & Payment', product: false },
                { kind: 'outcome', label: 'Follow-up', product: false },
              ] as const).map(({ kind, label, product }) => {
                const active = activeForm === kind && (kind !== 'order' || productEntryOpen === product);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => openVisitSection(kind, product)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#0B357A] text-white shadow-xs'
                        : 'text-[#476088] bg-white border border-[#DCE6F5] hover:bg-[#E4EEFC] hover:text-[#0A2E6E]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
          {/* Scrollable Form / Detail Body */}
          <div className="flex-1 overflow-y-auto fs-scroll px-4 pt-4 bg-white">
            {detailViewMode ? (
              <VisitDetailsView
                record={callForm}
                mode={detailViewMode}
                onEdit={() => {
                  const target: ActiveFormKind =
                    detailViewMode === 'order'
                      ? 'order'
                      : detailViewMode === 'outcome'
                      ? 'outcome'
                      : 'call';
                  setActiveForm(target);
                  setDetailViewMode(null);
                }}
                onDelete={isAdmin ? () => handleDeleteCallLog(callForm.id) : undefined}
                onShare={() => void handleShareRecord(callForm)}
                onOpenSection={(kind) => {
                  setActiveForm(kind);
                  setDetailViewMode(null);
                }}
              />
            ) : activeForm === 'call' ? (
              <ShopVisitForm
                formData={callForm}
                stateCode={callStateCode}
                cities={cities}
                salesmen={salesmen}
                dealerGeo={
                  dealers.find(
                    (d) =>
                      d.shopName.trim().toLowerCase() ===
                      callForm.shopName.trim().toLowerCase()
                  )?.shopLatLong || undefined
                }
                onChange={setCallForm}
                onSalesmanSelect={(name) => {
                  const mapped = SALESMAN_AUTOFILL[name];
                  setCallForm((prev) => ({
                    ...prev,
                    salesmanName: name,
                    tourRouteName: mapped?.route || prev.tourRouteName,
                  }));
                  if (mapped?.stateCode) setCallStateCode(mapped.stateCode);
                }}
                onStateCodeChange={setCallStateCode}
                onOpenShopPicker={() => setActiveModal('shop')}
                onOpenSalesmanPicker={() => setActiveModal('salesman')}
                lockSalesman={!isAdmin}
                salesmanMobile={loggedInSalesmanMobile}
                onSave={() => handleSaveCallRecord('visit')}
                onNotify={showToast}
                errors={callErrors}
              />
            ) : activeForm === 'verification' ? (
              <VisitVerificationForm
                formData={callForm}
                onChange={setCallForm}
                onOpenShopPicker={() => setActiveModal('shop')}
                onSave={() => handleSaveCallRecord('visit')}
                onNotify={showToast}
              />
            ) : activeForm === 'order' ? (
              <OrderPaymentForm
                key={`${callForm.callId}:${productEntryOpen}`}
                initiallyShowProduct={productEntryOpen}
                formData={callForm}
                onChange={setCallForm}
                onOpenShopPicker={() => setActiveModal('shop')}
                onSave={() => handleSaveCallRecord('order')}
              />
            ) : activeForm === 'outcome' ? (
              <VisitOutcomeForm
                formData={callForm}
                onChange={setCallForm}
                onOpenShopPicker={() => setActiveModal('shop')}
                onSave={() => handleSaveCallRecord('outcome')}
                errors={callErrors}
                linkedVisit={Boolean(editingCallId)}
                allowShopChange={quickFollowUp || !editingCallId}
                onStartNewVisit={quickFollowUp && editingCallId ? handleNewFollowUpVisit : undefined}
              />
            ) : activeForm === 'expense' ? (
              <ExpenseWizardForm
                formData={expenseForm}
                salesmen={salesmen}
                onChange={setExpenseForm}
                onSave={handleSaveExpenseReport}
                onNotify={showToast}
                step={expenseStep}
                onStepChange={setExpenseStep}
                isOnline={isOnline}
                lockSalesman={!isAdmin}
                salesmanMobile={loggedInSalesmanMobile}
              />
            ) : (
              <DealerMasterForm
                formData={dealerForm}
                onChange={setDealerForm}
                onOpenCityPicker={() => setActiveModal('city')}
                onNotify={showToast}
                onSave={handleSaveDealer}
                validationErrors={dealerErrors}
                requireVerification={!editingDealerId}
              />
            )}
          </div>
        </section>
      </div>

      {/* Searchable Selection Modals */}
      <SelectionModal
        isOpen={activeModal === 'shop'}
        title="Shop Name"
        options={Array.from(
          new Set([...dealers.map((d) => d.shopName).filter(Boolean), ...shops])
        )}
        value={currentModalValue}
        searchable
        allowCustomAdd={activeForm !== 'outcome'}
        onConfirm={handleModalConfirm}
        onAddCustom={(name) => setShops((prev) => [name, ...prev])}
        onClose={() => setActiveModal(null)}
      />

      <SelectionModal
        isOpen={isAdmin && activeModal === 'salesman'}
        title="Salesman Name"
        options={salesmen}
        value={currentModalValue}
        searchable
        allowCustomAdd
        onConfirm={handleModalConfirm}
        onAddCustom={(name) => setSalesmen((prev) => [name, ...prev])}
        onClose={() => setActiveModal(null)}
      />

      <SelectionModal
        isOpen={activeModal === 'outcome'}
        title="Call Outcome"
        options={CALL_OUTCOME_OPTIONS}
        value={currentModalValue}
        onConfirm={handleModalConfirm}
        onClose={() => setActiveModal(null)}
      />

      <SelectionModal
        isOpen={activeModal === 'payment'}
        title="Payment Mode"
        options={PAYMENT_MODE_OPTIONS}
        value={currentModalValue}
        onConfirm={handleModalConfirm}
        onClose={() => setActiveModal(null)}
      />

      <SelectionModal
        isOpen={activeModal === 'city'}
        title="City / District"
        options={cities}
        value={currentModalValue}
        searchable
        allowCustomAdd
        onConfirm={handleModalConfirm}
        onAddCustom={(name) => setCities((prev) => [name.toUpperCase(), ...prev])}
        onClose={() => setActiveModal(null)}
      />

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
          setSheetModalOpen(false);
          setPendingConfirm({
            title: 'Overwrite Google Sheet?',
            message: `Replace rows in "${selectedSpreadsheetName || 'Google Sheet'}" with current records?`,
            confirmLabel: 'Push All',
            action: async () => {
              await writeAllToSpreadsheet(
                googleToken,
                selectedSpreadsheetId,
                dealers,
                callLogs,
                expenses
              );
              showToast('Synced all records to Google Sheet.');
            },
          });
        }}
        onDisconnectSpreadsheet={() => {
          setSelectedSpreadsheetId('');
          setSelectedSpreadsheetName('');
          showToast('Disconnected spreadsheet.');
        }}
        currentWebhookUrl={sheetUrl}
        onSaveAndPullWebhook={async (url) => {
          saveConfiguredSheetUrl(url);
          setSheetUrl(url);
          const data = await fetchAllFromGoogleSheet(url);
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
          showToast('Pushed all records to Google Sheet.');
        }}
        onDisconnectWebhook={() => {
          saveConfiguredSheetUrl('');
          setSheetUrl('');
          showToast('Disconnected Apps Script URL.');
        }}
      />

      <AnimatePresence>
        {excelModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[65] bg-[#0A2E6E]/45 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setExcelModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[#F5F8FD] border border-[#DCE6F5] shadow-2xl overflow-hidden"
            >
              <div className="px-4 py-3 bg-white border-b border-[#E6ECF5] flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-extrabold text-[#0A2E6E]">
                    Excel Report Download
                  </h3>
                  <p className="text-[11.5px] text-[#52698E]">
                    {isAdmin
                      ? 'All salesmen monthly summary & details (.xlsx)'
                      : `${activeAuthUser.name} monthly sales report (.xlsx)`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setExcelModalOpen(false)}
                  aria-label="Close Excel download"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#52698E] hover:bg-[#EAF2FF] hover:text-[#0A2E6E] cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
              <div className="p-4">
                <ExcelReportCard
                  input={{
                    dealers,
                    callLogs,
                    expenses,
                    salesmen,
                    viewer: {
                      name: activeAuthUser.name,
                      mobile: activeAuthUser.mobile,
                      isAdmin,
                    },
                  }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || ''}
        message={pendingConfirm?.message || ''}
        confirmLabel={pendingConfirm?.confirmLabel}
        destructive={pendingConfirm?.destructive}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const job = pendingConfirm;
          setPendingConfirm(null);
          if (job) {
            void job.action().catch((err) => {
              handleSheetsError(err, 'Action failed.');
            });
          }
        }}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            role="status"
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[70] bg-[#0A2E6E] text-white text-[13px] font-semibold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 whitespace-nowrap max-w-[90vw] truncate"
          >
            <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
            <span className="truncate">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavTabButton({
  active,
  icon: Icon,
  label,
  onClick,
  compact = false,
}: {
  active: boolean;
  icon: typeof Home;
  label: string;
  onClick: () => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-0.5 min-h-[48px] cursor-pointer group min-w-0"
    >
      <Icon
        className={`${compact ? 'w-[20px] h-[20px]' : 'w-[22px] h-[22px]'} transition-colors ${
          active
            ? 'text-[#0B6EF3] stroke-[2.5]'
            : 'text-[#35507D] group-hover:text-[#0A2E6E] stroke-[1.9]'
        }`}
      />
      <span
        className={`${compact ? 'text-[9.5px]' : 'text-[10.5px]'} leading-tight whitespace-nowrap truncate max-w-full ${
          active ? 'font-bold text-[#0B6EF3]' : 'font-medium text-[#476088]'
        }`}
      >
        {label}
      </span>
    </button>
  );
}

