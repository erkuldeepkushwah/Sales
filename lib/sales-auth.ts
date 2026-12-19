'use client';

import { getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import config from './sales-firebase-config.json';

const APP_NAME = 'sales-auth';
const MOBILE_DOMAIN = 'sales.sarkpe-d64ec.firebaseapp.com';

import type { SalesAuthUser } from './sales-roles';
export type { SalesAuthUser } from './sales-roles';

type AuthResult = { ok: true; user: SalesAuthUser } | { ok: false; error: string };

function salesAuth() {
  const app = getApps().find((candidate) => candidate.name === APP_NAME)
    ?? initializeApp(config, APP_NAME);
  return getAuth(app);
}

export function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
}

function mobileEmail(mobile: string): string {
  return `${mobile}@${MOBILE_DOMAIN}`;
}

function toSalesUser(user: User | null): Omit<SalesAuthUser, 'role'> | null {
  if (!user?.email) return null;
  const [mobile, domain] = user.email.toLowerCase().split('@');
  if (!/^\d{10}$/.test(mobile) || domain !== MOBILE_DOMAIN) return null;
  return {
    id: user.uid,
    name: user.displayName?.trim() || mobile,
    mobile,
    createdAt: user.metadata.creationTime || '',
  };
}

function authError(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : '';
  switch (code) {
    case 'auth/email-already-in-use': return 'This mobile number is already registered. Please login.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-login-credentials': return 'Incorrect mobile number or password.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements': return 'Password does not meet the Firebase password requirements.';
    case 'auth/user-disabled': return 'This account is disabled. Contact your administrator.';
    case 'auth/operation-not-allowed': return 'Email/password login is not enabled in Firebase. Contact your administrator.';
    case 'auth/network-request-failed': return 'Network unavailable. Check your internet and try again.';
    case 'auth/too-many-requests': return 'Too many attempts. Please try again later.';
    default: return 'Authentication failed. Please try again or contact your administrator.';
  }
}

async function verifySession(user: User): Promise<SalesAuthUser> {
  if (!toSalesUser(user)) throw new Error('Sales account required.');
  const response = await fetch('/api/session', {
    headers: { Authorization: `Bearer ${await user.getIdToken()}` }, cache: 'no-store',
  });
  const data = await response.json() as { user?: SalesAuthUser; error?: string };
  if (!response.ok || !data.user) throw new Error(data.error || 'Could not verify Sales account.');
  return data.user;
}

export function subscribeSalesAuth(onChange: (user: SalesAuthUser | null) => void): () => void {
  // Old browser-only sessions no longer grant access. Keep business records intact.
  try {
    window.localStorage.removeItem('field_sales_local_session_v1');
    window.sessionStorage.removeItem('field_sales_local_session_v1');
  } catch {
    // Storage may be unavailable in private browsers.
  }
  let generation = 0;
  let disposed = false;
  const unsubscribe = onAuthStateChanged(salesAuth(), async (user) => {
    const current = ++generation;
    if (!user) { onChange(null); return; }
    try {
      const verified = await verifySession(user);
      if (!disposed && current === generation) onChange(verified);
    } catch {
      if (!disposed && current === generation) onChange(null);
    }
  }, () => onChange(null));
  return () => { disposed = true; unsubscribe(); };
}

export async function signUpSales({ name: rawName, mobile: rawMobile, password }: {
  name: string; mobile: string; password: string;
}): Promise<AuthResult> {
  const name = rawName.trim();
  const mobile = normalizeMobile(rawMobile);
  if (name.length < 2) return { ok: false, error: 'Please enter your full name.' };
  if (!/^\d{10}$/.test(mobile)) return { ok: false, error: 'Please enter a valid 10-digit mobile number.' };
  if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };
  const auth = salesAuth();
  try {
    await setPersistence(auth, browserLocalPersistence);
    const { user } = await createUserWithEmailAndPassword(auth, mobileEmail(mobile), password);
    await updateProfile(user, { displayName: name });
    try {
      return { ok: true, user: await verifySession(user) };
    } catch (error) {
      await signOut(auth);
      return { ok: false, error: error instanceof Error ? error.message : 'Account verification failed.' };
    }
  } catch (error) {
    return { ok: false, error: authError(error) };
  }
}

export async function loginSales({ mobile: rawMobile, password, rememberMe }: {
  mobile: string; password: string; rememberMe: boolean;
}): Promise<AuthResult> {
  const mobile = normalizeMobile(rawMobile);
  if (!/^\d{10}$/.test(mobile)) return { ok: false, error: 'Please enter a valid 10-digit mobile number.' };
  if (!password) return { ok: false, error: 'Please enter your password.' };
  const auth = salesAuth();
  try {
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    const { user } = await signInWithEmailAndPassword(auth, mobileEmail(mobile), password);
    try {
      return { ok: true, user: await verifySession(user) };
    } catch (error) {
      await signOut(auth);
      return { ok: false, error: error instanceof Error ? error.message : 'Account verification failed.' };
    }
  } catch (error) {
    return { ok: false, error: authError(error) };
  }
}

export async function logoutSales(): Promise<void> {
  await signOut(salesAuth());
}

export async function authenticatedSalesFetch(path: '/api/data' | `/api/data?${string}` | '/api/users' | '/api/session', init: RequestInit = {}): Promise<Response> {
  const auth = salesAuth();
  const user = auth.currentUser;
  if (!user || !toSalesUser(user)) throw new Error('Login required.');
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  return fetch(path, { ...init, headers, cache: 'no-store' });
}

export function authenticatedDataFetch(init: RequestInit = {}): Promise<Response> {
  return authenticatedSalesFetch('/api/data', init);
}
