-- ============================================================
-- Cloudflare D1 Database Schema for 3niaz.ir
-- Database Name: 3niaz
-- Database ID: 3e39aa25-c1d3-4fbc-9e0e-d548e218eb7d
-- ============================================================

-- 1. جدول کاربران و مدت اعتبار اشتراک (Users & Subscriptions)
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    password_hash TEXT,
    role TEXT DEFAULT 'user',                 -- 'admin' | 'user'
    status TEXT DEFAULT 'pending',            -- 'pending' | 'approved' | 'rejected'
    auth_provider TEXT DEFAULT 'email',       -- 'email' | 'google'
    approved_months INTEGER DEFAULT 0,        -- مجموع ماه‌های تایید شده
    approval_date TEXT,                       -- تاریخ آخرین تایید
    expires_at TEXT,                          -- تاریخ و زمان پایان اعتبار اشتراک
    last_login_at TEXT,                       -- آخرین زمان ورود
    login_count INTEGER DEFAULT 0,            -- تعداد کل دفعات ورود
    admin_notes TEXT,                         -- یادداشت‌های محرمانه مدیریت در خصوص کاربر
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_users_expires_at ON users(expires_at);

-- 2. جدول کلیدهای هوش مصنوعی کاربران (API Keys 1-6)
CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    slot INTEGER NOT NULL,                    -- شماره اسلات ۱ تا ۶
    name TEXT,                                -- نام دلخواه کاربر برای کلید
    key TEXT NOT NULL,                        -- مقدار کلید API
    role TEXT DEFAULT 'extract_translate',    -- 'extract_translate' | 'tts'
    selected_model TEXT,                      -- مدل انتخاب شده برای کلید
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, slot)
);

CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id);

-- 3. جدول فاکتورها و پرداخت‌های کاربران (Invoices & Payments)
CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invoice_number TEXT UNIQUE NOT NULL,      -- شماره پیگیری فاکتور (مانند INV-140501)
    amount INTEGER NOT NULL,                  -- مبلغ پرداختی به تومان
    plan_name TEXT NOT NULL,                  -- نام طرح (اشتراک ۱ ماهه، ۳ ماهه و ...)
    duration_months INTEGER NOT NULL,         -- تعداد ماه‌های اشتراک
    status TEXT DEFAULT 'pending',            -- 'pending' (در انتظار), 'verified' (تایید شده), 'rejected' (رد شده)
    tracking_code TEXT,                       -- شماره پیگیری یا ارجاع بانکی
    card_last_digits TEXT,                    -- ۴ رقم آخر کارت واریزکننده
    description TEXT,                         -- توضیحات یا یادداشت کاربر
    admin_notes TEXT,                         -- یادداشت مدیریت در خصوص واریز
    verified_by TEXT,                         -- مدیر تاییدکننده
    paid_at TEXT,                             -- زمان ثبت پرداخت
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_invoices_user ON invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_number ON invoices(invoice_number);

-- 4. جدول تاریخچه ترجمه‌ها و دوبله‌ها (Translations)
CREATE TABLE IF NOT EXISTS translations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT,
    target_lang_code TEXT NOT NULL,
    target_lang_name TEXT NOT NULL,
    persian_text TEXT,
    translated_text TEXT,
    segments_count INTEGER DEFAULT 0,
    duration_seconds REAL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_translations_user ON translations(user_id);
CREATE INDEX IF NOT EXISTS idx_translations_created ON translations(created_at);

-- 5. جدول آی‌پی‌های مسدودشده ضد اسپم و هانی‌پات (Blocked IPs)
CREATE TABLE IF NOT EXISTS blocked_ips (
    ip TEXT PRIMARY KEY,
    reason TEXT,
    blocked_at TEXT DEFAULT (datetime('now')),
    user_agent TEXT,
    attempts_count INTEGER DEFAULT 1
);

-- 6. جدول لاگ‌های امنیتی (Security Logs)
CREATE TABLE IF NOT EXISTS security_logs (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    ip TEXT NOT NULL,
    details TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_security_logs_created ON security_logs(created_at);

-- درج مدیر پیش‌فرض سیستم (آرش کاویانی)
INSERT OR IGNORE INTO users (id, email, name, role, status, approved_months, expires_at)
VALUES ('usr_admin_arash', 'arash@3niaz.ir', 'Arash', 'admin', 'approved', 999, '2099-12-31T23:59:59.000Z');
