-- Migration: 0001_d1_schema.sql
-- Cloudflare D1 Database: 3niaz (ID: 3e39aa25-c1d3-4fbc-9e0e-d548e218eb7d)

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
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invoice_number TEXT UNIQUE NOT NULL,
    amount INTEGER NOT NULL,
    plan_name TEXT NOT NULL,
    duration_months INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    tracking_code TEXT,
    card_last_digits TEXT,
    description TEXT,
    paid_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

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

CREATE TABLE IF NOT EXISTS blocked_ips (
    ip TEXT PRIMARY KEY,
    reason TEXT,
    blocked_at TEXT DEFAULT (datetime('now')),
    user_agent TEXT,
    attempts_count INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS security_logs (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    ip TEXT NOT NULL,
    details TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO users (id, email, name, role, status, approved_months, expires_at)
VALUES ('usr_admin_arash', 'arash@3niaz.ir', 'Arash', 'admin', 'approved', 999, '2099-12-31T23:59:59.000Z');
