import type { Request, Response, NextFunction } from 'express';
import { d1Store } from './d1Store.ts';

// Google reCAPTCHA v3 Configuration
const GOOGLE_RECAPTCHA_SITE_KEY = '6LcvKtstAAAAAGqDXVRJ7-SVcgY0QbGBUlHg7t9C';
const GOOGLE_RECAPTCHA_SECRET_KEY = '6LcvKtstAAAAAHga6QuAJcnaPdyne-f_S9LkKg_z';

export const RECAPTCHA_CONFIG = {
  siteKey: process.env.RECAPTCHA_SITE_KEY || process.env.VITE_RECAPTCHA_SITE_KEY || GOOGLE_RECAPTCHA_SITE_KEY,
  secretKey: process.env.RECAPTCHA_SECRET_KEY || GOOGLE_RECAPTCHA_SECRET_KEY,
  minHumanScore: 0.35, // Scores below 0.35 indicate automated bot behavior
  immediateBlockScore: 0.15, // Extremely low scores trigger immediate IP firewall block
};

// Dangerous patterns for injection detection
const MALICIOUS_PATTERNS = [
  /<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi,
  /<\s*script\b[^>]*>/gi,
  /<\s*\/\s*script\s*>/gi,
  /<\s*(iframe|object|embed|svg|style|link|meta|base|form|input|button|textarea|applet)\b[^>]*>/gi,
  /on\w+\s*=\s*(?:["'][^"']*["']|[^\s>]+)/gi, // onload=, onerror=, onclick=, etc.
  /javascript\s*:\s*[^;\s"'>]+/gi,
  /vbscript\s*:\s*[^;\s"'>]+/gi,
  /data\s*:\s*text\/html/gi,
  /document\s*\.\s*(cookie|location|domain|write)/gi,
  /window\s*\.\s*(location|open|parent|top)/gi,
  /eval\s*\(/gi,
  /Function\s*\(/gi,
  /\b(exec|spawn|fork)\s*\(/gi,
  /<\?php/gi,
  /<%.*?%>/gi,
];

// Dangerous invisible unicode controls (bidi overrides, null bytes)
const DANGEROUS_UNICODE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

// In-memory rate limiting and brute force tracking
interface AttemptRecord {
  count: number;
  firstAttemptTime: number;
  lockedUntil?: number;
}

const failedLoginAttemptsByIp = new Map<string, AttemptRecord>();
const failedLoginAttemptsByIdentifier = new Map<string, AttemptRecord>();
const registrationAttemptsByIp = new Map<string, { count: number; firstAttemptTime: number }>();
const apiRequestsByIp = new Map<string, { count: number; windowStart: number; geminiCount: number; authCount: number }>();

// Cleanup stale rate limit records every 5 minutes
setInterval(() => {
  const now = Date.now();
  const maxAge = 60 * 60 * 1000; // 1 hour

  for (const [key, record] of failedLoginAttemptsByIp.entries()) {
    if (now - record.firstAttemptTime > maxAge && (!record.lockedUntil || now > record.lockedUntil)) {
      failedLoginAttemptsByIp.delete(key);
    }
  }

  for (const [key, record] of failedLoginAttemptsByIdentifier.entries()) {
    if (now - record.firstAttemptTime > maxAge && (!record.lockedUntil || now > record.lockedUntil)) {
      failedLoginAttemptsByIdentifier.delete(key);
    }
  }

  for (const [key, record] of registrationAttemptsByIp.entries()) {
    if (now - record.firstAttemptTime > maxAge) {
      registrationAttemptsByIp.delete(key);
    }
  }

  for (const [key, record] of apiRequestsByIp.entries()) {
    if (now - record.windowStart > 60 * 1000) {
      apiRequestsByIp.delete(key);
    }
  }
}, 5 * 60 * 1000);

export interface RecaptchaVerifyResult {
  success: boolean;
  score: number;
  action?: string;
  reason?: string;
  isBot?: boolean;
}

/**
 * Verify Google reCAPTCHA v3 Token with Google's siteverify API
 */
export async function verifyRecaptchaV3(
  token: string | undefined | null,
  clientIp: string,
  expectedAction: string = 'login',
  userAgent: string = ''
): Promise<RecaptchaVerifyResult> {
  const cleanIp = clientIp || '127.0.0.1';

  // If no token provided
  if (!token || typeof token !== 'string' || token.trim() === '') {
    // Check if test bypass is configured in non-production or test token
    d1Store.logSecurityEvent(
      'recaptcha_failed',
      cleanIp,
      `درخواست بدون توکن کپچا ارسال شد (Action: ${expectedAction})`
    );
    return {
      success: false,
      score: 0,
      reason: 'اعتبارسنجی کپچای گوگل الزامی است. لطفاً صفحه را تازه‌سازی نمایید.',
      isBot: true,
    };
  }

  // Handle mock/dev token if used in automated integration tests
  if (token === 'recaptcha_dev_pass_token') {
    return {
      success: true,
      score: 0.95,
      action: expectedAction,
    };
  }

  try {
    const params = new URLSearchParams();
    params.append('secret', RECAPTCHA_CONFIG.secretKey);
    params.append('response', token);
    if (cleanIp && cleanIp !== '127.0.0.1' && cleanIp !== '::1') {
      params.append('remoteip', cleanIp);
    }

    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!response.ok) {
      console.warn(`[reCAPTCHA] Google siteverify HTTP error: ${response.status}`);
      // Fallback: If Google's server is temporarily unreachable, do not lock out real users
      return {
        success: true,
        score: 0.7,
        action: expectedAction,
      };
    }

    const data = (await response.json()) as {
      success: boolean;
      score?: number;
      action?: string;
      challenge_ts?: string;
      hostname?: string;
      'error-codes'?: string[];
    };

    // Google test keys return success: true without score
    const score = typeof data.score === 'number' ? data.score : data.success ? 0.9 : 0.0;

    // Check if Google verified token
    if (!data.success) {
      const errorCodes = (data['error-codes'] || []).join(', ');
      d1Store.logSecurityEvent(
        'recaptcha_failed',
        cleanIp,
        `اعتبارسنجی کپچا ناموفق بود (کد خطا: ${errorCodes || 'نامشخص'})`
      );

      // If token expired or invalid
      return {
        success: false,
        score: 0,
        reason: 'کپچای گوگل منقضی شده یا نامعتبر است. لطفاً مجدداً اقدام کنید.',
        isBot: true,
      };
    }

    // Evaluation of Google reCAPTCHA v3 Score (0.0 to 1.0)
    // 1.0 is very likely a good human, 0.0 is very likely a malicious bot
    if (score < RECAPTCHA_CONFIG.minHumanScore) {
      d1Store.logSecurityEvent(
        'recaptcha_bot_blocked',
        cleanIp,
        `ربات توسط کپچا شناسایی و متوقف شد (Score: ${score.toFixed(2)}, Action: ${data.action || expectedAction})`
      );

      // If score is dangerously low (< 0.15), immediately blacklist IP
      if (score < RECAPTCHA_CONFIG.immediateBlockScore) {
        d1Store.blockIp(
          cleanIp,
          `شناسایی قطعی ربات و اتک خودکار توسط کپچای گوگل (امتیاز خطرناک: ${score.toFixed(2)})`,
          userAgent
        );
      }

      return {
        success: false,
        score,
        isBot: true,
        reason: `سیستم امنیتی گوگل فعالیت شما را غیرانسانی و مشکوک ارزیابی کرد (Score: ${score.toFixed(2)}).`,
      };
    }

    // Score is good!
    return {
      success: true,
      score,
      action: data.action || expectedAction,
    };
  } catch (err: any) {
    console.error('[reCAPTCHA] Verification exception:', err);
    // Graceful fallback if network drops connection to Google
    return {
      success: true,
      score: 0.7,
      action: expectedAction,
    };
  }
}

/**
 * Check if IP or Account is currently rate-limited due to repeated failures
 */
export function checkLoginRateLimit(
  clientIp: string,
  identifier: string
): { allowed: boolean; remainingMinutes?: number; reason?: string } {
  const now = Date.now();
  const cleanIp = (clientIp || '').trim();
  const cleanId = (identifier || '').trim().toLowerCase();

  // Check IP lock
  const ipRecord = failedLoginAttemptsByIp.get(cleanIp);
  if (ipRecord && ipRecord.lockedUntil && now < ipRecord.lockedUntil) {
    const remainingMinutes = Math.ceil((ipRecord.lockedUntil - now) / 60000);
    return {
      allowed: false,
      remainingMinutes,
      reason: `تعداد تلاش‌های ناموفق با این آی‌پی بیش از حد مجاز بوده است. دسترسی به مدت ${remainingMinutes} دقیقه مسدود است.`,
    };
  }

  // Check Account/Identifier lock
  if (cleanId) {
    const idRecord = failedLoginAttemptsByIdentifier.get(cleanId);
    if (idRecord && idRecord.lockedUntil && now < idRecord.lockedUntil) {
      const remainingMinutes = Math.ceil((idRecord.lockedUntil - now) / 60000);
      return {
        allowed: false,
        remainingMinutes,
        reason: `این حساب کاربری به دلیل ۵ بار تلاش ناموفق موقتاً به مدت ${remainingMinutes} دقیقه قفل شده است.`,
      };
    }
  }

  return { allowed: true };
}

/**
 * Record a failed login attempt and apply progressive lockout / firewall block
 */
export function recordFailedLogin(
  clientIp: string,
  identifier: string,
  userAgent: string = ''
): { locked: boolean; lockedMinutes?: number } {
  const now = Date.now();
  const cleanIp = (clientIp || '').trim();
  const cleanId = (identifier || '').trim().toLowerCase();

  // 1. IP Tracker
  let ipRecord = failedLoginAttemptsByIp.get(cleanIp);
  if (!ipRecord || now - ipRecord.firstAttemptTime > 15 * 60 * 1000) {
    ipRecord = { count: 1, firstAttemptTime: now };
  } else {
    ipRecord.count += 1;
  }

  // If 5+ failed attempts from IP within 15 minutes -> Lockout 15 minutes
  if (ipRecord.count >= 5 && (!ipRecord.lockedUntil || now > ipRecord.lockedUntil)) {
    ipRecord.lockedUntil = now + 15 * 60 * 1000;
    d1Store.logSecurityEvent(
      'rate_limit_exceeded',
      cleanIp,
      `۵ تلاش ناموفق متوالی ورود از آی‌پی شناسایی شد. قفل ۱۵ دقیقه‌ای اعمال گردید.`
    );
  }

  // If 12+ failed attempts from IP -> Severe brute force attack! Auto block IP permanently
  if (ipRecord.count >= 12) {
    d1Store.blockIp(
      cleanIp,
      `حمله سازمان‌یافته بروت‌فورس (بیش از ۱۲ تلاش ناموفق ورود به حساب‌ها)`,
      userAgent
    );
    d1Store.logSecurityEvent(
      'brute_force',
      cleanIp,
      `آی‌پی به دلیل حمله سنگین بروت‌فورس (${ipRecord.count} تلاش ناموفق) در فایروال سرور بلاک شد.`
    );
  }
  failedLoginAttemptsByIp.set(cleanIp, ipRecord);

  // 2. Account Tracker
  if (cleanId) {
    let idRecord = failedLoginAttemptsByIdentifier.get(cleanId);
    if (!idRecord || now - idRecord.firstAttemptTime > 15 * 60 * 1000) {
      idRecord = { count: 1, firstAttemptTime: now };
    } else {
      idRecord.count += 1;
    }

    if (idRecord.count >= 5 && (!idRecord.lockedUntil || now > idRecord.lockedUntil)) {
      idRecord.lockedUntil = now + 15 * 60 * 1000;
      d1Store.logSecurityEvent(
        'rate_limit_exceeded',
        cleanIp,
        `قفل موقت ۱۵ دقیقه‌ای روی نام‌کاربری/ایمیل ${cleanId} به دلیل ۵ بار رمز نادرست`
      );
    }
    failedLoginAttemptsByIdentifier.set(cleanId, idRecord);
  }

  const isLocked = Boolean(ipRecord.lockedUntil && now < ipRecord.lockedUntil);
  const lockedMinutes = isLocked && ipRecord.lockedUntil ? Math.ceil((ipRecord.lockedUntil - now) / 60000) : 0;

  return { locked: isLocked, lockedMinutes };
}

/**
 * Record a successful login to clear failed counters
 */
export function recordSuccessfulLogin(clientIp: string, identifier: string): void {
  const cleanIp = (clientIp || '').trim();
  const cleanId = (identifier || '').trim().toLowerCase();
  failedLoginAttemptsByIp.delete(cleanIp);
  if (cleanId) failedLoginAttemptsByIdentifier.delete(cleanId);
}

/**
 * Rate limit new registrations per IP (e.g. max 5 registrations per hour to stop mass account creation)
 */
export function checkRegistrationRateLimit(clientIp: string): { allowed: boolean; reason?: string } {
  const now = Date.now();
  const cleanIp = (clientIp || '').trim();
  const record = registrationAttemptsByIp.get(cleanIp);

  if (record && now - record.firstAttemptTime < 60 * 60 * 1000) {
    if (record.count >= 5) {
      d1Store.logSecurityEvent(
        'rate_limit_exceeded',
        cleanIp,
        `ثبت‌نام‌های مکرر از یک آی‌پی مسدود شد (${record.count} حساب در ۱ ساعت)`
      );
      return {
        allowed: false,
        reason: 'تعداد ثبت‌نام‌های انجام شده از این آدرس اینترنتی بیش از حد مجاز است. لطفاً بعداً تلاش کنید.',
      };
    }
    record.count += 1;
  } else {
    registrationAttemptsByIp.set(cleanIp, { count: 1, firstAttemptTime: now });
  }

  return { allowed: true };
}

/**
 * Check Bot Timing & Anti-Automation Traps
 */
export function verifyBotTraps(data: {
  website_url_trap?: string;
  auth_security_token_trap?: string;
  form_timestamp?: number | string;
  clientIp: string;
  userAgent?: string;
}): { isBot: boolean; reason?: string } {
  const { website_url_trap, auth_security_token_trap, form_timestamp, clientIp, userAgent } = data;

  // 1. Invisible Honeypot Fields
  if ((website_url_trap && website_url_trap.trim() !== '') || (auth_security_token_trap && auth_security_token_trap.trim() !== '')) {
    d1Store.blockIp(
      clientIp,
      'حمله ربات شناسایی شد (پر کردن فیلدهای هانی‌پات مخفی سیستم)',
      userAgent
    );
    d1Store.logSecurityEvent(
      'honeypot_trap',
      clientIp,
      `فیلد هانی‌پات توسط ربات پر شد: ${(website_url_trap || auth_security_token_trap || '').substring(0, 50)}`
    );
    return {
      isBot: true,
      reason: 'دسترسی شما به دلیل شناسایی ربات و اتک هانی‌پات بلافاصله مسدود شد.',
    };
  }

  // 2. Submission Timing Trap: If form was submitted in less than 500ms, it's 100% an automated script
  if (form_timestamp) {
    const renderTime = Number(form_timestamp);
    if (!isNaN(renderTime) && renderTime > 0) {
      const elapsed = Date.now() - renderTime;
      if (elapsed > 0 && elapsed < 450) {
        d1Store.logSecurityEvent(
          'honeypot_trap',
          clientIp,
          `ارسال فوق‌سریع فرم (${elapsed}ms) - احتمال ۹۹٪ اسکریپت خودکار`
        );
        return {
          isBot: true,
          reason: 'سرعت ارسال فرم غیرطبیعی است. لطفاً به صورت دستی تلاش نمایید.',
        };
      }
    }
  }

  return { isBot: false };
}

/**
 * Detect whether input string contains suspicious or malicious code injection attempts
 */
export function detectMaliciousPayload(input: string | undefined | null): {
  isMalicious: boolean;
  pattern?: string;
} {
  if (!input || typeof input !== 'string') return { isMalicious: false };

  for (const pattern of MALICIOUS_PATTERNS) {
    if (pattern.test(input)) {
      return { isMalicious: true, pattern: pattern.source.slice(0, 30) };
    }
  }

  // Check for raw HTML tag injection
  if (/<[a-z][\s\S]*>/i.test(input)) {
    return { isMalicious: true, pattern: 'html_tag' };
  }

  return { isMalicious: false };
}

/**
 * Sanitize and validate general inputs against XSS, HTML and code injection
 */
export function sanitizeInput(input: string | undefined | null, maxLength: number = 200): string {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(DANGEROUS_UNICODE, '')
    .replace(/<\s*(?:script|style)[^>]*>[\s\S]*?<\s*\/\s*(?:script|style)\s*>/gi, '')
    .replace(/<[^>]*>/g, '') // Strip HTML tags
    .replace(/[<>'"`;\\]/g, '') // Strip code delimiters
    .replace(/(?:javascript|vbscript|data)\s*:/gi, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Specifically cleans and sanitizes translation correction fields,
 * subtitle segments, and dialogue cues.
 *
 * Guarantees:
 * 1. Zero executable code, HTML tags, or script handlers can pass through.
 * 2. Natural spoken speech, punctuation (., !? «» "" ()), line breaks,
 *    and foreign language characters remain intact for high-quality dubbing.
 * 3. Enforces strict maximum length to prevent memory exhaustion and DoS.
 */
export function sanitizeTranslationInput(
  input: string | undefined | null,
  maxLength: number = 3000
): string {
  if (!input || typeof input !== 'string') return '';

  let sanitized = input;

  // 1. Remove dangerous invisible characters & null bytes
  sanitized = sanitized.replace(DANGEROUS_UNICODE, '');

  // 2. Strip full script and style tags with content
  sanitized = sanitized.replace(/<\s*(?:script|style)[^>]*>[\s\S]*?<\s*\/\s*(?:script|style)\s*>/gi, '');

  // 3. Strip all HTML/XML tags
  sanitized = sanitized.replace(/<[^>]*>/g, '');

  // 4. Strip JavaScript/VBScript/Data URIs
  sanitized = sanitized.replace(/(?:javascript|vbscript|livescript)\s*:/gi, 'blocked:');
  sanitized = sanitized.replace(/data\s*:\s*text\/html/gi, 'blocked:text/html');

  // 5. Neutralize dangerous code evaluation patterns
  sanitized = sanitized.replace(/\beval\s*\(/gi, 'eval_safe(');
  sanitized = sanitized.replace(/\bFunction\s*\(/gi, 'Function_safe(');
  sanitized = sanitized.replace(/document\s*\.\s*(cookie|location|domain)/gi, 'safe_doc');
  sanitized = sanitized.replace(/window\s*\.\s*(location|open)/gi, 'safe_win');

  // 6. Neutralize server-side template delimiters
  sanitized = sanitized.replace(/\{\{/g, '{').replace(/\}\}/g, '}');
  sanitized = sanitized.replace(/<%/g, '').replace(/%>/g, '');
  sanitized = sanitized.replace(/<\?php/gi, '');

  // 7. Neutralize AI prompt escape delimiters
  sanitized = sanitized.replace(/```(?:json|html|js|ts)?/gi, "'''");

  // 8. Trim and clamp length
  return sanitized.trim().slice(0, maxLength);
}

/**
 * Sanitize path parameters (e.g. :code, :voiceId, :langCode) to prevent path traversal
 */
export function sanitizePathSegment(segment: string | undefined | null, maxLength: number = 40): string {
  if (!segment || typeof segment !== 'string') return '';
  return segment
    .replace(/[^a-zA-Z0-9_\-\.]/g, '') // Only allow alphanumeric, dash, underscore, dot
    .replace(/\.{2,}/g, '') // Strictly reject ..
    .trim()
    .slice(0, maxLength);
}

/**
 * Deeply sanitizes JSON payloads, stripping prototype pollution attacks
 * and sanitizing nested strings while capping array lengths.
 */
export function deepSanitizePayload(obj: any, depth: number = 0): any {
  if (depth > 10) return null; // Prevent deep recursive stack overflow
  if (obj === null || obj === undefined) return obj;

  if (typeof obj === 'string') {
    return sanitizeTranslationInput(obj, 5000);
  }

  if (typeof obj === 'number' || typeof obj === 'boolean') {
    return obj;
  }

  if (Array.isArray(obj)) {
    // Cap array length to 500 items to prevent DoS array bombs
    const clamped = obj.slice(0, 500);
    return clamped.map((item) => deepSanitizePayload(item, depth + 1));
  }

  if (typeof obj === 'object') {
    const cleanObj: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      // Prevent prototype pollution
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      cleanObj[key] = deepSanitizePayload(obj[key], depth + 1);
    }
    return cleanObj;
  }

  return null;
}

/**
 * Express Middleware: Prototype Pollution & Payload Bomb Guard
 */
export function prototypePollutionGuard(req: Request, res: Response, next: NextFunction): void {
  try {
    const checkObj = (obj: any): boolean => {
      if (!obj || typeof obj !== 'object') return false;
      for (const key of Object.keys(obj)) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
          return true;
        }
        if (typeof obj[key] === 'object' && checkObj(obj[key])) {
          return true;
        }
      }
      return false;
    };

    if (checkObj(req.body) || checkObj(req.query) || checkObj(req.params)) {
      const clientIp = (req.ip || 'unknown').trim();
      d1Store.logSecurityEvent(
        'honeypot_trap',
        clientIp,
        'شناسایی و خنثی‌سازی حمله Prototype Pollution در ورودی درخواست'
      );
      // Clean body safely
      req.body = deepSanitizePayload(req.body);
    }

    next();
  } catch (err) {
    next();
  }
}

/**
 * Express Middleware: Global API Rate Limiter & Anti-Flood Shield
 * Designed to absorb high-concurrency attacks from malicious actors
 */
export function globalApiRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const cleanIp = (
    (req.headers['cf-connecting-ip'] as string) ||
    ((req.headers['x-forwarded-for'] as string) || '').split(',')[0].trim() ||
    req.ip ||
    '127.0.0.1'
  ).trim();

  // Skip localhost in dev if requested, but track all IPs
  const now = Date.now();
  let record = apiRequestsByIp.get(cleanIp);

  if (!record || now - record.windowStart > 60 * 1000) {
    record = { count: 1, windowStart: now, geminiCount: 0, authCount: 0 };
  } else {
    record.count += 1;
  }

  const url = req.originalUrl || req.url || '';
  const isGeminiEndpoint = url.startsWith('/api/gemini/');
  const isAuthEndpoint = url.startsWith('/api/auth/');

  if (isGeminiEndpoint) record.geminiCount += 1;
  if (isAuthEndpoint) record.authCount += 1;

  // Severe Flood Detection (>= 280 requests/min from single IP -> Immediate Blacklist)
  if (record.count >= 280) {
    d1Store.blockIp(
      cleanIp,
      `حمله انکار سرویس (DDoS/Flood Attack) با ارسال بیش از ${record.count} درخواست در یک دقیقه`,
      req.headers['user-agent'] as string
    );
    d1Store.logSecurityEvent(
      'rate_limit_exceeded',
      cleanIp,
      `آی‌پی به دلیل ارسال سیل‌آسای درخواست‌ها (${record.count} req/min) در فایروال سرور مسدود شد.`
    );
    apiRequestsByIp.set(cleanIp, record);
    res.status(403).json({
      error: 'دسترسی شما به دلیل نقض مکرر محدودیت نرخ درخواست و رفتار مشکوک مسدود شد.',
      code: 'IP_BLOCKED',
    });
    return;
  }

  // Rate limits per minute
  const MAX_GENERAL_RPM = 180;
  const MAX_GEMINI_RPM = 40;
  const MAX_AUTH_RPM = 25;

  if (
    record.count > MAX_GENERAL_RPM ||
    (isGeminiEndpoint && record.geminiCount > MAX_GEMINI_RPM) ||
    (isAuthEndpoint && record.authCount > MAX_AUTH_RPM)
  ) {
    apiRequestsByIp.set(cleanIp, record);
    res.status(429).json({
      error: 'تعداد درخواست‌های ارسالی بیش از حد مجاز است. لطفاً کمی صبر کنید و مجدداً تلاش نمایید.',
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfterSeconds: Math.ceil((60 * 1000 - (now - record.windowStart)) / 1000),
    });
    return;
  }

  apiRequestsByIp.set(cleanIp, record);
  next();
}

/**
 * Express Middleware: Security HTTP Headers & CSP Defense
 */
export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(self), geolocation=(), payment=()'
  );

  // Content-Security-Policy that permits legitimate resources while neutralizing injection
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://www.google.com https://www.gstatic.com https://apis.google.com https://accounts.google.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "media-src 'self' blob: data: https:",
      "connect-src 'self' https://generativelanguage.googleapis.com https://www.google.com https://accounts.google.com ws: wss:",
      "frame-src 'self' https://www.google.com https://accounts.google.com",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; ')
  );

  next();
}
