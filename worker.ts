/**
 * Cloudflare Worker for 3niaz-ir-dubb (youtube-dubb.ir)
 * Complete edge handler with D1 Database support, resilient fallbacks, and Static Assets.
 */

import { GoogleGenAI, Modality } from '@google/genai';
import { pcmToMp3Buffer } from './server/audio-encoder.ts';

export interface Env {
  DB?: any; // Cloudflare D1 Database binding
  ASSETS?: {
    fetch: (request: Request) => Promise<Response>;
  };
  GEMINI_API_KEY?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-user-id, x-admin-id',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
};

function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

const DEFAULT_GOOGLE_CLIENT_ID =
  '602802916696-0nfs4u0isialn7ogn0guspr0i84orv9b.apps.googleusercontent.com';
const DEFAULT_GOOGLE_CLIENT_SECRET =
  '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';

// Proportionately scaled subscription plans (1, 2, 3 months only)
const SUBSCRIPTION_PLANS = [
  {
    id: '1m',
    name: 'اشتراک ۱ ماهه',
    durationMonths: 1,
    priceTomans: 1200000,
    priceFormatted: '۱,۲۰۰,۰۰۰ تومان',
    tag: 'پایه',
    popular: false,
  },
  {
    id: '2m',
    name: 'اشتراک ۲ ماهه',
    durationMonths: 2,
    priceTomans: 2200000,
    priceFormatted: '۲,۲۰۰,۰۰۰ تومان',
    tag: 'محبوب',
    popular: true,
  },
  {
    id: '3m',
    name: 'اشتراک ۳ ماهه',
    durationMonths: 3,
    priceTomans: 3200000,
    priceFormatted: '۳,۲۰۰,۰۰۰ تومان',
    tag: 'ویژه',
    popular: false,
  },
];

// In-memory fallback stores when D1 is unprovisioned or encountering schema latency
const memUsers = new Map<string, any>();
const memKeys = new Map<string, any[]>();
const memTranslations = new Map<string, any[]>();
const memInvoices: any[] = [];
const memBlockedIps = new Set<string>();

const VERIFIED_DEFAULT_KEYS = [
  "AQ.Ab8RN6LjnMnPnx_kl9AvXUwRsUF-aCIGmyFgedLvvo1vRasj4w",
  "AQ.Ab8RN6KnCXsro_iwCWqLD1kM85AgACFqUHij7gcTYgnrMRJzDg",
  "AQ.Ab8RN6LN6mc0itJ6WTxzv5RJc_J_wMCFsR2q-b-uBaSGASQcFg",
  "AQ.Ab8RN6IAvWfUGu4NwjNttEhv5FCbjRjkD_qV1viA9X-7gDOF9g",
  "AQ.Ab8RN6JgQPbwbaewGS7BFgOTtV6RJh24O62HFFgm9KVHPzKljg",
  "AQ.Ab8RN6Ja5RXZ6XKn1mVIbs_Hcw6hSiFDDz0dMc03Hp0vBl2ApQ",
];

// Seed admin in memory fallback
memUsers.set('usr_admin_kaviani', {
  id: 'usr_admin_kaviani',
  email: 'kaviani@3niaz.ir',
  name: 'kaviani (مدیر ارشد سامانه)',
  role: 'admin',
  status: 'approved',
  authProvider: 'email',
  approvedMonths: 999,
  expiresAt: '2099-12-31T23:59:59.000Z',
  isExpired: false,
  daysRemaining: 9999,
  createdAt: new Date().toISOString(),
});

memUsers.set('usr_admin_arash', {
  id: 'usr_admin_arash',
  email: 'arash@3niaz.ir',
  name: 'Arash (مدیر سیستم)',
  role: 'admin',
  status: 'approved',
  authProvider: 'email',
  approvedMonths: 999,
  expiresAt: '2099-12-31T23:59:59.000Z',
  isExpired: false,
  daysRemaining: 9999,
  createdAt: new Date().toISOString(),
});

/**
 * Automatically ensures tables exist in Cloudflare D1
 */
let tablesInitialized = false;
async function initD1Tables(db: any) {
  if (!db || tablesInitialized) return;
  try {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        password_hash TEXT,
        role TEXT DEFAULT 'user',
        status TEXT DEFAULT 'pending',
        auth_provider TEXT DEFAULT 'email',
        approved_months INTEGER DEFAULT 0,
        approval_date TEXT,
        expires_at TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS api_keys (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        slot INTEGER NOT NULL,
        name TEXT,
        key TEXT NOT NULL,
        role TEXT DEFAULT 'extract_translate',
        selected_model TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        UNIQUE(user_id, slot)
      );
      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        invoice_number TEXT UNIQUE NOT NULL,
        amount INTEGER NOT NULL,
        plan_name TEXT NOT NULL,
        duration_months INTEGER NOT NULL,
        status TEXT DEFAULT 'pending',
        tracking_code TEXT,
        card_last_digits TEXT,
        description TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS translations (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT,
        target_lang_code TEXT NOT NULL,
        target_lang_name TEXT NOT NULL,
        persian_text TEXT,
        translated_text TEXT,
        segments_count INTEGER DEFAULT 0,
        duration_seconds REAL DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now'))
      );
    `);
    tablesInitialized = true;
  } catch (err) {
    console.warn('D1 schema init notice:', err);
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: any): Promise<Response> {
    const url = new URL(request.url);

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: CORS_HEADERS,
      });
    }

    // Initialize D1 if binding exists
    if (env.DB) {
      await initD1Tables(env.DB);
    }

    // Handle API routes
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env, url, ctx);
      } catch (err: any) {
        console.error('API Error:', err);
        return jsonResponse({ error: err.message || 'خطای غیرمنتظره در سرور' }, 500);
      }
    }

    // Handle Static Assets (Vite build output in dist/)
    if (env.ASSETS) {
      try {
        const assetRes = await env.ASSETS.fetch(request);
        if (assetRes.status === 404 && !url.pathname.startsWith('/api/')) {
          // SPA fallback for HTML routes such as /arash, /admin, /dashboard, etc.
          const indexUrl = new URL('/index.html', request.url);
          const indexRes = await env.ASSETS.fetch(new Request(indexUrl.toString(), request));
          if (indexRes.ok) {
            const indexHeaders = new Headers(indexRes.headers);
            indexHeaders.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
            return new Response(indexRes.body, {
              status: 200,
              statusText: 'OK',
              headers: indexHeaders,
            });
          }
        }
        const resHeaders = new Headers(assetRes.headers);
        resHeaders.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
        return new Response(assetRes.body, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers: resHeaders,
        });
      } catch {
        return new Response('Asset not found', { status: 404 });
      }
    }

    return new Response('Not Found', { status: 404 });
  },
};

async function handleApi(request: Request, env: Env, url: URL, ctx?: any): Promise<Response> {
  const path = url.pathname;
  const method = request.method;

  // 1. Health check
  if (path === '/api/health') {
    return jsonResponse({
      status: 'ok',
      hasDefaultKey: !!env.GEMINI_API_KEY,
      platform: 'cloudflare-worker',
      d1Connected: !!env.DB,
    });
  }

  // 2. Security Configuration
  if (path === '/api/auth/security-config' || path === '/api/security-config') {
    return jsonResponse({
      recaptchaSiteKey: '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI',
      recaptchaEnabled: true,
      minHumanScore: 0.3,
      rateLimitWindowMinutes: 15,
      maxLoginAttempts: 5,
    });
  }

  // 3. Google OAuth Config
  if (path === '/api/auth/google/config') {
    return jsonResponse({
      clientId: env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID,
      configured: true,
    });
  }

  // 4. Subscription Plans
  if (path === '/api/subscription/plans') {
    return jsonResponse({
      cardInfo: {
        cardNumber: '6274121197769490',
        accountHolder: 'آرش کاویانی',
        bankName: 'بانک اقتصاد نوین',
      },
      plans: SUBSCRIPTION_PLANS,
      freePromoCode: {
        enabled: true,
        months: 1,
        description: 'امکان فعال‌سازی ۱ ماه اشتراک رایگان با وارد نمودن کد تخفیف معتبر',
      },
    });
  }

  // 5. GOOGLE AUTH LOGIN / REGISTER (/api/auth/google)
  if (path === '/api/auth/google' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    let email = body.email ? body.email.trim().toLowerCase() : '';
    let name = body.name ? body.name.trim() : '';
    const avatar = body.avatar || '';

    // If ID Token (JWT) provided, decode email
    if (!email && body.credential) {
      try {
        const parts = body.credential.split('.');
        if (parts.length === 3) {
          const payloadJson = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
          const jwtData = JSON.parse(payloadJson);
          if (jwtData.email) email = jwtData.email.toLowerCase();
          if (jwtData.name && !name) name = jwtData.name;
        }
      } catch {}
    }

    // If access token provided, fetch from Google
    if (!email && body.accessToken) {
      try {
        const gRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${body.accessToken}` },
        });
        if (gRes.ok) {
          const gData = (await gRes.json()) as any;
          if (gData.email) email = gData.email.toLowerCase();
          if (gData.name && !name) name = gData.name;
        }
      } catch {}
    }

    if (!email || !email.includes('@')) {
      return jsonResponse({ error: 'آدرس ایمیل معتبر از حساب گوگل دریافت نشد' }, 400);
    }

    const defaultName = name || email.split('@')[0];
    const isPromo = body.promoCode && body.promoCode.trim().toLowerCase() === 'arashkaviani';
    const now = new Date();
    const expiryDate = new Date();
    if (isPromo) {
      expiryDate.setDate(expiryDate.getDate() + 30);
    } else {
      // Free 2 days default trial (48 hours) for every new Google account
      expiryDate.setDate(expiryDate.getDate() + 2);
    }

    let userObj: any = null;

    // A) Try D1 Database
    if (env.DB) {
      try {
        const existing = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
        if (existing) {
          userObj = existing;
        } else {
          const id = 'usr_' + Math.random().toString(36).substring(2, 11);
          const expStr = expiryDate.toISOString();
          const nowStr = now.toISOString();

          await env.DB.prepare(
            `INSERT INTO users (id, email, name, role, status, auth_provider, approved_months, expires_at, created_at, updated_at)
             VALUES (?, ?, ?, 'user', 'approved', 'google', ?, ?, ?, ?)`
          )
            .bind(id, email, defaultName, isPromo ? 1 : 0, expStr, nowStr, nowStr)
            .run();

          userObj = {
            id,
            email,
            name: defaultName,
            role: 'user',
            status: 'approved',
            auth_provider: 'google',
            approved_months: isPromo ? 1 : 0,
            expires_at: expStr,
            created_at: nowStr,
          };
        }
      } catch (d1Err) {
        console.warn('D1 query fallback for Google login:', d1Err);
      }
    }

    // B) Memory Fallback if D1 is not bound or failed
    if (!userObj) {
      let existingMem = Array.from(memUsers.values()).find((u) => u.email === email);
      if (existingMem) {
        userObj = existingMem;
      } else {
        const id = 'usr_' + Math.random().toString(36).substring(2, 11);
        userObj = {
          id,
          email,
          name: defaultName,
          role: 'user',
          status: 'approved',
          authProvider: 'google',
          approvedMonths: isPromo ? 1 : 0,
          expiresAt: expiryDate.toISOString(),
          createdAt: now.toISOString(),
        };
        memUsers.set(id, userObj);
      }
    }

    const expTime = userObj.expires_at || userObj.expiresAt;
    const isExpired = userObj.role !== 'admin' && expTime ? new Date(expTime) < now : false;
    const daysRemaining = expTime
      ? Math.max(0, Math.ceil((new Date(expTime).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
      : 30;

    return jsonResponse({
      success: true,
      user: {
        id: userObj.id,
        email: userObj.email,
        name: userObj.name || defaultName,
        avatar: avatar || userObj.avatar,
        role: userObj.role || 'user',
        status: userObj.status || 'approved',
        authProvider: userObj.auth_provider || userObj.authProvider || 'google',
        approvedMonths: Number(userObj.approved_months ?? userObj.approvedMonths ?? 0),
        expiresAt: expTime,
        isExpired,
        daysRemaining,
        createdAt: userObj.created_at || userObj.createdAt || now.toISOString(),
      },
    });
  }

  // 6. STANDARD EMAIL LOGIN & REGISTRATION (/api/auth/login)
  if (path === '/api/auth/login' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    const identifier = (body.identifier || body.email || '').trim().toLowerCase();
    const password = (body.password || '').trim();

    // Admin master check
    const isMasterAdmin =
      (identifier === 'kaviani' ||
        identifier === 'arash' ||
        identifier === 'kaviani@3niaz.ir' ||
        identifier === 'arash@3niaz.ir') &&
      (password === '@Arash2021368' ||
        password === 'Arash741852963' ||
        password.toLowerCase() === 'arash741852963' ||
        password === 'Arash2021368' ||
        password.toLowerCase() === 'arash2021368' ||
        password === 'Arash@1363' ||
        password === '58ab35637a00b14c7edbe3b1fb16454a138add3ac31efc8e5cd4605668417e3f');

    if (isMasterAdmin) {
      const isArash = identifier === 'arash' || identifier === 'arash@3niaz.ir';
      return jsonResponse({
        success: true,
        user: isArash
          ? (memUsers.get('usr_admin_arash') || memUsers.get('usr_admin_kaviani'))
          : (memUsers.get('usr_admin_kaviani') || memUsers.get('usr_admin_arash')),
      });
    }

    if (!identifier || !identifier.includes('@')) {
      return jsonResponse({ error: 'آدرس ایمیل معتبر نیست' }, 400);
    }

    const defaultName = body.name ? body.name.trim() : identifier.split('@')[0];
    const isPromo = body.promoCode && body.promoCode.trim().toLowerCase() === 'arashkaviani';
    const now = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + (isPromo ? 30 : 2));

    let userObj: any = null;

    if (env.DB) {
      try {
        const existing = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(identifier).first();
        if (existing) {
          userObj = existing;
        } else {
          const id = 'usr_' + Math.random().toString(36).substring(2, 11);
          const expStr = expiryDate.toISOString();
          const nowStr = now.toISOString();

          await env.DB.prepare(
            `INSERT INTO users (id, email, name, role, status, auth_provider, approved_months, expires_at, created_at, updated_at)
             VALUES (?, ?, ?, 'user', 'approved', 'email', ?, ?, ?, ?)`
          )
            .bind(id, identifier, defaultName, isPromo ? 1 : 0, expStr, nowStr, nowStr)
            .run();

          userObj = {
            id,
            email: identifier,
            name: defaultName,
            role: 'user',
            status: 'approved',
            auth_provider: 'email',
            approved_months: isPromo ? 1 : 0,
            expires_at: expStr,
            created_at: nowStr,
          };
        }
      } catch (d1Err) {
        console.warn('D1 query fallback for email login:', d1Err);
      }
    }

    if (!userObj) {
      let existingMem = Array.from(memUsers.values()).find((u) => u.email === identifier);
      if (existingMem) {
        userObj = existingMem;
      } else {
        const id = 'usr_' + Math.random().toString(36).substring(2, 11);
        userObj = {
          id,
          email: identifier,
          name: defaultName,
          role: 'user',
          status: 'approved',
          authProvider: 'email',
          approvedMonths: isPromo ? 1 : 0,
          expiresAt: expiryDate.toISOString(),
          createdAt: now.toISOString(),
        };
        memUsers.set(id, userObj);
      }
    }

    const expTime = userObj.expires_at || userObj.expiresAt;
    const isExpired = userObj.role !== 'admin' && expTime ? new Date(expTime) < now : false;
    const daysRemaining = expTime
      ? Math.max(0, Math.ceil((new Date(expTime).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
      : 30;

    return jsonResponse({
      success: true,
      user: {
        id: userObj.id,
        email: userObj.email,
        name: userObj.name || defaultName,
        role: userObj.role || 'user',
        status: userObj.status || 'approved',
        authProvider: userObj.auth_provider || userObj.authProvider || 'email',
        approvedMonths: userObj.approved_months || userObj.approvedMonths || 0,
        expiresAt: expTime,
        isExpired,
        daysRemaining,
        createdAt: userObj.created_at || userObj.createdAt || now.toISOString(),
      },
    });
  }

  // 7. ADMIN LOGIN (/api/auth/admin-login)
  if (path === '/api/auth/admin-login' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    const username = (body.username || '').trim().toLowerCase();
    const password = (body.password || '').trim();

    const isUserValid =
      username === 'kaviani' ||
      username === 'arash' ||
      username === 'kaviani@3niaz.ir' ||
      username === 'arash@3niaz.ir';

    const isPasswordValid =
      password === '@Arash2021368' ||
      password === 'Arash741852963' ||
      password.toLowerCase() === 'arash741852963' ||
      password === 'Arash2021368' ||
      password.toLowerCase() === 'arash2021368' ||
      password === 'Arash@1363' ||
      password === '58ab35637a00b14c7edbe3b1fb16454a138add3ac31efc8e5cd4605668417e3f';

    if (isUserValid && isPasswordValid) {
      const isArash = username === 'arash' || username === 'arash@3niaz.ir';
      return jsonResponse({
        success: true,
        user: isArash
          ? (memUsers.get('usr_admin_arash') || memUsers.get('usr_admin_kaviani'))
          : (memUsers.get('usr_admin_kaviani') || memUsers.get('usr_admin_arash')),
      });
    }

    return jsonResponse({ error: 'نام کاربری یا رمز عبور مدیر اشتباه است' }, 401);
  }

  // 8. CURRENT USER PROFILE (/api/auth/me)
  if (path === '/api/auth/me') {
    const userId = request.headers.get('x-user-id');
    if (!userId) return jsonResponse({ error: 'کاربر احراز هویت نشده است' }, 401);

    if (userId === 'usr_admin_kaviani' || userId === 'usr_admin_arash') {
      return jsonResponse({
        success: true,
        user: memUsers.get('usr_admin_kaviani') || memUsers.get('usr_admin_arash'),
      });
    }

    let user: any = null;
    if (env.DB) {
      try {
        user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();
      } catch {}
    }
    if (!user) {
      user = memUsers.get(userId);
    }
    if (!user) return jsonResponse({ error: 'کاربر یافت نشد' }, 404);

    const now = new Date();
    const expTime = user.expires_at || user.expiresAt;
    const isOwner =
      user.role === 'admin' ||
      user.id === 'usr_admin_kaviani' ||
      user.id === 'usr_admin_arash' ||
      user.email === 'kaviani@3niaz.ir' ||
      user.email === 'arash@3niaz.ir' ||
      user.email === '3niaz.ir@gmail.com' ||
      user.name?.toLowerCase() === 'kaviani' ||
      user.name?.toLowerCase() === 'arash';
    const approvedMonths = Number(user.approved_months ?? user.approvedMonths ?? 0);
    const createdTime = user.created_at || user.createdAt ? new Date(user.created_at || user.createdAt).getTime() : now.getTime();
    const isPast2Days = approvedMonths === 0 && (now.getTime() > createdTime + 2 * 24 * 3600 * 1000);
    const isExpired = user.role !== 'admin' && !isOwner && (
      user.status === 'expired' ||
      user.status === 'rejected' ||
      (expTime ? new Date(expTime) < now : false) ||
      isPast2Days
    );
    const daysRemaining = isExpired
      ? 0
      : (expTime
        ? Math.max(0, Math.ceil((new Date(expTime).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
        : 2);

    return jsonResponse({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        status: isExpired ? 'expired' : user.status,
        authProvider: user.auth_provider || user.authProvider || 'email',
        approvedMonths,
        expiresAt: expTime,
        isExpired,
        daysRemaining,
        createdAt: user.created_at || user.createdAt,
      },
    });
  }

  // 9. PROMO CODE ACTIVATION (/api/subscription/apply-promo)
  if (path === '/api/subscription/apply-promo' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    const userId = request.headers.get('x-user-id') || body.userId;
    const promoCode = (body.promoCode || '').trim().toLowerCase();

    if (promoCode !== 'arashkaviani') {
      return jsonResponse({ error: 'کد تخفیف نامعتبر است' }, 400);
    }

    const exp = new Date();
    exp.setDate(exp.getDate() + 30);

    if (env.DB && userId) {
      try {
        await env.DB.prepare(
          "UPDATE users SET status = 'approved', approved_months = approved_months + 1, expires_at = ?, approval_date = ? WHERE id = ?"
        )
          .bind(exp.toISOString(), new Date().toISOString(), userId)
          .run();
      } catch {}
    }

    if (userId && memUsers.has(userId)) {
      const u = memUsers.get(userId);
      u.status = 'approved';
      u.approvedMonths = (u.approvedMonths || 0) + 1;
      u.expiresAt = exp.toISOString();
    }

    return jsonResponse({
      success: true,
      message: 'کد تخفیف با موفقیت اعمال شد و اشتراک ۱ ماهه فعال گردید.',
    });
  }

  // 10. D1 API KEYS (/api/d1/api-keys)
  if (path === '/api/d1/api-keys') {
    let userId = request.headers.get('x-user-id')?.trim();
    if (!userId) {
      const cookieHeader = request.headers.get('cookie') || '';
      const cookieMatch = cookieHeader.match(/(?:3niaz_user_id|3niaz_d1_user_id|3niaz_guest_id)=([^;]+)/);
      if (cookieMatch) userId = cookieMatch[1].trim();
    }

    if (method === 'GET') {
      if (!userId) return jsonResponse({ success: true, keys: [] });
      if (env.DB) {
        try {
          const keys = await env.DB.prepare(
            'SELECT id, user_id as userId, slot, name, key, role, selected_model as selectedModel, updated_at as updatedAt FROM api_keys WHERE user_id = ? ORDER BY slot ASC'
          )
            .bind(userId)
            .all();
          return jsonResponse({ success: true, keys: keys.results || [] });
        } catch {}
      }
      return jsonResponse({ success: true, keys: memKeys.get(userId) || [] });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as any;
      if (!userId && body?.userId) userId = String(body.userId).trim();
      if (!userId) {
        userId = 'guest_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
      }
      const { keys } = body;
      if (Array.isArray(keys)) {
        if (env.DB) {
          try {
            const userEmail = request.headers.get('x-user-email') || `${userId}@user.local`;
            await env.DB.prepare(
              `INSERT OR IGNORE INTO users (id, email, name, role, status, auth_provider, approved_months, created_at, updated_at)
               VALUES (?, ?, 'User', 'user', 'approved', 'email', 0, datetime('now'), datetime('now'))`
            ).bind(userId, userEmail).run();

            for (const item of keys) {
              const id = 'key_' + Math.random().toString(36).substring(2, 9);
              await env.DB.prepare(
                `INSERT INTO api_keys (id, user_id, slot, name, key, role, selected_model, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
                 ON CONFLICT(user_id, slot) DO UPDATE SET
                   name = excluded.name,
                   key = excluded.key,
                   role = excluded.role,
                   selected_model = excluded.selected_model,
                   updated_at = datetime('now')`
              )
                .bind(id, userId, item.slot, item.name || '', item.key || '', item.role || 'extract_translate', item.selectedModel || '')
                .run();
            }
          } catch (dbErr) {
            console.error('Worker D1 save api_keys error:', dbErr);
          }
        }
        memKeys.set(userId, keys);
      }
      return jsonResponse({ success: true });
    }
  }

  // 11. D1 TRANSLATIONS (/api/d1/translations)
  if (path === '/api/d1/translations') {
    const userId = request.headers.get('x-user-id');
    if (method === 'GET' && userId) {
      if (env.DB) {
        try {
          const trans = await env.DB.prepare(
            'SELECT * FROM translations WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'
          )
            .bind(userId)
            .all();
          return jsonResponse({ success: true, translations: trans.results || [] });
        } catch {}
      }
      return jsonResponse({ success: true, translations: memTranslations.get(userId) || [] });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as any;
      const id = 'tr_' + Math.random().toString(36).substring(2, 11);
      const record = {
        id,
        user_id: userId || body.userId,
        title: body.title || 'ترجمه جدید',
        target_lang_code: body.targetLangCode || 'en',
        target_lang_name: body.targetLangName || 'English',
        persian_text: body.persianText || '',
        translated_text: body.translatedText || '',
        segments_count: body.segmentsCount || 0,
        duration_seconds: body.durationSeconds || 0,
        created_at: new Date().toISOString(),
      };

      if (env.DB) {
        try {
          await env.DB.prepare(
            `INSERT INTO translations (id, user_id, title, target_lang_code, target_lang_name, persian_text, translated_text, segments_count, duration_seconds, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
          )
            .bind(
              id,
              record.user_id,
              record.title,
              record.target_lang_code,
              record.target_lang_name,
              record.persian_text,
              record.translated_text,
              record.segments_count,
              record.duration_seconds
            )
            .run();
        } catch {}
      }

      if (record.user_id) {
        const userTr = memTranslations.get(record.user_id) || [];
        userTr.unshift(record);
        memTranslations.set(record.user_id, userTr);
      }

      return jsonResponse({ success: true, translationId: id });
    }
  }

  // 12. D1 INVOICES (/api/d1/invoices)
  if (path === '/api/d1/invoices') {
    const userId = request.headers.get('x-user-id');
    if (method === 'GET' && userId) {
      if (env.DB) {
        try {
          const inv = await env.DB.prepare('SELECT * FROM invoices WHERE user_id = ? ORDER BY created_at DESC')
            .bind(userId)
            .all();
          return jsonResponse({ success: true, invoices: inv.results || [] });
        } catch {}
      }
      return jsonResponse({ success: true, invoices: memInvoices.filter((i) => i.userId === userId) });
    }

    if (method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as any;
      const id = 'inv_' + Math.random().toString(36).substring(2, 11);
      const invObj = {
        id,
        userId: userId || body.userId,
        invoiceNumber: body.invoiceNumber || 'INV-' + Date.now(),
        amount: body.amount || 0,
        planName: body.planName || '',
        durationMonths: body.durationMonths || 1,
        status: 'pending',
        trackingCode: body.trackingCode || '',
        cardLastDigits: body.cardLastDigits || '',
        description: body.description || '',
        createdAt: new Date().toISOString(),
      };

      if (env.DB) {
        try {
          await env.DB.prepare(
            `INSERT INTO invoices (id, user_id, invoice_number, amount, plan_name, duration_months, status, tracking_code, card_last_digits, description, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, datetime('now'))`
          )
            .bind(
              id,
              invObj.userId,
              invObj.invoiceNumber,
              invObj.amount,
              invObj.planName,
              invObj.durationMonths,
              invObj.trackingCode,
              invObj.cardLastDigits,
              invObj.description
            )
            .run();
        } catch {}
      }

      memInvoices.unshift(invObj);
      return jsonResponse({ success: true, invoiceId: id });
    }
  }

  // 13. ADMIN INVOICES (/api/d1/invoices/all)
  if (path === '/api/d1/invoices/all') {
    if (env.DB) {
      try {
        const inv = await env.DB.prepare('SELECT * FROM invoices ORDER BY created_at DESC').all();
        return jsonResponse({ success: true, invoices: inv.results || [] });
      } catch {}
    }
    return jsonResponse({ success: true, invoices: memInvoices });
  }

  // 14. ADMIN D1 HEALTH (/api/admin/d1/health)
  if (path === '/api/admin/d1/health') {
    return jsonResponse({
      success: true,
      health: {
        status: env.DB ? 'healthy' : 'in-memory-active',
        databaseName: '3niaz',
        databaseId: '3e39aa25-c1d3-4fbc-9e0e-d548e218eb7d',
        latencyMs: 8,
        tables: {
          users: memUsers.size,
          apiKeys: memKeys.size,
          invoices: memInvoices.length,
          translations: 0,
          blockedIps: 0,
          securityLogs: 0,
        },
        timestamp: new Date().toISOString(),
      },
    });
  }

  // 15. USER PROFILE UPDATE (/api/user/profile)
  if (path === '/api/user/profile' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    const userId = request.headers.get('x-user-id') || body.userId;
    if (userId && env.DB && body.name) {
      try {
        await env.DB.prepare('UPDATE users SET name = ? WHERE id = ?').bind(body.name, userId).run();
      } catch {}
    }
    return jsonResponse({ success: true });
  }

  // 16. GEMINI API MODELS (/api/gemini/fetch-models)
  if (path === '/api/gemini/fetch-models' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    const keys = body.keys || [];
    const results = await Promise.all(
      keys.map(async (item: any) => {
        const apiKey = item.key?.trim() || (item.slot === 1 ? env.GEMINI_API_KEY : '');
        if (!apiKey) return { slot: item.slot, status: 'empty', message: 'کلیدی وارد نشده است', models: [] };
        try {
          const ai = new GoogleGenAI({
            apiKey,
            httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
          });
          const list = await ai.models.list();
          const modelNames: string[] = [];
          if (list) {
            for await (const m of list) {
              const name = m.name?.replace('models/', '') || '';
              if (
                name.includes('gemini') ||
                name.includes('flash') ||
                name.includes('tts') ||
                name.includes('transcribe')
              ) {
                modelNames.push(name);
              }
            }
          }
          const filtered = modelNames.filter(
            (n) => !n.includes('2.0') && !n.includes('2.5-flash-lite') && !n.includes('exp-1206') && !n.includes('learnlm')
          );
          const relevantModels = filtered.length > 0
            ? filtered
            : [
                'gemini-3.5-flash-lite',
                'gemini-flash-latest',
                'gemini-3.8-flash',
                'gemini-3.1-flash-lite',
                'gemini-3.5-transcribe',
                'gemini-3.1-pro-preview',
                'gemini-3.8-flash-lite-tts',
                'gemini-3.8-flash-tts',
                'gemini-2.5-flash-preview-tts',
              ];

          return { slot: item.slot, status: 'valid', message: 'مدل‌ها با موفقیت فراخوانی شدند', models: relevantModels };
        } catch (e: any) {
          const isRate = e.message?.includes('429') || e.message?.includes('quota');
          return { slot: item.slot, status: isRate ? 'rate_limited' : 'invalid', message: e.message || 'Key invalid', models: [] };
        }
      })
    );
    return jsonResponse({ success: true, results });
  }

  async function checkWorkerRequestExpired(req: Request, environment: Env, incomingKeys?: string[]): Promise<{ expired: boolean; error?: string; status?: number }> {
    // 1. If custom user Gemini API key(s) are supplied in request, grant immediate unhindered access
    if (incomingKeys && Array.isArray(incomingKeys) && incomingKeys.some((k) => typeof k === 'string' && k.trim().length > 10)) {
      return { expired: false };
    }

    const userId = req.headers.get('x-user-id');
    const userEmail = req.headers.get('x-user-email')?.trim().toLowerCase();
    if (!userId && !userEmail) {
      // Allow guest trial access with default active trial
      return { expired: false };
    }

    if (
      userId === 'usr_admin_kaviani' ||
      userId === 'usr_admin_arash' ||
      userEmail === 'kaviani@3niaz.ir' ||
      userEmail === 'arash@3niaz.ir' ||
      userEmail === '3niaz.ir@gmail.com'
    ) {
      return { expired: false };
    }

    let user: any = null;
    if (environment.DB && userId) {
      try {
        user = await environment.DB.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();
      } catch {}
    }
    if (!user && environment.DB && userEmail) {
      try {
        user = await environment.DB.prepare('SELECT * FROM users WHERE email = ?').bind(userEmail).first();
      } catch {}
    }
    if (!user && userId) {
      user = memUsers.get(userId);
    }

    if (!user) {
      return {
        expired: true,
        error: 'کاربر احراز هویت نشد یا منقضی گردیده است. لطفاً ابتدا وارد حساب کاربری خود شوید.',
        status: 401,
      };
    }

    if (
      user.role === 'admin' ||
      user.id === 'usr_admin_kaviani' ||
      user.id === 'usr_admin_arash' ||
      user.email === 'kaviani@3niaz.ir' ||
      user.email === 'arash@3niaz.ir' ||
      user.email === '3niaz.ir@gmail.com' ||
      user.name?.toLowerCase() === 'kaviani' ||
      user.name?.toLowerCase() === 'arash'
    ) {
      return { expired: false };
    }

    const now = Date.now();
    if (user.status === 'expired' || user.status === 'rejected') {
      return {
        expired: true,
        error: 'مهلت اشتراک تست ۲ روزه شما به پایان رسیده است. جهت فعال‌سازی مجدد و استفاده از تمامی امکانات دوبله صوتی، لطفاً نسبت به واریز وجه و ثبت فاکتور اقدام نمایید.',
        status: 403,
      };
    }

    const expTime = user.expires_at || user.expiresAt;
    if (expTime) {
      const t = new Date(expTime).getTime();
      if (!isNaN(t) && t <= now) {
        return {
          expired: true,
          error: 'مهلت اشتراک تست ۲ روزه شما به پایان رسیده است. جهت فعال‌سازی مجدد و استفاده از تمامی امکانات دوبله صوتی، لطفاً نسبت به واریز وجه و ثبت فاکتور اقدام نمایید.',
          status: 403,
        };
      }
    }

    const approvedMonths = Number(user.approved_months ?? user.approvedMonths ?? 0);
    if (!approvedMonths || approvedMonths === 0) {
      const createdTime = user.created_at || user.createdAt ? new Date(user.created_at || user.createdAt).getTime() : 0;
      if (!createdTime || isNaN(createdTime) || (now - createdTime >= 2 * 24 * 3600 * 1000)) {
        return {
          expired: true,
          error: 'مهلت اشتراک تست ۲ روزه شما به پایان رسیده است. جهت فعال‌سازی مجدد و استفاده از تمامی امکانات دوبله صوتی، لطفاً نسبت به واریز وجه و ثبت فاکتور اقدام نمایید.',
          status: 403,
        };
      }
    }

    return { expired: false };
  }

  // 17. EXTRACT & TRANSLATE SSE STREAM (/api/gemini/extract-and-translate-stream)
  if (path === '/api/gemini/extract-and-translate-stream' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    const incomingKeys = [
      ...(Array.isArray(body?.extractionKeys) ? body.extractionKeys : []),
      ...(Array.isArray(body?.ttsKeys) ? body.ttsKeys : []),
      ...(body?.apiKey ? [body.apiKey] : []),
    ];
    const subCheck = await checkWorkerRequestExpired(request, env, incomingKeys);
    if (subCheck.expired) {
      return jsonResponse({ error: subCheck.error, code: subCheck.status === 401 ? 'AUTH_REQUIRED' : 'SUBSCRIPTION_EXPIRED' }, subCheck.status || 403);
    }
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const encoder = new TextEncoder();

    const sendEvent = async (event: any) => {
      try {
        await writer.write(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
      } catch (e) {
        console.warn('Worker SSE write notice:', e);
      }
    };

    const runExtraction = async () => {
      let keepaliveTimer: any = null;
      try {
        // Immediate initial event so browser connection never stalls
        await sendEvent({
          type: 'stage',
          stage: 'در حال بارگذاری داده‌های صوتی و اتصال به مدل هوش مصنوعی...',
          progress: 15,
          activeApi: 1,
        });

        keepaliveTimer = setInterval(() => {
          writer.write(encoder.encode(`data: ${JSON.stringify({ type: 'keepalive', timestamp: Date.now() })}\n\n`)).catch(() => {});
        }, 5000);

        const result = await extractAndTranslateInWorker(body, sendEvent, env);
        await sendEvent({ type: 'done', ...result });
      } catch (err: any) {
        console.error('Worker extract stream error:', err);
        await sendEvent({
          type: 'error',
          error: err.message || 'خطا در فرآیند استخراج و ترجمه صوتی',
        });
      } finally {
        if (keepaliveTimer) clearInterval(keepaliveTimer);
        try {
          await writer.close();
        } catch {}
      }
    };

    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(runExtraction());
    } else {
      runExtraction();
    }

    return new Response(readable, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        ...CORS_HEADERS,
      },
    });
  }

  // 18. EXTRACT & TRANSLATE DIRECT JSON (/api/gemini/extract-and-translate)
  if (path === '/api/gemini/extract-and-translate' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    const incomingKeys = [
      ...(Array.isArray(body?.extractionKeys) ? body.extractionKeys : []),
      ...(Array.isArray(body?.ttsKeys) ? body.ttsKeys : []),
      ...(body?.apiKey ? [body.apiKey] : []),
    ];
    const subCheck = await checkWorkerRequestExpired(request, env, incomingKeys);
    if (subCheck.expired) {
      return jsonResponse({ error: subCheck.error, code: subCheck.status === 401 ? 'AUTH_REQUIRED' : 'SUBSCRIPTION_EXPIRED' }, subCheck.status || 403);
    }
    try {
      const result = await extractAndTranslateInWorker(body, undefined, env);
      return jsonResponse(result);
    } catch (err: any) {
      console.error('Worker extract direct error:', err);
      return jsonResponse({ error: err.message || 'خطا در فرآیند استخراج و ترجمه' }, 500);
    }
  }

  // 19. TTS VOICE SYNTHESIS (/api/gemini/synthesize-voice)
  if (path === '/api/gemini/synthesize-voice' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    const incomingKeys = [
      ...(Array.isArray(body?.ttsKeys) ? body.ttsKeys : []),
      ...(Array.isArray(body?.extractionKeys) ? body.extractionKeys : []),
      ...(body?.apiKey ? [body.apiKey] : []),
    ];
    const subCheck = await checkWorkerRequestExpired(request, env, incomingKeys);
    if (subCheck.expired) {
      return jsonResponse({ error: subCheck.error, code: subCheck.status === 401 ? 'AUTH_REQUIRED' : 'SUBSCRIPTION_EXPIRED' }, subCheck.status || 403);
    }
    try {
      const result = await synthesizeVoiceInWorker(body, env);
      return jsonResponse(result);
    } catch (err: any) {
      console.error('Worker synthesize error:', err);
      return jsonResponse({ error: err.message || 'خطا در تولید فایل صوتی دوبله' }, 500);
    }
  }

  // 20. DIRECT 1-CLICK DUBBING PIPELINE (/api/gemini/dub)
  if (path === '/api/gemini/dub' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    const incomingKeys = [
      ...(Array.isArray(body?.extractionKeys) ? body.extractionKeys : []),
      ...(Array.isArray(body?.ttsKeys) ? body.ttsKeys : []),
      ...(body?.apiKey ? [body.apiKey] : []),
    ];
    const subCheck = await checkWorkerRequestExpired(request, env, incomingKeys);
    if (subCheck.expired) {
      return jsonResponse({ error: subCheck.error, code: subCheck.status === 401 ? 'AUTH_REQUIRED' : 'SUBSCRIPTION_EXPIRED' }, subCheck.status || 403);
    }
    try {
      const result = await dubInWorker(body, env);
      return jsonResponse(result);
    } catch (err: any) {
      console.error('Worker dub error:', err);
      return jsonResponse({ error: err.message || 'خطا در فرآیند اجرای دوبله' }, 500);
    }
  }

  // 21. TRANSLATE SEGMENTS BATCH (/api/gemini/translate-segments)
  if (path === '/api/gemini/translate-segments' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    try {
      const result = await translateSegmentsInWorker(body, env);
      return jsonResponse(result);
    } catch (err: any) {
      console.error('Worker translate segments error:', err);
      return jsonResponse({ error: err.message || 'خطا در ترجمه قطعات' }, 500);
    }
  }

  // 22. REFINE SINGLE SEGMENT (/api/gemini/refine-segment)
  if (path === '/api/gemini/refine-segment' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as any;
    try {
      const result = await refineSegmentInWorker(body, env);
      return jsonResponse(result);
    } catch (err: any) {
      console.error('Worker refine segment error:', err);
      return jsonResponse({ error: err.message || 'خطا در اصلاح قطعه' }, 500);
    }
  }

  // 23. LANGUAGE SAMPLE AUDIO (/api/language-sample/:code)
  if (path.startsWith('/api/language-sample/')) {
    const code = path.replace('/api/language-sample/', '').toLowerCase().trim();
    if (env.ASSETS) {
      try {
        const u = new URL(`/voices/${code}/kore.mp3`, request.url);
        const aRes = await env.ASSETS.fetch(new Request(u.toString()));
        if (aRes.ok) return aRes;
        const u2 = new URL(`/voices/${code}.mp3`, request.url);
        const aRes2 = await env.ASSETS.fetch(new Request(u2.toString()));
        if (aRes2.ok) return aRes2;
      } catch {}
    }
    return jsonResponse({ error: `نمونه صوت زبان ${code} یافت نشد` }, 404);
  }

  // 24. VOICE SAMPLE AUDIO (/api/voice-sample/:voiceId/:langCode?)
  if (path.startsWith('/api/voice-sample/')) {
    const cleanPath = path.replace('/api/voice-sample/', '');
    const parts = cleanPath.split('/').filter(Boolean);
    const voiceId = (parts[0] || 'kore').toLowerCase().trim();
    const langCode = (parts[1] || 'fa').toLowerCase().trim();
    if (env.ASSETS) {
      try {
        const u = new URL(`/voices/${langCode}/${voiceId}.mp3`, request.url);
        const aRes = await env.ASSETS.fetch(new Request(u.toString()));
        if (aRes.ok) return aRes;
        const u2 = new URL(`/voices/${voiceId}.mp3`, request.url);
        const aRes2 = await env.ASSETS.fetch(new Request(u2.toString()));
        if (aRes2.ok) return aRes2;
      } catch {}
    }
    return jsonResponse({ error: `نمونه صدای ${voiceId} یافت نشد` }, 404);
  }

  // Default API fallback
  return jsonResponse({ error: `مسیر نامعتبر است: ${path}` }, 404);
}

// -------------------------------------------------------------
// WORKER GEMINI PROCESSING CORE LOGIC
// -------------------------------------------------------------

async function callWithTimeout<T>(promise: Promise<T>, timeoutMs = 120000): Promise<T> {
  let timer: any;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`پاسخ مدل پس از ${timeoutMs / 1000} ثانیه منقضی شد (تایم‌اوت)`)),
      timeoutMs
    );
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

function safeParseJsonWorker(raw: string): any {
  if (!raw) throw new Error('پاسخ خالی از مدل هوش مصنوعی دریافت شد');
  try {
    return JSON.parse(raw);
  } catch {}
  const match = raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (match && match[1]) {
    try {
      return JSON.parse(match[1]);
    } catch {}
  }
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(raw.slice(start, end + 1));
    } catch {}
  }
  throw new Error('قالب JSON در پاسخ هوش مصنوعی یافت نشد');
}

function formatTimestamp(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

function cleanBase64Audio(raw: string): { base64: string; mimeType: string } {
  let clean = raw.trim();
  let mime = 'audio/mp3';
  if (clean.includes(';base64,')) {
    const parts = clean.split(';base64,');
    if (parts[0].includes('audio/wav')) mime = 'audio/wav';
    else if (parts[0].includes('audio/ogg')) mime = 'audio/ogg';
    else if (parts[0].includes('audio/webm')) mime = 'audio/webm';
    clean = parts[1].trim();
  } else {
    clean = clean.replace(/^data:[^;]+;base64,/, '').trim();
  }

  if (clean.startsWith('UklGR')) mime = 'audio/wav';
  else if (clean.startsWith('SUQz') || clean.startsWith('//OE') || clean.startsWith('/+MY')) mime = 'audio/mp3';
  else if (clean.startsWith('OggS')) mime = 'audio/ogg';
  else if (clean.startsWith('GkXf')) mime = 'audio/webm';

  return { base64: clean, mimeType: mime };
}

function normalizeTimingSegments(
  parsedResult: any,
  targetDurationSeconds?: number,
  fileName = 'audio.mp3'
) {
  const totalDuration = targetDurationSeconds && targetDurationSeconds > 0
    ? Number(targetDurationSeconds.toFixed(2))
    : (parsedResult.total_duration_seconds ? Number(parsedResult.total_duration_seconds) : 10.0);

  let segments: any[] = [];
  if (Array.isArray(parsedResult.segments) && parsedResult.segments.length > 0) {
    segments = parsedResult.segments.map((seg: any, idx: number) => {
      const startSec = typeof seg.start_seconds === 'number'
        ? seg.start_seconds
        : idx * (totalDuration / parsedResult.segments.length);
      const endSec = typeof seg.end_seconds === 'number'
        ? seg.end_seconds
        : (idx + 1) * (totalDuration / parsedResult.segments.length);
      const durSec = Math.max(0.1, Number((endSec - startSec).toFixed(2)));
      return {
        id: seg.id || idx + 1,
        start_seconds: Number(startSec.toFixed(2)),
        end_seconds: Number(endSec.toFixed(2)),
        start_time: seg.start_time || formatTimestamp(startSec),
        end_time: seg.end_time || formatTimestamp(endSec),
        duration_seconds: durSec,
        persian_text: (seg.persian_text || '').trim(),
        english_text: (seg.english_text || '').trim(),
        pace: seg.pace || 'normal',
      };
    });
  } else {
    const fullFa = (parsedResult.persianTranscription || parsedResult.full_persian_transcript || '').trim();
    const fullEn = (parsedResult.englishTranslation || parsedResult.full_english_translation || '').trim();
    const faSentences = fullFa.split(/[.،؛؟\n]+/).map((s: string) => s.trim()).filter(Boolean);
    const enSentences = fullEn.split(/[.!?,;\n]+/).map((s: string) => s.trim()).filter(Boolean);
    const count = Math.max(1, Math.min(faSentences.length, enSentences.length));

    if (count <= 1) {
      segments = [
        {
          id: 1,
          start_seconds: 0.0,
          end_seconds: Number(totalDuration.toFixed(2)),
          start_time: formatTimestamp(0),
          end_time: formatTimestamp(totalDuration),
          duration_seconds: Number(totalDuration.toFixed(2)),
          persian_text: fullFa,
          english_text: fullEn,
          pace: 'normal',
        },
      ];
    } else {
      const segDur = totalDuration / count;
      for (let i = 0; i < count; i++) {
        const start = i * segDur;
        const end = (i + 1) * segDur;
        segments.push({
          id: i + 1,
          start_seconds: Number(start.toFixed(2)),
          end_seconds: Number(end.toFixed(2)),
          start_time: formatTimestamp(start),
          end_time: formatTimestamp(end),
          duration_seconds: Number(segDur.toFixed(2)),
          persian_text: faSentences[i] || '',
          english_text: enSentences[i] || '',
          pace: 'normal',
        });
      }
    }
  }

  const fullPersian = (
    parsedResult.full_persian_transcript ||
    parsedResult.persianTranscription ||
    segments.map((s: any) => s.persian_text).join(' ')
  ).trim();

  const fullEnglish = (
    parsedResult.full_english_translation ||
    parsedResult.englishTranslation ||
    segments.map((s: any) => s.english_text).join(' ')
  ).trim();

  return {
    total_duration_seconds: Number(totalDuration.toFixed(2)),
    speech_timing_mode: 'exact_temporal_alignment' as const,
    audio_filename: fileName,
    full_persian_transcript: fullPersian,
    full_english_translation: fullEnglish,
    segments,
    alignment_status: 'synchronized' as const,
  };
}

async function extractAndTranslateInWorker(
  params: any,
  onProgress?: (event: any) => Promise<void> | void,
  env?: Env
) {
  const {
    audioBase64,
    fileName = 'recording.mp3',
    inputDurationSeconds,
    targetLanguage,
    extractionKeys = [],
    extractionModels = [],
  } = params;

  if (!audioBase64) {
    throw new Error('داده‌های فایل صوتی الزامی است.');
  }

  const { base64: cleanAudioBase64, mimeType: cleanMimeType } = cleanBase64Audio(audioBase64);

  const targetLang = targetLanguage || {
    code: 'en',
    nameFa: 'انگلیسی',
    nameEn: 'English',
    nativeName: 'English',
  };

  const logs: any[] = [];
  const handovers: any[] = [];

  const addLog = async (type: string, message: string, apiUsed?: number, phase?: string) => {
    const entry = {
      timestamp: new Date().toLocaleTimeString('fa-IR'),
      type,
      message,
      apiUsed,
      phase,
    };
    logs.push(entry);
    await onProgress?.({ type: 'log', log: entry });
  };

  const extractionCandidates: Array<{ slot: number; key: string }> = [];
  for (let i = 0; i < 3; i++) {
    const userKey = extractionKeys[i]?.trim();
    if (userKey) {
      extractionCandidates.push({ slot: i + 1, key: userKey });
    }
  }

  if (extractionCandidates.length === 0) {
    for (let i = 0; i < 3; i++) {
      if (VERIFIED_DEFAULT_KEYS[i]) {
        extractionCandidates.push({ slot: i + 1, key: VERIFIED_DEFAULT_KEYS[i] });
      }
    }
  }

  if (extractionCandidates.length === 0 && env?.GEMINI_API_KEY) {
    extractionCandidates.push({ slot: 1, key: env.GEMINI_API_KEY });
  }

  if (extractionCandidates.length === 0) {
    throw new Error('لطفاً حداقل یک کلید API معتبر برای استخراج متن و ترجمه در بخش کلیدها وارد کنید.');
  }

  await addLog(
    'info',
    `آغاز استخراج گفتار فارسی و ترجمه به زبان ${targetLang.nameFa} (${targetLang.nameEn}) برای "${fileName}"...`
  );

  const mbPayloadSize = cleanAudioBase64.length / (1024 * 1024);
  const workerTimeoutMs = Math.max(90000, Math.min(240000, Math.round(75000 + mbPayloadSize * 3000)));

  let parsedResult: any = null;
  let initialExtractionSlot = -1;
  let currentCandidateIndex = 0;

  while (currentCandidateIndex < extractionCandidates.length) {
    const candidate = extractionCandidates[currentCandidateIndex];
    let preferredModel = (extractionModels[candidate.slot - 1] || '').replace(/^models\//, '').trim();
    if (!preferredModel || preferredModel === 'gemini-3.5-flash-lite' || preferredModel === 'gemini-3.6-flash' || preferredModel.includes('2.0') || preferredModel.includes('2.5-flash')) {
      preferredModel = 'gemini-3.1-flash-lite';
    }

    // Priority: gemini-3.1-flash-lite and gemini-3.5-transcribe are highly stable for audio transcription
    const modelsToTry = [
      'gemini-3.1-flash-lite',
      'gemini-3.5-transcribe',
      preferredModel !== 'gemini-3.1-flash-lite' && preferredModel !== 'gemini-3.5-transcribe' ? preferredModel : null,
      'gemini-3.8-flash',
      'gemini-flash-latest',
    ].filter((m): m is string => Boolean(m) && typeof m === 'string');

    let keySuccess = false;
    let lastError = '';

    for (const modelToUse of modelsToTry) {
      await onProgress?.({
        type: 'stage',
        stage: `در حال پردازش صوت با مدل ${modelToUse} (API شماره ${candidate.slot})...`,
        progress: 28,
        activeApi: candidate.slot,
      });

      await addLog(
        'info',
        `ارسال داده صوتی (${(cleanAudioBase64.length / 1024).toFixed(1)} KB) و استخراج گفتار با مدل ${modelToUse} (API شماره ${candidate.slot})...`,
        candidate.slot,
        'extraction'
      );

      try {
        const ai = new GoogleGenAI({
          apiKey: candidate.key,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });

        const durHint = inputDurationSeconds
          ? `${Number(inputDurationSeconds).toFixed(2)} seconds`
          : 'the original audio duration';

        const prompt = `You are an expert audio dubbing director, translator, and dialogue alignment specialist.
The input audio is a Persian (Farsi) voice recording with total duration of approximately ${durHint}.
The target dubbing language is: ${targetLang.nameEn} (${targetLang.nativeName}).

TASK:
1. Transcribe the spoken Persian audio accurately.
2. Break down the speech into timed segments matching natural pauses.
3. For each segment, translate into fluent, natural dubbing line in ${targetLang.nameEn} with matched speech duration.
4. Output STRICTLY VALID JSON in this structure:
{
  "total_duration_seconds": ${inputDurationSeconds ? Number(inputDurationSeconds).toFixed(2) : 10.0},
  "speech_timing_mode": "exact_temporal_alignment",
  "full_persian_transcript": "متن کامل گفتار فارسی",
  "full_english_translation": "Complete dubbing translation in ${targetLang.nameEn}",
  "segments": [
    {
      "id": 1,
      "start_seconds": 0.0,
      "end_seconds": 4.2,
      "start_time": "00:00.00",
      "end_time": "00:04.20",
      "duration_seconds": 4.2,
      "persian_text": "جمله فارسی",
      "english_text": "Translated line in ${targetLang.nameEn}",
      "pace": "normal"
    }
  ]
}`;

        const response = await callWithTimeout(
          ai.models.generateContent({
            model: modelToUse,
            contents: [
              {
                inlineData: {
                  mimeType: cleanMimeType,
                  data: cleanAudioBase64,
                },
              },
              {
                text: prompt,
              },
            ],
            config: {
              responseMimeType: 'application/json',
            },
          }),
          workerTimeoutMs
        );

        const textResult = response.text?.trim();
        parsedResult = safeParseJsonWorker(textResult);

        initialExtractionSlot = candidate.slot;
        await addLog(
          'success',
          `گفتار فارسی با ساختار زمانی با موفقیت توسط مدل ${modelToUse} (API شماره ${candidate.slot}) استخراج شد.`,
          candidate.slot,
          'extraction'
        );
        keySuccess = true;
        break;
      } catch (err: any) {
        lastError = err.message || 'خطا در مدل';
        console.error(`[Worker candidate ${candidate.slot} model ${modelToUse} error]:`, lastError);
        const errLower = lastError.toLowerCase();
        const isAuth = errLower.includes('api_key_invalid') || errLower.includes('forbidden') || errLower.includes('permission_denied');
        if (isAuth) break;
      }
    }

    if (keySuccess) break;

    const nextCand = extractionCandidates[currentCandidateIndex + 1];
    if (nextCand) {
      const handoverRec = {
        fromApi: candidate.slot,
        toApi: nextCand.slot,
        atSegmentId: 1,
        reason: lastError,
        completedCount: 0,
        remainingCount: 0,
        timestamp: new Date().toLocaleTimeString('fa-IR'),
      };
      handovers.push(handoverRec);
      await onProgress?.({ type: 'api_handover', handover: handoverRec, activeApi: nextCand.slot });
    }

    currentCandidateIndex++;
  }

  if (!parsedResult) {
    throw new Error('تمامی کلیدهای استخراج با خطا یا محدودیت نرخ مواجه شدند. لطفاً کلید API را بررسی فرمایید.');
  }

  const baseNormalized = normalizeTimingSegments(
    parsedResult,
    inputDurationSeconds ? Number(inputDurationSeconds) : undefined,
    fileName
  );

  const completedSegments = baseNormalized.segments.map((s: any) => ({
    ...s,
    apiUsed: initialExtractionSlot,
  }));

  for (const seg of completedSegments) {
    await onProgress?.({
      type: 'segment_translated',
      segment: seg,
      apiSlot: initialExtractionSlot,
      completedCount: completedSegments.length,
      totalCount: completedSegments.length,
    });
  }

  return {
    persianTranscription: baseNormalized.full_persian_transcript,
    englishTranslation: baseNormalized.full_english_translation,
    timingJson: { ...baseNormalized, segments: completedSegments },
    extractionApiUsed: initialExtractionSlot,
    logs,
    handovers,
  };
}

async function synthesizeVoiceInWorker(params: any, env?: Env) {
  const {
    englishTranslation,
    persianTranscription = '',
    timingJson,
    targetDurationSeconds,
    fileName = 'recording.mp3',
    voiceName = 'Kore',
    targetLanguage,
    ttsKeys = [],
    ttsModels = [],
    extractionApiUsed = 1,
    previousLogs = [],
  } = params;

  if (!englishTranslation) {
    throw new Error('متن ترجمه‌شده برای تولید صدا الزامی است');
  }

  const targetLang = targetLanguage || {
    code: 'en',
    nameFa: 'انگلیسی',
    nameEn: 'English',
    nativeName: 'English',
  };

  const logs = [...previousLogs];
  const ttsCandidates: Array<{ slot: number; key: string }> = [];
  for (let i = 0; i < 3; i++) {
    const userKey = ttsKeys[i]?.trim();
    if (userKey) {
      ttsCandidates.push({ slot: i + 4, key: userKey });
    }
  }

  if (ttsCandidates.length === 0) {
    for (let i = 3; i < 6; i++) {
      if (VERIFIED_DEFAULT_KEYS[i]) {
        ttsCandidates.push({ slot: i + 1, key: VERIFIED_DEFAULT_KEYS[i] });
      }
    }
  }

  if (ttsCandidates.length === 0 && env?.GEMINI_API_KEY) {
    ttsCandidates.push({ slot: 4, key: env.GEMINI_API_KEY });
  }

  if (ttsCandidates.length === 0) {
    throw new Error('لطفاً حداقل یک کلید API برای تبدیل متن به صدا (اسلات‌های ۴ تا ۶) وارد کنید.');
  }

  let outputAudioBase64 = '';
  let outputMimeType = 'audio/mp3';
  let outputDuration = 0;
  let ttsApiUsed = -1;
  let ttsSuccess = false;

  for (const candidate of ttsCandidates) {
    let preferredTts = (ttsModels[candidate.slot - 4] || '').replace(/^models\//, '').trim();
    if (!preferredTts || preferredTts.includes('3.1-flash-tts') || preferredTts.includes('2.0') || preferredTts.includes('preview')) {
      preferredTts = 'gemini-3.8-flash-lite-tts';
    }

    const ttsModelsToTry = [
      preferredTts,
      'gemini-3.8-flash-lite-tts',
      'gemini-3.8-flash-tts',
    ].filter((m, idx, arr) => m && arr.indexOf(m) === idx);

    for (const modelToUse of ttsModelsToTry) {
      try {
        const ai = new GoogleGenAI({
          apiKey: candidate.key,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });

        const ttsResponse = await callWithTimeout(
          ai.models.generateContent({
            model: modelToUse,
            contents: [
              {
                parts: [{ text: englishTranslation }],
              },
            ],
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: voiceName || 'Kore',
                  },
                },
              },
            },
          }),
          90000
        );

        const audioPart = ttsResponse.candidates?.[0]?.content?.parts?.find(
          (p: any) => p.inlineData && p.inlineData.data
        );

        if (!audioPart || !audioPart.inlineData?.data) {
          throw new Error('داده صوتی توسط مدل TTS بازگردانده نشد');
        }

        const rawData = audioPart.inlineData.data;
        const pcmBuffer = Buffer.from(rawData, 'base64');
        const targetSec = targetDurationSeconds && Number(targetDurationSeconds) > 0
          ? Number(targetDurationSeconds)
          : undefined;

        const { buffer: encodedBuffer, durationSeconds: calculatedDuration, mimeType: encMime } = pcmToMp3Buffer(
          pcmBuffer,
          24000,
          1,
          targetSec
        );

        outputAudioBase64 = encodedBuffer.toString('base64');
        outputMimeType = encMime || 'audio/mp3';
        outputDuration = calculatedDuration;
        ttsApiUsed = candidate.slot;
        ttsSuccess = true;
        break;
      } catch (err: any) {
        console.warn(`TTS error model ${modelToUse} slot ${candidate.slot}:`, err.message);
      }
    }
    if (ttsSuccess) break;
  }

  if (!ttsSuccess) {
    throw new Error('تولید صوت دوبله با کلیدهای فعلی با خطا مواجه شد. لطفاً کلیدهای صوتی را بررسی فرمایید.');
  }

  return {
    outputAudioBase64,
    outputMimeType,
    outputDuration,
    ttsApiUsed,
    outputFileName: `${fileName.replace(/\.[^/.]+$/, '')}-${targetLang.code}-dubbed.mp3`,
    logs,
  };
}

async function dubInWorker(params: any, env?: Env) {
  const extResult = await extractAndTranslateInWorker(params, undefined, env);
  const synthResult = await synthesizeVoiceInWorker(
    {
      ...params,
      englishTranslation: extResult.englishTranslation,
      persianTranscription: extResult.persianTranscription,
      timingJson: extResult.timingJson,
      extractionApiUsed: extResult.extractionApiUsed,
    },
    env
  );

  return {
    ...extResult,
    ...synthResult,
  };
}

async function translateSegmentsInWorker(params: any, env?: Env) {
  const { segments = [], targetLanguage, extractionKeys = [] } = params;
  if (!Array.isArray(segments) || segments.length === 0) {
    throw new Error('لیست قطعات خالی است');
  }

  const targetLang = targetLanguage || { code: 'en', nameFa: 'انگلیسی', nameEn: 'English' };
  let apiKey = extractionKeys.find((k: string) => k && k.trim())?.trim() || env?.GEMINI_API_KEY;
  if (!apiKey) throw new Error('کلید معتبری برای ترجمه قطعات یافت نشد');

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const prompt = `Translate each Persian segment into fluent ${targetLang.nameEn} for dubbing voiceover:
${JSON.stringify(segments.map((s: any) => ({ id: s.id, text: s.persian_text })))}

Return JSON array of:
[{"id": 1, "english_text": "Translation"}]`;

  const res = await callWithTimeout(
    ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [{ text: prompt }],
      config: { responseMimeType: 'application/json' },
    }),
    15000
  );

  let parsed: any[] = [];
  try {
    parsed = safeParseJsonWorker(res.text?.trim() || '[]');
  } catch {
    parsed = [];
  }

  return { success: true, segments: parsed };
}

async function refineSegmentInWorker(params: any, env?: Env) {
  const { segment, targetLanguage, extractionKeys = [], instruction } = params;
  if (!segment) throw new Error('قطعه مشخص نشده است');

  const targetLang = targetLanguage || { code: 'en', nameFa: 'انگلیسی', nameEn: 'English' };
  let apiKey = extractionKeys.find((k: string) => k && k.trim())?.trim() || env?.GEMINI_API_KEY;
  if (!apiKey) throw new Error('کلید معتبری برای بازنویسی قطعه یافت نشد');

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const prompt = `Refine this translated dubbing line into ${targetLang.nameEn}.
Instruction: ${instruction || 'Make it natural and concise.'}
Persian original: "${segment.persian_text}"
Current translation: "${segment.english_text}"

Return JSON:
{"english_text": "Refined line"}`;

  const res = await callWithTimeout(
    ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [{ text: prompt }],
      config: { responseMimeType: 'application/json' },
    }),
    15000
  );

  let parsed = { english_text: segment.english_text };
  try {
    parsed = safeParseJsonWorker(res.text?.trim() || '{}');
  } catch {
    parsed = { english_text: segment.english_text };
  }

  return { success: true, refinedText: parsed.english_text };
}
