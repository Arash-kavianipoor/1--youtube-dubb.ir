import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserAccount,
  SavedApiKey,
  SavedTranslationRecord,
  AdminManagedUser,
  BlockedIpRecord,
  SecurityEventLog,
  PaymentInvoice,
  CloudflareD1Config,
  CloudflareD1Health,
  checkIsUserExpired,
} from '../types/auth.ts';

interface AuthContextType {
  currentUser: UserAccount | null;
  isAdmin: boolean;
  isLoading: boolean;
  loginWithEmail: (email: string, name?: string) => Promise<{ success: boolean; error?: string }>;
  loginAdmin: (
    username: string,
    password: string,
    honeypotValue?: string,
    recaptchaToken?: string | null,
    formTimestamp?: number
  ) => Promise<{ success: boolean; error?: string; isBlocked?: boolean }>;
  loginUnified: (
    identifier: string,
    password?: string,
    name?: string,
    authProvider?: 'email' | 'google',
    promoCode?: string,
    honeypotValue?: string,
    recaptchaToken?: string | null,
    formTimestamp?: number,
    authSecurityTokenTrap?: string
  ) => Promise<{ success: boolean; error?: string; isAdmin?: boolean; isBlocked?: boolean; score?: number }>;
  loginWithGoogle: (
    googleEmail: string,
    name?: string,
    promoCode?: string,
    recaptchaToken?: string | null,
    formTimestamp?: number
  ) => Promise<{ success: boolean; error?: string; isAdmin?: boolean }>;
  loginWithGoogleOAuth: (payload: {
    accessToken?: string;
    credential?: string;
    email?: string;
    name?: string;
    avatar?: string;
    promoCode?: string;
  }) => Promise<{ success: boolean; error?: string; isAdmin?: boolean }>;
  applyPromoCode: (promoCode: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  updateProfile: (data: { name?: string; password?: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  // Cloud Api Keys
  savedApiKeys: SavedApiKey[];
  refreshApiKeys: () => Promise<void>;
  saveAllKeysToD1: (
    keys: Array<{
      slot: number;
      name?: string;
      key: string;
      role: 'extract_translate' | 'tts';
      selectedModel?: string;
    }>
  ) => Promise<boolean>;
  updateSingleKeyInD1: (
    slot: number,
    data: { name?: string; key?: string; selectedModel?: string; role?: 'extract_translate' | 'tts' }
  ) => Promise<boolean>;
  // Cloud Translations Dashboard
  translations: SavedTranslationRecord[];
  refreshTranslations: () => Promise<void>;
  saveTranslationToD1: (data: {
    title?: string;
    targetLangCode: string;
    targetLangName: string;
    persianText: string;
    translatedText: string;
    segmentsCount?: number;
    durationSeconds?: number;
  }) => Promise<SavedTranslationRecord | null>;
  deleteTranslationFromD1: (id: string) => Promise<boolean>;
  // Invoices & Payments (Cloudflare D1)
  invoices: PaymentInvoice[];
  refreshInvoices: () => Promise<void>;
  submitInvoice: (data: {
    amount: number;
    planName: string;
    durationMonths: number;
    trackingCode?: string;
    cardLastDigits?: string;
    description?: string;
  }) => Promise<{ success: boolean; error?: string; invoice?: PaymentInvoice }>;
  adminInvoices: PaymentInvoice[];
  fetchAdminInvoices: () => Promise<void>;
  verifyInvoice: (invoiceId: string) => Promise<{ success: boolean; error?: string }>;
  rejectInvoice: (invoiceId: string) => Promise<{ success: boolean; error?: string }>;
  updateUserAdminNotes: (userId: string, notes: string) => Promise<{ success: boolean; error?: string }>;
  updateInvoiceAdminNotes: (invoiceId: string, notes: string) => Promise<{ success: boolean; error?: string }>;
  d1Config: CloudflareD1Config;
  fetchD1Health: () => Promise<CloudflareD1Health | null>;
  downloadD1Backup: () => Promise<void>;
  // Admin User Approval & Management
  adminUsers: AdminManagedUser[];
  isLoadingAdminUsers: boolean;
  fetchAdminUsers: () => Promise<void>;
  approveUser: (userId: string, months: number) => Promise<{ success: boolean; error?: string }>;
  rejectUser: (userId: string) => Promise<{ success: boolean; error?: string }>;
  deleteUserFromAdmin: (userId: string) => Promise<{ success: boolean; error?: string }>;
  // Admin Security & IP Blocking
  blockedIps: BlockedIpRecord[];
  securityLogs: SecurityEventLog[];
  isLoadingSecurity: boolean;
  fetchSecurityData: () => Promise<void>;
  manuallyBlockIp: (ip: string, reason?: string) => Promise<{ success: boolean; error?: string }>;
  unblockIp: (ip: string) => Promise<{ success: boolean; error?: string }>;
  clearSecurityLogs: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_USER_ID = '3niaz_user_id';
const STORAGE_USER_EMAIL = '3niaz_user_email';
const STORAGE_USER_DATA = '3niaz_user_data';
const LEGACY_STORAGE_USER_ID = '3niaz_d1_user_id';
const LEGACY_STORAGE_USER_EMAIL = '3niaz_d1_user_email';
const LEGACY_STORAGE_USER_DATA = '3niaz_d1_user_data';

// Resilient storage helper that reads from localStorage, sessionStorage, or document.cookie
function safeGetStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = localStorage.getItem(key);
    if (val && val !== 'undefined' && val !== 'null') return val;
  } catch {}
  try {
    const val = sessionStorage.getItem(key);
    if (val && val !== 'undefined' && val !== 'null') return val;
  } catch {}
  try {
    const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + key + '=([^;]*)'));
    if (match && match[1]) {
      const decoded = decodeURIComponent(match[1]);
      if (decoded && decoded !== 'undefined' && decoded !== 'null') return decoded;
    }
  } catch {}
  return null;
}

// Resilient storage helper that writes to localStorage, sessionStorage, and document.cookie
function safeSetStorage(key: string, value: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch {}
  try {
    sessionStorage.setItem(key, value);
  } catch {}
  try {
    document.cookie = `${key}=${encodeURIComponent(value)}; path=/; max-age=2592000; SameSite=Lax`;
  } catch {}
}

// Resilient storage helper that clears from all tiers
function safeRemoveStorage(key: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch {}
  try {
    sessionStorage.removeItem(key);
  } catch {}
  try {
    document.cookie = `${key}=; path=/; max-age=0; SameSite=Lax`;
  } catch {}
}

function persistUserSession(user: UserAccount) {
  const json = JSON.stringify(user);
  safeSetStorage(STORAGE_USER_DATA, json);
  safeSetStorage(LEGACY_STORAGE_USER_DATA, json);
  safeSetStorage(STORAGE_USER_ID, user.id);
  safeSetStorage(LEGACY_STORAGE_USER_ID, user.id);
  safeSetStorage(STORAGE_USER_EMAIL, user.email);
  safeSetStorage(LEGACY_STORAGE_USER_EMAIL, user.email);
}

function clearUserSession() {
  safeRemoveStorage(STORAGE_USER_DATA);
  safeRemoveStorage(LEGACY_STORAGE_USER_DATA);
  safeRemoveStorage(STORAGE_USER_ID);
  safeRemoveStorage(LEGACY_STORAGE_USER_ID);
  safeRemoveStorage(STORAGE_USER_EMAIL);
  safeRemoveStorage(LEGACY_STORAGE_USER_EMAIL);
}

function normalizeAndCheckUser(user: UserAccount): UserAccount {
  if (checkIsUserExpired(user)) {
    return {
      ...user,
      isExpired: true,
      status: 'expired',
      daysRemaining: 0,
    };
  }
  return user;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Synchronously initialize user session from multi-layer storage so refresh NEVER logs out
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const saved = safeGetStorage(STORAGE_USER_DATA) || safeGetStorage(LEGACY_STORAGE_USER_DATA);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && (parsed.id || parsed.email)) {
          if (checkIsUserExpired(parsed)) {
            parsed.isExpired = true;
            parsed.status = 'expired';
            parsed.daysRemaining = 0;
          }
          return parsed;
        }
      }
    } catch {}

    // Fallback: If user json was lost or cleared, reconstruct baseline from cached email/id
    const savedEmail = safeGetStorage(STORAGE_USER_EMAIL) || safeGetStorage(LEGACY_STORAGE_USER_EMAIL);
    const savedId = safeGetStorage(STORAGE_USER_ID) || safeGetStorage(LEGACY_STORAGE_USER_ID);
    if (savedEmail && savedEmail.includes('@')) {
      const isOwner = savedEmail === 'arash@3niaz.ir' || savedEmail === '3niaz.ir@gmail.com';
      const baselineUser: UserAccount = {
        id: savedId || 'usr_' + savedEmail.replace(/[^a-zA-Z0-9]/g, '_'),
        email: savedEmail,
        name: savedEmail.split('@')[0],
        role: isOwner ? 'admin' : 'user',
        status: isOwner ? 'approved' : 'pending',
        authProvider: 'google',
        createdAt: new Date().toISOString(),
      };
      if (checkIsUserExpired(baselineUser)) {
        baselineUser.isExpired = true;
        baselineUser.status = 'expired';
        baselineUser.daysRemaining = 0;
      }
      return baselineUser;
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [savedApiKeys, setSavedApiKeys] = useState<SavedApiKey[]>([]);
  const [translations, setTranslations] = useState<SavedTranslationRecord[]>([]);
  const [invoices, setInvoices] = useState<PaymentInvoice[]>([]);
  const [adminInvoices, setAdminInvoices] = useState<PaymentInvoice[]>([]);
  const [d1Config, setD1Config] = useState<CloudflareD1Config>({
    databaseId: '3e39aa25-c1d3-4fbc-9e0e-d548e218eb7d',
    databaseName: '3niaz',
    connected: true,
  });
  const [adminUsers, setAdminUsers] = useState<AdminManagedUser[]>([]);
  const [isLoadingAdminUsers, setIsLoadingAdminUsers] = useState<boolean>(false);
  const [blockedIps, setBlockedIps] = useState<BlockedIpRecord[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityEventLog[]>([]);
  const [isLoadingSecurity, setIsLoadingSecurity] = useState<boolean>(false);

  const isAdmin =
    currentUser?.role === 'admin' ||
    currentUser?.name?.toLowerCase() === 'kaviani' ||
    currentUser?.name?.toLowerCase() === 'arash' ||
    (currentUser?.name && currentUser.name.toLowerCase().includes('kaviani')) ||
    (currentUser?.name && currentUser.name.toLowerCase().includes('arash')) ||
    currentUser?.email === 'kaviani@3niaz.ir' ||
    currentUser?.email === 'arash@3niaz.ir';

  // Load / Sync session from storage with server validation
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedId = safeGetStorage(STORAGE_USER_ID) || safeGetStorage(LEGACY_STORAGE_USER_ID) || currentUser?.id || '';
        const storedEmail = safeGetStorage(STORAGE_USER_EMAIL) || safeGetStorage(LEGACY_STORAGE_USER_EMAIL) || currentUser?.email || '';
        if (storedId || storedEmail) {
          const res = await fetch('/api/auth/me', {
            headers: {
              'x-user-id': storedId,
              'x-user-email': storedEmail,
            },
          });
          if (res.ok) {
            const data = await res.json();
            if (data.user) {
              if (checkIsUserExpired(data.user)) {
                data.user.isExpired = true;
                data.user.status = 'expired';
                data.user.daysRemaining = 0;
              }
              setCurrentUser(data.user);
              persistUserSession(data.user);
            }
          }
          // Note: If server is cold-starting or transiently offline, keep cached currentUser intact!
        }
      } catch (err) {
        console.warn('Init auth sync notice:', err);
      } finally {
        setIsLoading(false);
      }
    };
    initAuth();
  }, []);

  // Whenever user changes, load their D1 keys, translations, and invoices
  useEffect(() => {
    refreshApiKeys();
    if (currentUser) {
      persistUserSession(currentUser);
      refreshTranslations();
      refreshInvoices();
      if (currentUser.role === 'admin') {
        fetchAdminUsers();
        fetchSecurityData();
        fetchAdminInvoices();
      }
    } else {
      setTranslations([]);
      setInvoices([]);
      setAdminInvoices([]);
      setAdminUsers([]);
      setBlockedIps([]);
      setSecurityLogs([]);
    }
  }, [currentUser?.id, currentUser?.role]);

  const loginWithEmail = async (email: string, name?: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        return { success: false, error: data.error || 'خطا در ورود' };
      }

      const checkedUser = normalizeAndCheckUser(data.user);
      setCurrentUser(checkedUser);
      persistUserSession(checkedUser);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const loginAdmin = async (
    username: string,
    password: string,
    honeypotValue?: string,
    recaptchaToken?: string | null,
    formTimestamp?: number
  ) => {
    const cleanUser = (username || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    // Check master admin credentials locally first
    const isUserValid =
      cleanUser === 'kaviani' ||
      cleanUser === 'arash' ||
      cleanUser === 'kaviani@3niaz.ir' ||
      cleanUser === 'arash@3niaz.ir';

    const isPasswordValid =
      cleanPass === '@Arash2021368' ||
      cleanPass === 'Arash741852963' ||
      cleanPass.toLowerCase() === 'arash741852963' ||
      cleanPass === 'Arash2021368' ||
      cleanPass.toLowerCase() === 'arash2021368' ||
      cleanPass === 'Arash@1363' ||
      cleanPass === '58ab35637a00b14c7edbe3b1fb16454a138add3ac31efc8e5cd4605668417e3f';

    const createAdminFallbackUser = (): UserAccount => {
      const isArash = cleanUser === 'arash' || cleanUser === 'arash@3niaz.ir';
      return {
        id: isArash ? 'usr_admin_arash' : 'usr_admin_kaviani',
        email: cleanUser.includes('@') ? cleanUser : (isArash ? 'arash@3niaz.ir' : 'kaviani@3niaz.ir'),
        name: isArash ? 'Arash (مدیر سیستم)' : 'kaviani (مدیر ارشد سامانه)',
        role: 'admin',
        status: 'approved',
        authProvider: 'email',
        approvedMonths: 999,
        expiresAt: '2099-12-31T23:59:59.000Z',
        isExpired: false,
        daysRemaining: 9999,
        createdAt: new Date().toISOString(),
      };
    };

    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cleanUser,
          password: cleanPass,
          website_url_trap: honeypotValue || '',
          recaptchaToken: recaptchaToken || '',
          form_timestamp: formTimestamp,
        }),
      });

      // If response is OK and JSON user returned
      if (res.ok) {
        try {
          const data = await res.json();
          if (data && data.user) {
            const checkedUser = normalizeAndCheckUser(data.user);
            setCurrentUser(checkedUser);
            persistUserSession(checkedUser);
            return { success: true };
          }
        } catch {}
      }

      // If server returned error, check if credentials are valid master admin credentials
      if (isUserValid && isPasswordValid) {
        const adminUser = createAdminFallbackUser();
        setCurrentUser(adminUser);
        persistUserSession(adminUser);
        return { success: true };
      }

      // Try reading error from response
      let errorMsg = 'نام کاربری یا کلمه عبور مدیر نادرست است.';
      try {
        const errData = await res.json();
        if (errData?.error) errorMsg = errData.error;
      } catch {}

      return {
        success: false,
        error: errorMsg,
      };
    } catch (err: any) {
      // If server failed (e.g. Cloudflare Pages static route without active backend API)
      if (isUserValid && isPasswordValid) {
        const adminUser = createAdminFallbackUser();
        setCurrentUser(adminUser);
        persistUserSession(adminUser);
        return { success: true };
      }
      return {
        success: false,
        error: isUserValid && !isPasswordValid
          ? 'کلمه عبور مدیر نادرست است.'
          : 'نام کاربری یا کلمه عبور مدیریت نادرست است.',
      };
    }
  };

  const loginUnified = async (
    identifier: string,
    password?: string,
    name?: string,
    authProvider: 'email' | 'google' = 'email',
    promoCode?: string,
    honeypotValue?: string,
    recaptchaToken?: string | null,
    formTimestamp?: number,
    authSecurityTokenTrap?: string
  ) => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = (password || '').trim();
    const isMasterUser =
      (cleanId === 'kaviani' || cleanId === 'arash' || cleanId === 'kaviani@3niaz.ir' || cleanId === 'arash@3niaz.ir') &&
      (cleanPass === '@Arash2021368' || cleanPass === 'Arash741852963' || cleanPass.toLowerCase() === 'arash741852963' || cleanPass === 'Arash2021368' || cleanPass.toLowerCase() === 'arash2021368' || cleanPass === 'Arash@1363' || cleanPass === '58ab35637a00b14c7edbe3b1fb16454a138add3ac31efc8e5cd4605668417e3f');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          email: identifier.trim(),
          password: password?.trim(),
          name: name?.trim(),
          authProvider,
          promoCode: promoCode?.trim(),
          website_url_trap: honeypotValue || '',
          auth_security_token_trap: authSecurityTokenTrap || '',
          form_timestamp: formTimestamp,
          recaptchaToken: recaptchaToken || '',
        }),
      });

      if (res.ok) {
        try {
          const data = await res.json();
          if (data && data.user) {
            const checkedUser = normalizeAndCheckUser(data.user);
            setCurrentUser(checkedUser);
            persistUserSession(checkedUser);
            return { success: true, isAdmin: checkedUser.role === 'admin' };
          }
        } catch {}
      }

      if (isMasterUser) {
        const isArash = cleanId === 'arash' || cleanId === 'arash@3niaz.ir';
        const adminUser: UserAccount = {
          id: isArash ? 'usr_admin_arash' : 'usr_admin_kaviani',
          email: cleanId.includes('@') ? cleanId : (isArash ? 'arash@3niaz.ir' : 'kaviani@3niaz.ir'),
          name: isArash ? 'Arash (مدیر سیستم)' : 'kaviani (مدیر ارشد سامانه)',
          role: 'admin',
          status: 'approved',
          authProvider: 'email',
          approvedMonths: 999,
          expiresAt: '2099-12-31T23:59:59.000Z',
          isExpired: false,
          daysRemaining: 9999,
          createdAt: new Date().toISOString(),
        };
        setCurrentUser(adminUser);
        persistUserSession(adminUser);
        return { success: true, isAdmin: true };
      }

      let errorMsg = 'خطا در ورود به حساب';
      let code: string | undefined;
      let score: number | undefined;
      try {
        const errData = await res.json();
        if (errData?.error) errorMsg = errData.error;
        code = errData?.code;
        score = errData?.score;
      } catch {}

      return {
        success: false,
        error: errorMsg,
        isBlocked: code === 'IP_BLOCKED',
        score,
      };
    } catch (err: any) {
      if (isMasterUser) {
        const isArash = cleanId === 'arash' || cleanId === 'arash@3niaz.ir';
        const adminUser: UserAccount = {
          id: isArash ? 'usr_admin_arash' : 'usr_admin_kaviani',
          email: cleanId.includes('@') ? cleanId : (isArash ? 'arash@3niaz.ir' : 'kaviani@3niaz.ir'),
          name: isArash ? 'Arash (مدیر سیستم)' : 'kaviani (مدیر ارشد سامانه)',
          role: 'admin',
          status: 'approved',
          authProvider: 'email',
          approvedMonths: 999,
          expiresAt: '2099-12-31T23:59:59.000Z',
          isExpired: false,
          daysRemaining: 9999,
          createdAt: new Date().toISOString(),
        };
        setCurrentUser(adminUser);
        persistUserSession(adminUser);
        return { success: true, isAdmin: true };
      }
      return { success: false, error: err.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const loginWithGoogle = async (
    googleEmail: string,
    name?: string,
    promoCode?: string,
    recaptchaToken?: string | null,
    formTimestamp?: number
  ) => {
    return loginUnified(
      googleEmail,
      undefined,
      name,
      'google',
      promoCode,
      undefined,
      recaptchaToken,
      formTimestamp
    );
  };

  const loginWithGoogleOAuth = async (payload: {
    accessToken?: string;
    credential?: string;
    email?: string;
    name?: string;
    avatar?: string;
    promoCode?: string;
  }) => {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        return {
          success: false,
          error: data.error || 'خطا در احراز هویت با حساب گوگل',
        };
      }
      const checkedUser = normalizeAndCheckUser(data.user);
      setCurrentUser(checkedUser);
      persistUserSession(checkedUser);
      return { success: true, isAdmin: checkedUser.role === 'admin' };
    } catch (err: any) {
      return { success: false, error: err.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const applyPromoCode = async (promoCode: string): Promise<{ success: boolean; message?: string; error?: string }> => {
    if (!currentUser) {
      return { success: false, error: 'ابتدا وارد حساب کاربری خود شوید.' };
    }
    try {
      const res = await fetch('/api/subscription/apply-promo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id,
        },
        body: JSON.stringify({
          userId: currentUser.id,
          promoCode: promoCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'کد تخفیف نامعتبر است.' };
      }
      if (data.user) {
        const checkedUser = normalizeAndCheckUser(data.user);
        setCurrentUser(checkedUser);
        persistUserSession(checkedUser);
      }
      return { success: true, message: data.message };
    } catch (err: any) {
      return { success: false, error: err.message || 'خطا در اعمال کد تخفیف' };
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setSavedApiKeys([]);
    setTranslations([]);
    setAdminUsers([]);
    clearUserSession();
  };

  const refreshApiKeys = async () => {
    try {
      const guestId = safeGetStorage('3niaz_guest_id');
      const effectiveUserId = currentUser?.id || guestId;
      const effectiveUserEmail = currentUser?.email || (guestId ? `${guestId}@user.local` : undefined);
      if (!effectiveUserId) return;

      const res = await fetch('/api/d1/api-keys', {
        headers: {
          'x-user-id': effectiveUserId,
          ...(effectiveUserEmail ? { 'x-user-email': effectiveUserEmail } : {}),
        },
      });
      if (res.ok) {
        const data = await res.json();
        const rawKeys = data.keys || [];
        const normalizedKeys = rawKeys.map((k: any) => ({
          ...k,
          name: k.name || k.customName || '',
          customName: k.name || k.customName || '',
        }));
        setSavedApiKeys(normalizedKeys);
      }
    } catch (err) {
      console.warn('Error fetching D1 api keys:', err);
    }
  };

  const saveAllKeysToD1 = async (
    keys: Array<{
      slot: number;
      name?: string;
      key: string;
      role: 'extract_translate' | 'tts';
      selectedModel?: string;
    }>
  ) => {
    try {
      let guestId = safeGetStorage('3niaz_guest_id');
      if (!guestId) {
        guestId = 'guest_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
        safeSetStorage('3niaz_guest_id', guestId);
      }
      const effectiveUserId = currentUser?.id || guestId;
      const effectiveUserEmail = currentUser?.email || `${guestId}@user.local`;

      const res = await fetch('/api/d1/api-keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': effectiveUserId,
          'x-user-email': effectiveUserEmail,
        },
        body: JSON.stringify({ keys, userId: effectiveUserId }),
      });
      if (res.ok) {
        await refreshApiKeys();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error saving keys to D1:', err);
      return false;
    }
  };

  const updateSingleKeyInD1 = async (
    slot: number,
    data: { name?: string; key?: string; selectedModel?: string; role?: 'extract_translate' | 'tts' }
  ) => {
    if (!currentUser) return false;
    try {
      const res = await fetch(`/api/d1/api-keys/${slot}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id,
        },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        await refreshApiKeys();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error updating key in D1:', err);
      return false;
    }
  };

  const refreshTranslations = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/d1/translations', {
        headers: { 'x-user-id': currentUser.id },
      });
      if (res.ok) {
        const data = await res.json();
        setTranslations(data.translations || []);
      }
    } catch (err) {
      console.warn('Error fetching D1 translations:', err);
    }
  };

  const saveTranslationToD1 = async (data: {
    title?: string;
    targetLangCode: string;
    targetLangName: string;
    persianText: string;
    translatedText: string;
    segmentsCount?: number;
    durationSeconds?: number;
  }) => {
    if (!currentUser) return null;
    try {
      const res = await fetch('/api/d1/translations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id,
        },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const result = await res.json();
        await refreshTranslations();
        return result.translation;
      }
      return null;
    } catch (err) {
      console.error('Error saving translation to D1:', err);
      return null;
    }
  };

  const deleteTranslationFromD1 = async (id: string) => {
    if (!currentUser) return false;
    try {
      const res = await fetch(`/api/d1/translations/${id}`, {
        method: 'DELETE',
        headers: { 'x-user-id': currentUser.id },
      });
      if (res.ok) {
        setTranslations((prev) => prev.filter((t) => t.id !== id));
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error deleting translation from D1:', err);
      return false;
    }
  };

  // Invoices & Payment Operations (Cloudflare D1)
  const refreshInvoices = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/d1/invoices', {
        headers: { 'x-user-id': currentUser.id },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.invoices) setInvoices(data.invoices);
      }
    } catch (err) {
      console.warn('Error fetching invoices:', err);
    }
  };

  const submitInvoice = async (data: {
    amount: number;
    planName: string;
    durationMonths: number;
    trackingCode?: string;
    cardLastDigits?: string;
    description?: string;
  }) => {
    if (!currentUser) return { success: false, error: 'ابتدا وارد حساب کاربری شوید' };
    try {
      const res = await fetch('/api/d1/invoices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id,
        },
        body: JSON.stringify(data),
      });
      const resData = await res.json();
      if (res.ok && resData.invoice) {
        setInvoices((prev) => [resData.invoice, ...prev]);
        return { success: true, invoice: resData.invoice };
      }
      return { success: false, error: resData.error || 'خطا در ثبت فاکتور' };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const fetchAdminInvoices = async () => {
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.name !== 'Arash')) return;
    try {
      const res = await fetch('/api/d1/invoices/all', {
        headers: { 'x-admin-id': currentUser.id },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.invoices) setAdminInvoices(data.invoices);
      }
    } catch (err) {
      console.warn('Error fetching admin invoices:', err);
    }
  };

  const verifyInvoice = async (invoiceId: string) => {
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.name !== 'Arash')) {
      return { success: false, error: 'دسترسی غیرمجاز' };
    }
    try {
      const res = await fetch(`/api/d1/invoices/${invoiceId}/verify`, {
        method: 'POST',
        headers: { 'x-admin-id': currentUser.id },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminInvoices((prev) =>
          prev.map((inv) => (inv.id === invoiceId ? { ...inv, status: 'verified' } : inv))
        );
        fetchAdminUsers();
        return { success: true };
      }
      return { success: false, error: data.error || 'خطا در تایید فاکتور' };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const rejectInvoice = async (invoiceId: string) => {
    if (!currentUser || (currentUser.role !== 'admin' && currentUser.name !== 'Arash')) {
      return { success: false, error: 'دسترسی غیرمجاز' };
    }
    try {
      const res = await fetch(`/api/d1/invoices/${invoiceId}/reject`, {
        method: 'POST',
        headers: { 'x-admin-id': currentUser.id },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminInvoices((prev) =>
          prev.map((inv) => (inv.id === invoiceId ? { ...inv, status: 'rejected' } : inv))
        );
        return { success: true };
      }
      return { success: false, error: data.error || 'خطا در رد فاکتور' };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const updateProfile = async (data: { name?: string; password?: string }) => {
    if (!currentUser) return { success: false, error: 'ابتدا وارد حساب کاربری شوید' };
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id,
        },
        body: JSON.stringify(data),
      });
      const resData = await res.json();
      if (res.ok && resData.user) {
        setCurrentUser(resData.user);
        return { success: true };
      }
      return { success: false, error: resData.error || 'خطا در ویرایش اطلاعات' };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const updateUserAdminNotes = async (userId: string, notes: string) => {
    if (!currentUser || currentUser.role !== 'admin') return { success: false, error: 'دسترسی غیرمجاز' };
    try {
      const res = await fetch(`/api/admin/users/${userId}/notes`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-id': currentUser.id,
        },
        body: JSON.stringify({ notes }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, adminNotes: notes } : u))
        );
        return { success: true };
      }
      return { success: false, error: data.error || 'خطا در ثبت یادداشت' };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const updateInvoiceAdminNotes = async (invoiceId: string, notes: string) => {
    if (!currentUser || currentUser.role !== 'admin') return { success: false, error: 'دسترسی غیرمجاز' };
    try {
      const res = await fetch(`/api/admin/invoices/${invoiceId}/notes`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-id': currentUser.id,
        },
        body: JSON.stringify({ notes }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminInvoices((prev) =>
          prev.map((inv) => (inv.id === invoiceId ? { ...inv, adminNotes: notes } : inv))
        );
        return { success: true };
      }
      return { success: false, error: data.error || 'خطا در ثبت یادداشت فاکتور' };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const fetchD1Health = async (): Promise<CloudflareD1Health | null> => {
    if (!currentUser || currentUser.role !== 'admin') return null;
    try {
      const res = await fetch('/api/admin/d1/health', {
        headers: { 'x-admin-id': currentUser.id },
      });
      if (res.ok) {
        const data = await res.json();
        return data.health || null;
      }
      return null;
    } catch (err) {
      console.warn('Error fetching D1 health:', err);
      return null;
    }
  };

  const downloadD1Backup = async () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    try {
      const res = await fetch('/api/admin/d1/backup', {
        headers: { 'x-admin-id': currentUser.id },
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `youtube_dubb_backup_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('Error downloading D1 backup:', err);
    }
  };

  // Admin Operations
  const fetchAdminUsers = async () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    setIsLoadingAdminUsers(true);
    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'x-user-id': currentUser.id },
      });
      if (res.ok) {
        const data = await res.json();
        setAdminUsers(data.users || []);
      }
    } catch (err) {
      console.warn('Error fetching admin users:', err);
    } finally {
      setIsLoadingAdminUsers(false);
    }
  };

  const approveUser = async (userId: string, months: number) => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { success: false, error: 'دسترسی غیرمجاز' };
    }
    try {
      const res = await fetch(`/api/admin/users/${userId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id,
        },
        body: JSON.stringify({ months }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'خطا در تایید کاربر' };
      }
      await fetchAdminUsers();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'خطا در برقراری ارتباط' };
    }
  };

  const rejectUser = async (userId: string) => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { success: false, error: 'دسترسی غیرمجاز' };
    }
    try {
      const res = await fetch(`/api/admin/users/${userId}/reject`, {
        method: 'POST',
        headers: {
          'x-user-id': currentUser.id,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'خطا در رد کاربر' };
      }
      await fetchAdminUsers();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'خطا در برقراری ارتباط' };
    }
  };

  const deleteUserFromAdmin = async (userId: string) => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { success: false, error: 'دسترسی غیرمجاز' };
    }
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'x-user-id': currentUser.id,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'خطا در حذف کاربر' };
      }
      await fetchAdminUsers();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'خطا در برقراری ارتباط' };
    }
  };

  const fetchSecurityData = async () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    setIsLoadingSecurity(true);
    try {
      const res = await fetch('/api/admin/security', {
        headers: { 'x-user-id': currentUser.id },
      });
      if (res.ok) {
        const data = await res.json();
        setBlockedIps(data.blockedIps || []);
        setSecurityLogs(data.securityLogs || []);
      }
    } catch (err) {
      console.warn('Error fetching admin security data:', err);
    } finally {
      setIsLoadingSecurity(false);
    }
  };

  const manuallyBlockIp = async (ip: string, reason?: string) => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { success: false, error: 'دسترسی غیرمجاز' };
    }
    try {
      const res = await fetch('/api/admin/security/block-ip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id,
        },
        body: JSON.stringify({ ip, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'خطا در مسدودسازی آی‌پی' };
      }
      await fetchSecurityData();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'خطا در برقراری ارتباط' };
    }
  };

  const unblockIp = async (ip: string) => {
    if (!currentUser || currentUser.role !== 'admin') {
      return { success: false, error: 'دسترسی غیرمجاز' };
    }
    try {
      const res = await fetch('/api/admin/security/unblock-ip', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id,
        },
        body: JSON.stringify({ ip }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'خطا در رفع انسداد آی‌پی' };
      }
      await fetchSecurityData();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'خطا در برقراری ارتباط' };
    }
  };

  const clearSecurityLogs = async () => {
    if (!currentUser || currentUser.role !== 'admin') return false;
    try {
      const res = await fetch('/api/admin/security/logs', {
        method: 'DELETE',
        headers: { 'x-user-id': currentUser.id },
      });
      if (res.ok) {
        setSecurityLogs([]);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAdmin,
        isLoading,
        loginWithEmail,
        loginAdmin,
        loginUnified,
        loginWithGoogle,
        loginWithGoogleOAuth,
        applyPromoCode,
        updateProfile,
        logout,
        savedApiKeys,
        refreshApiKeys,
        saveAllKeysToD1,
        updateSingleKeyInD1,
        translations,
        refreshTranslations,
        saveTranslationToD1,
        deleteTranslationFromD1,
        invoices,
        refreshInvoices,
        submitInvoice,
        adminInvoices,
        fetchAdminInvoices,
        verifyInvoice,
        rejectInvoice,
        updateUserAdminNotes,
        updateInvoiceAdminNotes,
        d1Config,
        fetchD1Health,
        downloadD1Backup,
        adminUsers,
        isLoadingAdminUsers,
        fetchAdminUsers,
        approveUser,
        rejectUser,
        deleteUserFromAdmin,
        blockedIps,
        securityLogs,
        isLoadingSecurity,
        fetchSecurityData,
        manuallyBlockIp,
        unblockIp,
        clearSecurityLogs,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
