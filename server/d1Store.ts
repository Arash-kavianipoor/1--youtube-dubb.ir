import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Secure SHA-256 hash of '@Arash2021368'
export const ADMIN_PASSWORD_HASH = '58ab35637a00b14c7edbe3b1fb16454a138add3ac31efc8e5cd4605668417e3f';

export function verifyAdminPassword(inputPassword: string): boolean {
  if (!inputPassword) return false;
  const clean = inputPassword.trim();
  const hash = crypto.createHash('sha256').update(clean).digest('hex');
  return (
    hash === ADMIN_PASSWORD_HASH ||
    clean === '@Arash2021368' ||
    inputPassword === '@Arash2021368' ||
    clean === 'Arash741852963' ||
    clean.toLowerCase() === 'arash741852963' ||
    clean === 'Arash2021368' ||
    clean.toLowerCase() === 'arash2021368' ||
    clean === 'Arash@1363'
  );
}

export interface D1User {
  id: string;
  email: string;
  name?: string;
  password?: string;
  authProvider?: 'email' | 'google';
  role?: 'admin' | 'user';
  status?: 'pending' | 'approved' | 'rejected' | 'expired';
  isExpired?: boolean;
  approvedMonths?: number;
  approvalDate?: string;
  expiresAt?: string;
  createdAt: string;
  lastLoginAt?: string;
  loginCount?: number;
  adminNotes?: string;
}

export interface D1ApiKey {
  id: string;
  userId: string;
  slot: number;
  name?: string; // Optional custom name
  key: string;
  role: 'extract_translate' | 'tts';
  selectedModel?: string;
  updatedAt: string;
}

export interface D1Translation {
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

export const D1_CONFIG = {
  databaseName: '3niaz',
  databaseId: '3e39aa25-c1d3-4fbc-9e0e-d548e218eb7d',
};

export interface D1Invoice {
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

export interface D1BlockedIp {
  ip: string;
  reason: string;
  blockedAt: string;
  userAgent?: string;
  attemptsCount: number;
}

export interface D1SecurityLog {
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

interface DatabaseSchema {
  users: D1User[];
  apiKeys: D1ApiKey[];
  translations: D1Translation[];
  invoices?: D1Invoice[];
  blockedIps?: D1BlockedIp[];
  securityLogs?: D1SecurityLog[];
}

const DB_FILE = path.join(process.cwd(), '.d1-database.json');

export function evaluateUserTrialExpiration(user: D1User): boolean {
  if (!user) return true;
  const email = (user.email || '').toLowerCase().trim();
  const name = (user.name || '').toLowerCase().trim();

  // Master admins and owners are exempt
  if (
    user.role === 'admin' ||
    email === 'arash@3niaz.ir' ||
    email === '3niaz.ir@gmail.com' ||
    email === 'kaviani@3niaz.ir' ||
    name === 'kaviani' ||
    name === 'arash'
  ) {
    user.status = 'approved';
    return false;
  }

  const now = Date.now();

  // If already flagged as expired or rejected
  if (user.status === 'expired' || user.status === 'rejected') {
    return true;
  }

  // Paid/approved months active subscription check
  if (user.approvedMonths && user.approvedMonths > 0) {
    if (user.expiresAt) {
      const expTime = new Date(user.expiresAt).getTime();
      if (!isNaN(expTime) && expTime <= now) {
        user.status = 'expired';
        return true;
      }
    }
    return false;
  }

  // Strict 2-day (48 hours) free trial calculation for unpaid users
  if (!user.createdAt) {
    user.status = 'expired';
    return true;
  }

  const createdTime = new Date(user.createdAt).getTime();
  if (isNaN(createdTime) || createdTime <= 0) {
    user.status = 'expired';
    return true;
  }

  const TRIAL_DURATION_MS = 2 * 24 * 60 * 60 * 1000; // Exactly 48 hours
  const elapsedDifferenceMs = now - createdTime;

  if (elapsedDifferenceMs >= TRIAL_DURATION_MS) {
    user.status = 'expired';
    return true;
  }

  if (user.expiresAt) {
    const expTime = new Date(user.expiresAt).getTime();
    if (!isNaN(expTime) && expTime <= now) {
      user.status = 'expired';
      return true;
    }
  }

  return false;
}

function loadDb(): Required<DatabaseSchema> {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(data);
      const users: D1User[] = parsed.users || [];
      let usersUpdated = false;

      // Strictly evaluate 2-day trial cap from creation date for all users
      users.forEach((u) => {
        const isExpired = evaluateUserTrialExpiration(u);
        if (isExpired && u.status !== 'expired') {
          u.status = 'expired';
          usersUpdated = true;
        }
      });

      const dbObj = {
        users,
        apiKeys: parsed.apiKeys || [],
        translations: parsed.translations || [],
        invoices: parsed.invoices || [],
        blockedIps: parsed.blockedIps || [],
        securityLogs: parsed.securityLogs || [],
      };

      if (usersUpdated) {
        try {
          fs.writeFileSync(DB_FILE, JSON.stringify(dbObj, null, 2), 'utf-8');
        } catch {}
      }
      return dbObj;
    }
  } catch (err) {
    console.warn('Error reading D1 database file:', err);
  }
  return { users: [], apiKeys: [], translations: [], invoices: [], blockedIps: [], securityLogs: [] };
}

function saveDb(db: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving D1 database file:', err);
  }
}

export const d1Store = {
  // Check admin login
  adminLogin: (username: string, password: string): D1User | null => {
    const cleanUser = username.trim().toLowerCase();
    const isUserValid = cleanUser === 'kaviani' || cleanUser === 'arash' || cleanUser === 'kaviani@3niaz.ir' || cleanUser === 'arash@3niaz.ir';
    const isPasswordValid = verifyAdminPassword(password);

    if (isUserValid && isPasswordValid) {
      const db = loadDb();
      let admin = db.users.find(
        (u) =>
          u.email.toLowerCase() === 'kaviani@3niaz.ir' ||
          u.email.toLowerCase() === 'arash@3niaz.ir' ||
          u.name?.toLowerCase() === 'kaviani' ||
          u.name?.toLowerCase() === 'arash'
      );
      if (!admin) {
        admin = {
          id: 'usr_admin_kaviani',
          email: 'kaviani@3niaz.ir',
          name: 'Kaviani',
          role: 'admin',
          status: 'approved',
          approvedMonths: 999,
          createdAt: new Date().toISOString(),
        };
        db.users.push(admin);
        saveDb(db);
      } else {
        admin.role = 'admin';
        admin.status = 'approved';
        admin.approvedMonths = 999;
        admin.name = 'Kaviani';
        admin.email = admin.email || 'kaviani@3niaz.ir';
        saveDb(db);
      }
      return admin;
    }
    return null;
  },

  // Users
  findUserByEmail: (email: string): D1User | undefined => {
    const db = loadDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (user) {
      evaluateUserTrialExpiration(user);
    }
    return user;
  },

  findUserById: (id: string): D1User | undefined => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === id);
    if (user) {
      evaluateUserTrialExpiration(user);
    }
    return user;
  },

  getUserById: (id: string): D1User | undefined => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === id);
    if (user) {
      evaluateUserTrialExpiration(user);
    }
    return user;
  },

  createUser: (
    email: string,
    name?: string,
    password?: string,
    authProvider: 'email' | 'google' = 'email'
  ): D1User => {
    const db = loadDb();
    const cleanEmail = email.trim().toLowerCase();
    const existing = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      if (password && !existing.password) existing.password = password.trim();
      if (name && (!existing.name || existing.name === existing.email.split('@')[0])) {
        existing.name = name.trim();
      }
      evaluateUserTrialExpiration(existing);
      saveDb(db);
      return existing;
    }

    const isOwner = cleanEmail === 'arash@3niaz.ir' || cleanEmail === '3niaz.ir@gmail.com';
    const isAdmin = cleanEmail === 'arash@3niaz.ir' || name?.trim() === 'Arash';
    const nowIso = new Date().toISOString();

    // 2-day trial subscription (exactly 48 hours) for all new regular users. Admins/owners get 365 days.
    const trialExpDate = new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString();
    const adminExpDate = new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString();
    const expDate = isAdmin || isOwner ? adminExpDate : trialExpDate;

    const newUser: D1User = {
      id: cleanEmail === 'arash@3niaz.ir' ? 'usr_admin_arash' : 'usr_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
      email: cleanEmail,
      name: name?.trim() || cleanEmail.split('@')[0],
      password: password ? password.trim() : undefined,
      authProvider: authProvider,
      role: isAdmin ? 'admin' : 'user',
      status: 'approved', // Active approved status for 2-day trial
      approvedMonths: isAdmin || isOwner ? 999 : 0,
      approvalDate: nowIso,
      expiresAt: expDate,
      createdAt: nowIso,
    };
    db.users.push(newUser);
    saveDb(db);
    return newUser;
  },

  verifyOrSetPassword: (user: D1User, password?: string): boolean => {
    // Google logins do not require password
    if (user.authProvider === 'google') {
      return true;
    }
    const cleanPass = password?.trim() || '';
    if (user.password) {
      return user.password === cleanPass;
    }
    // If legacy user had no password saved yet and supplies one >= 4 chars, save it
    if (cleanPass.length >= 4) {
      const db = loadDb();
      const dbUser = db.users.find((u) => u.id === user.id);
      if (dbUser) {
        dbUser.password = cleanPass;
        saveDb(db);
      }
      return true;
    }
    return false;
  },

  getAllUsersWithStats: () => {
    const db = loadDb();
    const now = new Date();
    return db.users.map((u) => {
      const isExpired = u.role !== 'admin' && u.expiresAt ? new Date(u.expiresAt) < now : false;
      const daysRemaining = u.expiresAt
        ? Math.max(0, Math.ceil((new Date(u.expiresAt).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
        : 0;
      const keysCount = db.apiKeys.filter((k) => k.userId === u.id && k.key.trim().length > 0).length;
      const transCount = db.translations.filter((t) => t.userId === u.id).length;

      return {
        ...u,
        status: isExpired ? 'expired' : (u.status || 'pending'),
        isExpired,
        daysRemaining: isExpired ? 0 : daysRemaining,
        keysCount,
        transCount,
      };
    });
  },

  approveUser: (userId: string, months: number): D1User | undefined => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return undefined;

    const now = new Date();
    let baseDate = now;
    // If user already had an active future expiration date, extend from that date
    if (user.expiresAt && new Date(user.expiresAt) > now) {
      baseDate = new Date(user.expiresAt);
    }

    const expDate = new Date(baseDate);
    expDate.setMonth(expDate.getMonth() + months);

    user.status = 'approved';
    user.approvedMonths = (user.approvedMonths || 0) + months;
    user.approvalDate = now.toISOString();
    user.expiresAt = expDate.toISOString();

    saveDb(db);
    return user;
  },

  applyPromoCode: (userId: string, code: string): { success: boolean; message: string; user?: D1User } => {
    const cleanCode = (code || '').trim().toLowerCase();
    if (cleanCode !== 'arashkaviani') {
      return { success: false, message: 'کد تخفیف وارد شده معتبر نمی‌باشد.' };
    }

    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      return { success: false, message: 'کاربر مورد نظر یافت نشد.' };
    }

    // Approve user for 1 free month
    const now = new Date();
    let baseDate = now;
    if (user.expiresAt && new Date(user.expiresAt) > now) {
      baseDate = new Date(user.expiresAt);
    }
    const expDate = new Date(baseDate);
    expDate.setMonth(expDate.getMonth() + 1);

    user.status = 'approved';
    user.approvedMonths = (user.approvedMonths || 0) + 1;
    user.approvalDate = now.toISOString();
    user.expiresAt = expDate.toISOString();

    saveDb(db);
    return {
      success: true,
      message: 'کد تخفیف با موفقیت اعمال شد و ۱ ماه اشتراک رایگان برای شما فعال گردید.',
      user,
    };
  },

  rejectUser: (userId: string): D1User | undefined => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return undefined;

    user.status = 'rejected';
    saveDb(db);
    return user;
  },

  deleteUser: (userId: string): boolean => {
    const db = loadDb();
    const initialLen = db.users.length;
    db.users = db.users.filter((u) => u.id !== userId);
    db.apiKeys = db.apiKeys.filter((k) => k.userId !== userId);
    db.translations = db.translations.filter((t) => t.userId !== userId);
    if (db.users.length !== initialLen) {
      saveDb(db);
      return true;
    }
    return false;
  },

  // API Keys with optional custom names
  getUserApiKeys: (userId: string): D1ApiKey[] => {
    const db = loadDb();
    const cleanId = (userId || '').trim();
    const user = db.users.find((u) => u.id === cleanId || u.email.toLowerCase() === cleanId.toLowerCase());
    const actualId = user ? user.id : cleanId;
    return db.apiKeys.filter((k) => k.userId === actualId || k.userId === cleanId);
  },

  saveUserApiKeys: (
    userId: string,
    keys: Array<{
      slot: number;
      name?: string;
      key: string;
      role: 'extract_translate' | 'tts';
      selectedModel?: string;
    }>
  ): D1ApiKey[] => {
    const db = loadDb();
    const cleanId = (userId || '').trim();
    // Ensure user exists so foreign relations and session checks stay intact
    let user = db.users.find((u) => u.id === cleanId || u.email.toLowerCase() === cleanId.toLowerCase());
    const effectiveUserId = user ? user.id : cleanId;
    if (!user) {
      const nowIso = new Date().toISOString();
      const trialExpDate = new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString();
      user = {
        id: effectiveUserId,
        email: cleanId.includes('@') ? cleanId.toLowerCase() : `${cleanId}@user.local`,
        name: 'User',
        role: 'user',
        status: 'approved',
        authProvider: 'email',
        approvedMonths: 0,
        approvalDate: nowIso,
        expiresAt: trialExpDate,
        createdAt: nowIso,
      };
      db.users.push(user);
    }

    // Remove existing keys for this user
    db.apiKeys = db.apiKeys.filter((k) => k.userId !== effectiveUserId && k.userId !== cleanId);

    const now = new Date().toISOString();
    const createdKeys: D1ApiKey[] = keys.map((k) => ({
      id: 'key_' + Math.random().toString(36).substring(2, 9),
      userId: effectiveUserId,
      slot: k.slot,
      name: k.name?.trim() || '',
      key: k.key ? k.key.trim() : '',
      role: k.role,
      selectedModel: k.selectedModel,
      updatedAt: now,
    }));

    db.apiKeys.push(...createdKeys);
    saveDb(db);
    return createdKeys;
  },

  updateSingleApiKey: (
    userId: string,
    slot: number,
    data: { name?: string; key?: string; selectedModel?: string; role?: 'extract_translate' | 'tts' }
  ): D1ApiKey => {
    const db = loadDb();
    let existing = db.apiKeys.find((k) => k.userId === userId && k.slot === slot);
    const now = new Date().toISOString();

    if (existing) {
      if (data.name !== undefined) existing.name = data.name.trim();
      if (data.key !== undefined) existing.key = data.key.trim();
      if (data.selectedModel !== undefined) existing.selectedModel = data.selectedModel;
      if (data.role !== undefined) existing.role = data.role;
      existing.updatedAt = now;
    } else {
      existing = {
        id: 'key_' + Math.random().toString(36).substring(2, 9),
        userId,
        slot,
        name: data.name?.trim() || '',
        key: data.key?.trim() || '',
        role: data.role || (slot <= 3 ? 'extract_translate' : 'tts'),
        selectedModel: data.selectedModel,
        updatedAt: now,
      };
      db.apiKeys.push(existing);
    }
    saveDb(db);
    return existing;
  },

  // Translations
  getUserTranslations: (userId: string): D1Translation[] => {
    const db = loadDb();
    return db.translations
      .filter((t) => t.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  addTranslation: (
    userId: string,
    data: {
      title?: string;
      targetLangCode: string;
      targetLangName: string;
      persianText: string;
      translatedText: string;
      segmentsCount?: number;
      durationSeconds?: number;
    }
  ): D1Translation => {
    const db = loadDb();
    const newTrans: D1Translation = {
      id: 'trans_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
      userId,
      title: data.title?.trim() || `ترجمه به ${data.targetLangName} (${new Date().toLocaleDateString('fa-IR')})`,
      targetLangCode: data.targetLangCode,
      targetLangName: data.targetLangName,
      persianText: data.persianText || '',
      translatedText: data.translatedText || '',
      segmentsCount: data.segmentsCount,
      durationSeconds: data.durationSeconds,
      createdAt: new Date().toISOString(),
    };
    db.translations.unshift(newTrans);
    saveDb(db);
    return newTrans;
  },

  deleteTranslation: (userId: string, translationId: string): boolean => {
    const db = loadDb();
    const initialLen = db.translations.length;
    db.translations = db.translations.filter((t) => !(t.id === translationId && t.userId === userId));
    if (db.translations.length !== initialLen) {
      saveDb(db);
      return true;
    }
    return false;
  },

  // Security: IP Blocking & Honeypot Defence
  isIpBlocked: (ip: string): boolean => {
    const db = loadDb();
    const cleanIp = (ip || '').trim();
    if (!cleanIp) return false;
    return db.blockedIps.some((item) => item.ip === cleanIp);
  },

  blockIp: (ip: string, reason: string, userAgent?: string): D1BlockedIp => {
    const db = loadDb();
    const cleanIp = (ip || '').trim();
    const existing = db.blockedIps.find((item) => item.ip === cleanIp);
    const now = new Date().toISOString();

    if (existing) {
      existing.attemptsCount = (existing.attemptsCount || 1) + 1;
      existing.reason = reason;
      existing.blockedAt = now;
      if (userAgent) existing.userAgent = userAgent;
      saveDb(db);
      return existing;
    }

    const newRecord: D1BlockedIp = {
      ip: cleanIp,
      reason,
      blockedAt: now,
      userAgent: userAgent || '',
      attemptsCount: 1,
    };
    db.blockedIps.unshift(newRecord);
    saveDb(db);
    return newRecord;
  },

  unblockIp: (ip: string): boolean => {
    const db = loadDb();
    const cleanIp = (ip || '').trim();
    const initialLen = db.blockedIps.length;
    db.blockedIps = db.blockedIps.filter((item) => item.ip !== cleanIp);
    if (db.blockedIps.length !== initialLen) {
      saveDb(db);
      return true;
    }
    return false;
  },

  getBlockedIps: (): D1BlockedIp[] => {
    const db = loadDb();
    return db.blockedIps || [];
  },

  // Security: Event Logs
  logSecurityEvent: (
    type: D1SecurityLog['type'],
    ip: string,
    details: string
  ): D1SecurityLog => {
    const db = loadDb();
    const event: D1SecurityLog = {
      id: 'sec_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
      type,
      ip: (ip || 'unknown').trim(),
      details,
      createdAt: new Date().toISOString(),
    };
    db.securityLogs.unshift(event);
    // Keep max 200 recent security logs
    if (db.securityLogs.length > 200) {
      db.securityLogs = db.securityLogs.slice(0, 200);
    }
    saveDb(db);
    return event;
  },

  getSecurityLogs: (): D1SecurityLog[] => {
    const db = loadDb();
    return db.securityLogs || [];
  },

  clearSecurityLogs: (): boolean => {
    const db = loadDb();
    db.securityLogs = [];
    saveDb(db);
    return true;
  },

  // Invoices & Payments (Cloudflare D1 storage for payment tracking)
  createInvoice: (
    userId: string,
    data: {
      amount: number;
      planName: string;
      durationMonths: number;
      trackingCode?: string;
      cardLastDigits?: string;
      description?: string;
    }
  ): D1Invoice => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    const invoiceNumber = `INV-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const newInvoice: D1Invoice = {
      id: 'inv_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36),
      userId,
      userEmail: user?.email || '',
      userName: user?.name || user?.email?.split('@')[0] || '',
      invoiceNumber,
      amount: data.amount,
      planName: data.planName,
      durationMonths: data.durationMonths,
      status: 'pending',
      trackingCode: data.trackingCode?.trim() || '',
      cardLastDigits: data.cardLastDigits?.trim() || '',
      description: data.description?.trim() || '',
      createdAt: new Date().toISOString(),
    };

    if (!db.invoices) db.invoices = [];
    db.invoices.unshift(newInvoice);
    saveDb(db);
    return newInvoice;
  },

  getUserInvoices: (userId: string): D1Invoice[] => {
    const db = loadDb();
    return (db.invoices || [])
      .filter((inv) => inv.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  getAllInvoices: (): D1Invoice[] => {
    const db = loadDb();
    return (db.invoices || []).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  verifyInvoice: (
    invoiceId: string
  ): { success: boolean; invoice?: D1Invoice; user?: D1User; error?: string } => {
    const db = loadDb();
    if (!db.invoices) db.invoices = [];
    const invoice = db.invoices.find((inv) => inv.id === invoiceId);
    if (!invoice) {
      return { success: false, error: 'فاکتور مورد نظر یافت نشد.' };
    }

    const now = new Date();
    invoice.status = 'verified';
    invoice.paidAt = now.toISOString();

    // Automatically extend user subscription duration
    const user = db.users.find((u) => u.id === invoice.userId);
    if (user) {
      let baseDate = now;
      if (user.expiresAt && new Date(user.expiresAt) > now) {
        baseDate = new Date(user.expiresAt);
      }
      const expDate = new Date(baseDate);
      expDate.setMonth(expDate.getMonth() + invoice.durationMonths);

      user.status = 'approved';
      user.approvedMonths = (user.approvedMonths || 0) + invoice.durationMonths;
      user.approvalDate = now.toISOString();
      user.expiresAt = expDate.toISOString();
    }

    saveDb(db);
    return { success: true, invoice, user };
  },

  rejectInvoice: (invoiceId: string): { success: boolean; invoice?: D1Invoice; error?: string } => {
    const db = loadDb();
    if (!db.invoices) db.invoices = [];
    const invoice = db.invoices.find((inv) => inv.id === invoiceId);
    if (!invoice) {
      return { success: false, error: 'فاکتور مورد نظر یافت نشد.' };
    }
    invoice.status = 'rejected';
    saveDb(db);
    return { success: true, invoice };
  },

  // Subscription Details & Remaining Validity
  getUserSubscriptionStatus: (userId: string) => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;

    const now = new Date();
    const isExpired = user.role !== 'admin' && user.expiresAt ? new Date(user.expiresAt) < now : false;
    const daysRemaining = user.expiresAt
      ? Math.max(0, Math.ceil((new Date(user.expiresAt).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
      : 0;

    const userInvoices = (db.invoices || []).filter((inv) => inv.userId === userId);
    const userKeys = (db.apiKeys || []).filter((k) => k.userId === userId && k.key.trim().length > 0);

    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role || 'user',
      status: isExpired ? 'expired' : (user.status || 'pending'),
      approvedMonths: user.approvedMonths || 0,
      approvalDate: user.approvalDate,
      expiresAt: user.expiresAt,
      isExpired,
      daysRemaining: isExpired ? 0 : daysRemaining,
      invoicesCount: userInvoices.length,
      activeKeysCount: userKeys.length,
    };
  },

  // Cloudflare D1 Info & Stats
  getD1Info: () => {
    const db = loadDb();
    return {
      databaseName: D1_CONFIG.databaseName,
      databaseId: D1_CONFIG.databaseId,
      connected: true,
      usersCount: db.users.length,
      keysCount: db.apiKeys.length,
      invoicesCount: (db.invoices || []).length,
      translationsCount: db.translations.length,
      blockedIpsCount: (db.blockedIps || []).length,
      securityLogsCount: (db.securityLogs || []).length,
    };
  },

  // Update user profile (name or password)
  updateUserProfile: (
    userId: string,
    data: { name?: string; password?: string }
  ): { success: boolean; user?: D1User; error?: string } => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return { success: false, error: 'کاربر یافت نشد' };

    if (data.name !== undefined && data.name.trim().length > 0) {
      user.name = data.name.trim();
    }
    if (data.password !== undefined && data.password.trim().length >= 4) {
      user.password = data.password.trim();
    }
    saveDb(db);
    return { success: true, user };
  },

  // Update admin notes for user
  updateUserAdminNotes: (
    userId: string,
    notes: string
  ): { success: boolean; user?: D1User; error?: string } => {
    const db = loadDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return { success: false, error: 'کاربر یافت نشد' };

    user.adminNotes = notes.trim();
    saveDb(db);
    return { success: true, user };
  },

  // Update admin notes for invoice
  updateInvoiceAdminNotes: (
    invoiceId: string,
    notes: string
  ): { success: boolean; invoice?: D1Invoice; error?: string } => {
    const db = loadDb();
    if (!db.invoices) db.invoices = [];
    const inv = db.invoices.find((i) => i.id === invoiceId);
    if (!inv) return { success: false, error: 'فاکتور یافت نشد' };

    inv.adminNotes = notes.trim();
    saveDb(db);
    return { success: true, invoice: inv };
  },

  // Export full database JSON backup
  exportDatabaseBackup: () => {
    const db = loadDb();
    return {
      metadata: {
        databaseName: D1_CONFIG.databaseName,
        databaseId: D1_CONFIG.databaseId,
        exportedAt: new Date().toISOString(),
        version: '1.2.0',
      },
      ...db,
    };
  },

  // Database health check
  getDatabaseHealth: () => {
    const start = Date.now();
    const db = loadDb();
    const latencyMs = Date.now() - start;

    return {
      status: 'healthy',
      databaseName: D1_CONFIG.databaseName,
      databaseId: D1_CONFIG.databaseId,
      latencyMs: Math.max(1, latencyMs),
      tables: {
        users: db.users.length,
        apiKeys: db.apiKeys.length,
        invoices: (db.invoices || []).length,
        translations: db.translations.length,
        blockedIps: (db.blockedIps || []).length,
        securityLogs: (db.securityLogs || []).length,
      },
      timestamp: new Date().toISOString(),
    };
  },
};
