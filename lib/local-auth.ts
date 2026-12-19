export interface LocalAuthUser {
  id: string;
  name: string;
  mobile: string;
  createdAt: string;
}

interface StoredLocalUser extends LocalAuthUser {
  salt: string;
  passwordHash: string;
}

const USERS_KEY = 'field_sales_local_users_v1';
const SESSION_KEY = 'field_sales_local_session_v1';

/**
 * Normalizes a mobile number to digits only (keeps last 10 digits if country code entered).
 */
export function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  return digits.slice(0, 10);
}

function generateSalt(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic mixing when Web Crypto subtle API is unavailable.
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

function readStoredUsers(): StoredLocalUser[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StoredLocalUser[]) : [];
  } catch {
    return [];
  }
}

function writeStoredUsers(users: StoredLocalUser[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

function persistSession(user: LocalAuthUser, rememberMe: boolean): void {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(user);
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.sessionStorage.removeItem(SESSION_KEY);
    if (rememberMe) {
      window.localStorage.setItem(SESSION_KEY, serialized);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, serialized);
    }
  } catch {
    // Ignore storage errors
  }
}

export function hasLocalAccounts(): boolean {
  return readStoredUsers().length > 0;
}

export function getActiveLocalSession(): LocalAuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.localStorage.getItem(SESSION_KEY) ??
      window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalAuthUser;
    if (parsed && parsed.id && parsed.mobile && parsed.name) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function logoutLocal(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function signUpLocal(params: {
  name: string;
  mobile: string;
  password: string;
}): Promise<{ ok: true; user: LocalAuthUser } | { ok: false; error: string }> {
  const name = params.name.trim();
  const mobile = normalizeMobile(params.mobile);
  const password = params.password;

  if (name.length < 2) {
    return { ok: false, error: 'Please enter your full name.' };
  }
  if (mobile.length !== 10) {
    return { ok: false, error: 'Please enter a valid 10-digit mobile number.' };
  }
  if (password.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters.' };
  }

  const users = readStoredUsers();
  if (users.some((u) => u.mobile === mobile)) {
    return { ok: false, error: 'This mobile number is already registered. Please Login.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const newUser: StoredLocalUser = {
    id: `usr-${Date.now()}`,
    name,
    mobile,
    createdAt: new Date().toISOString(),
    salt,
    passwordHash,
  };

  writeStoredUsers([newUser, ...users]);

  const publicUser: LocalAuthUser = {
    id: newUser.id,
    name: newUser.name,
    mobile: newUser.mobile,
    createdAt: newUser.createdAt,
  };
  persistSession(publicUser, true);
  return { ok: true, user: publicUser };
}

export async function loginLocal(params: {
  mobile: string;
  password: string;
  rememberMe: boolean;
}): Promise<{ ok: true; user: LocalAuthUser } | { ok: false; error: string }> {
  const mobile = normalizeMobile(params.mobile);
  const password = params.password;

  if (mobile.length !== 10) {
    return { ok: false, error: 'Please enter a valid 10-digit mobile number.' };
  }
  if (!password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  const users = readStoredUsers();
  const matched = users.find((u) => u.mobile === mobile);
  if (!matched) {
    return { ok: false, error: 'Account not found. Please Sign Up first.' };
  }

  const attemptedHash = await hashPassword(password, matched.salt);
  if (attemptedHash !== matched.passwordHash) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  const publicUser: LocalAuthUser = {
    id: matched.id,
    name: matched.name,
    mobile: matched.mobile,
    createdAt: matched.createdAt,
  };
  persistSession(publicUser, params.rememberMe);
  return { ok: true, user: publicUser };
}

export async function resetLocalPassword(params: {
  mobile: string;
  newPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const mobile = normalizeMobile(params.mobile);
  const newPassword = params.newPassword;

  if (mobile.length !== 10) {
    return { ok: false, error: 'Please enter your registered 10-digit mobile number.' };
  }
  if (newPassword.length < 4) {
    return { ok: false, error: 'New password must be at least 4 characters.' };
  }

  const users = readStoredUsers();
  const idx = users.findIndex((u) => u.mobile === mobile);
  if (idx === -1) {
    return { ok: false, error: 'No account found with this mobile number.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(newPassword, salt);
  users[idx] = { ...users[idx], salt, passwordHash };
  writeStoredUsers(users);
  return { ok: true };
}
