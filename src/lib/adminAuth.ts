import { AdminSession } from '../types/store';
import { isValidEmail, sanitizeText } from './sanitize';

export const ADMIN_SESSION_KEY = 'qalam_paper_admin_session_v2';
const ADMIN_DISPLAY_NAME_KEY = 'qalam_paper_admin_display_name';
const ADMIN_THROTTLE_KEY = 'qalam_paper_admin_attempts';
const LEGACY_ADMIN_KEYS = ['qalam_paper_admin_account', 'qalam_paper_admin_session'];
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000; // 30-second cooldown after 5 consecutive failed logins

// Locked single-administrator identity and PBKDF2-SHA256 verification digest
const AUTHORIZED_ADMIN_EMAIL = 'ghazalazafar77@gmail.com';
const AUTHORIZED_ADMIN_SALT = '0693fbec8c7cfe47f1358a28f5b70638';
const AUTHORIZED_ADMIN_PASSWORD_HASH =
  '790e46d46fce5e4c864a468b438cd9d544bbb1d9bb0e22a6166823a38c0d3fc2';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function clearLegacyKeys(): void {
  if (!isBrowser()) return;
  for (const key of LEGACY_ADMIN_KEYS) {
    window.localStorage.removeItem(key);
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateRandomHex(byteLength = 32): string {
  const buffer = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buffer);
  } else {
    for (let i = 0; i < buffer.length; i += 1) {
      buffer[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytesToHex(buffer);
}

async function derivePasswordHash(password: string, salt: string): Promise<string | null> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return null;
  }
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

function constantTimeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i += 1) {
    const ca = i < a.length ? a.charCodeAt(i) : 0;
    const cb = i < b.length ? b.charCodeAt(i) : 0;
    diff |= ca ^ cb;
  }
  return diff === 0;
}

function getStoredDisplayName(): string {
  if (!isBrowser()) return 'Store Administrator';
  const saved = window.localStorage.getItem(ADMIN_DISPLAY_NAME_KEY);
  const clean = saved ? sanitizeText(saved, 80) : '';
  return clean.length >= 2 ? clean : 'Store Administrator';
}

interface AttemptState {
  count: number;
  lockedUntil: number;
}

function readAttemptState(): AttemptState {
  if (!isBrowser()) return { count: 0, lockedUntil: 0 };
  try {
    const raw = window.localStorage.getItem(ADMIN_THROTTLE_KEY);
    if (!raw) return { count: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<AttemptState>;
    return {
      count: typeof parsed.count === 'number' && parsed.count >= 0 ? parsed.count : 0,
      lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0,
    };
  } catch {
    return { count: 0, lockedUntil: 0 };
  }
}

function recordFailedAttempt(): AttemptState {
  const prev = readAttemptState();
  const nextCount = prev.count + 1;
  const lockedUntil = nextCount >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0;
  const next: AttemptState = {
    count: nextCount >= MAX_FAILED_ATTEMPTS ? 0 : nextCount,
    lockedUntil,
  };
  if (isBrowser()) {
    try {
      window.localStorage.setItem(ADMIN_THROTTLE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

function clearAttemptState(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(ADMIN_THROTTLE_KEY);
}

export function getLoginLockoutRemainingSeconds(): number {
  const state = readAttemptState();
  if (state.lockedUntil <= Date.now()) return 0;
  return Math.ceil((state.lockedUntil - Date.now()) / 1000);
}

export function getActiveAdminSession(): AdminSession | null {
  if (!isBrowser()) return null;
  clearLegacyKeys();
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
    if (
      !parsed ||
      typeof parsed.sessionToken !== 'string' ||
      !/^[0-9a-f]{64}$/.test(parsed.sessionToken) ||
      typeof parsed.email !== 'string' ||
      parsed.role !== 'Administrator' ||
      typeof parsed.expiresAt !== 'string'
    ) {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
      return null;
    }

    if (parsed.email.trim().toLowerCase() !== AUTHORIZED_ADMIN_EMAIL) {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
      return null;
    }

    const expiresMs = new Date(parsed.expiresAt).getTime();
    if (!Number.isFinite(expiresMs) || Date.now() > expiresMs) {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
      return null;
    }

    return {
      sessionToken: parsed.sessionToken,
      email: AUTHORIZED_ADMIN_EMAIL,
      displayName: getStoredDisplayName(),
      role: 'Administrator',
      issuedAt: parsed.issuedAt || new Date().toISOString(),
      expiresAt: parsed.expiresAt,
    };
  } catch {
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
    return null;
  }
}

function createAndStoreSession(): AdminSession {
  const now = Date.now();
  const session: AdminSession = {
    sessionToken: generateRandomHex(32),
    email: AUTHORIZED_ADMIN_EMAIL,
    displayName: getStoredDisplayName(),
    role: 'Administrator',
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
  };
  if (isBrowser()) {
    clearLegacyKeys();
    window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
  }
  return session;
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }> {
  const remainingSec = getLoginLockoutRemainingSeconds();
  if (remainingSec > 0) {
    return {
      ok: false,
      error: `Too many failed sign-in attempts. Please wait ${remainingSec} seconds before trying again.`,
    };
  }

  const cleanEmail = sanitizeText(email, 120).toLowerCase();
  if (!isValidEmail(cleanEmail) || !password) {
    return { ok: false, error: 'Enter both a valid administrator email and password.' };
  }

  const candidateHash = await derivePasswordHash(password, AUTHORIZED_ADMIN_SALT);
  if (!candidateHash) {
    return {
      ok: false,
      error: 'Secure browser cryptography is required to sign in. Open the app over HTTPS or localhost.',
    };
  }

  const emailMatches = constantTimeEqual(cleanEmail, AUTHORIZED_ADMIN_EMAIL);
  const hashMatches = constantTimeEqual(candidateHash, AUTHORIZED_ADMIN_PASSWORD_HASH);

  if (!emailMatches || !hashMatches) {
    const nextState = recordFailedAttempt();
    if (nextState.lockedUntil > Date.now()) {
      return {
        ok: false,
        error: 'Too many failed attempts. Sign-in is temporarily paused for 30 seconds.',
      };
    }
    return {
      ok: false,
      error: 'Access denied. Invalid administrator email or password.',
    };
  }

  clearAttemptState();
  const session = createAndStoreSession();
  return { ok: true, session };
}

export function logoutAdmin(): void {
  if (isBrowser()) {
    clearLegacyKeys();
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
  }
}

export function updateAdminProfile(params: {
  displayName: string;
}): { ok: true; session: AdminSession } | { ok: false; error: string } {
  const currentSession = getActiveAdminSession();
  if (!currentSession) {
    return { ok: false, error: 'Unauthorized: Please sign in again.' };
  }

  const cleanName = sanitizeText(params.displayName, 80);
  if (cleanName.length < 2) {
    return { ok: false, error: 'Display name must be at least 2 characters.' };
  }

  if (isBrowser()) {
    window.localStorage.setItem(ADMIN_DISPLAY_NAME_KEY, cleanName);
  }

  const updatedSession: AdminSession = {
    ...currentSession,
    displayName: cleanName,
  };
  if (isBrowser()) {
    window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(updatedSession));
  }

  return { ok: true, session: updatedSession };
}
