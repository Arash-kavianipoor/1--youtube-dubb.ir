export interface UserAccount {
  id: string;
  email: string;
  name?: string;
  role?: 'admin' | 'user';
  status?: 'pending' | 'approved' | 'rejected' | 'expired';
  authProvider?: 'email' | 'google';
  approvedMonths?: number;
  approvalDate?: string;
  expiresAt?: string;
  isExpired?: boolean;
  daysRemaining?: number;
  createdAt: string;
  lastLoginAt?: string;
  loginCount?: number;
  adminNotes?: string;
}

export interface AdminManagedUser extends UserAccount {
  keysCount: number;
  transCount: number;
}

export interface BlockedIpRecord {
  ip: string;
  reason: string;
  blockedAt: string;
  userAgent?: string;
  attemptsCount: number;
}

export interface SecurityEventLog {
  id: string;
  type:
    | 'honeypot_trap'
    | 'brute_force'
    | 'rate_limit_exceeded'
    | 'recaptcha_failed'
    | 'recaptcha_bot_blocked'
    | 'recaptcha_success'
    | 'admin_login_failed'
    | 'admin_login_success'
    | 'ip_blocked'
    | 'user_approved'
    | 'user_rejected'
    | (string & {});
  ip: string;
  details: string;
  createdAt: string;
}

export interface SavedApiKey {
  id: string;
  userId: string;
  slot: number; // 1 to 6
  name?: string; // Optional user-chosen custom name e.g. "کلید اکانت دوم یوتیوب"
  key: string;
  role: 'extract_translate' | 'tts';
  selectedModel?: string;
  updatedAt: string;
}

export interface SavedTranslationRecord {
  id: string;
  userId: string;
  title: string;
  targetLangCode: string;
  targetLangName: string;
  persianText: string;
  translatedText: string;
  segmentsCount?: number;
  durationSeconds?: number;
  createdAt: string;
}

export interface PaymentInvoice {
  id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  invoiceNumber: string;
  amount: number;
  planName: string;
  durationMonths: number;
  status: 'pending' | 'verified' | 'rejected';
  trackingCode?: string;
  cardLastDigits?: string;
  description?: string;
  adminNotes?: string;
  verifiedBy?: string;
  paidAt?: string;
  createdAt: string;
}

export interface CloudflareD1Config {
  databaseId: string;
  databaseName: string;
  connected: boolean;
  usersCount?: number;
  keysCount?: number;
  invoicesCount?: number;
  translationsCount?: number;
  blockedIpsCount?: number;
  securityLogsCount?: number;
}

export interface CloudflareD1Health {
  status: 'healthy' | 'degraded' | 'error';
  databaseName: string;
  databaseId: string;
  latencyMs: number;
  tables: {
    users: number;
    apiKeys: number;
    invoices: number;
    translations: number;
    blockedIps: number;
    securityLogs: number;
  };
  timestamp: string;
}

/**
 * Checks whether a user account has exceeded its active subscription or 2-day free trial limit.
 * Accurately calculates the elapsed time between account creation date and current time.
 */
export function checkIsUserExpired(user: UserAccount | null | undefined): boolean {
  if (!user) return true; // Guests must register/login to utilize free trial

  const email = (user.email || '').toLowerCase().trim();
  const name = (user.name || '').toLowerCase().trim();

  // Master admins and owners are exempt from expiration
  if (
    user.role === 'admin' ||
    email === 'sorena1company@gmail.com' ||
    email === 'arash@3niaz.ir' ||
    email === '3niaz.ir@gmail.com' ||
    email === 'kaviani@3niaz.ir' ||
    name === 'sorena' ||
    name === 'kaviani' ||
    name === 'arash'
  ) {
    return false;
  }

  const now = Date.now();

  // 1. Direct explicit status/isExpired flag
  if (user.isExpired === true || user.status === 'expired' || user.status === 'rejected') {
    return true;
  }

  // 2. Paid / approved subscription check
  if (user.approvedMonths && user.approvedMonths > 0) {
    if (user.expiresAt) {
      const expTime = new Date(user.expiresAt).getTime();
      if (!isNaN(expTime) && expTime <= now) {
        return true;
      }
    }
    return false;
  }

  // 3. Strict 2-day (48 hours) free trial calculation for regular unpaid users
  // Calculate exact difference between current date and account creation date
  if (!user.createdAt) {
    // Missing creation date: strictly treat as expired to prevent indefinite evasion
    return true;
  }

  const createdTime = new Date(user.createdAt).getTime();
  if (isNaN(createdTime) || createdTime <= 0) {
    return true;
  }

  const TRIAL_PERIOD_MS = 2 * 24 * 60 * 60 * 1000; // Exactly 48 hours = 2 days
  const elapsedDifferenceMs = now - createdTime;

  if (elapsedDifferenceMs >= TRIAL_PERIOD_MS) {
    return true;
  }

  // Also verify expiresAt if specifically set
  if (user.expiresAt) {
    const expTime = new Date(user.expiresAt).getTime();
    if (!isNaN(expTime) && expTime <= now) {
      return true;
    }
  }

  return false;
}


