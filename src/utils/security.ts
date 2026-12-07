/**
 * Client-Side Input Security & Anti-Code-Injection Engine
 * Provides multi-layer defense against XSS, HTML injection, JavaScript execution,
 * template injection, and malicious payload attacks across all frontend inputs.
 */

// Patterns indicating potential script or code injection attempts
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
  /setTimeout\s*\(\s*["']/gi,
  /setInterval\s*\(\s*["']/gi,
  /\b(exec|spawn|fork)\s*\(/gi,
  /<\?php/gi,
  /<%.*?%>/gi,
];

// Dangerous invisible unicode controls (bidi overrides, null bytes, zero-width joiner exploits)
const DANGEROUS_UNICODE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/**
 * Detects whether an input string contains malicious code or script injection attempts.
 */
export function detectMaliciousCode(input: string | undefined | null): {
  hasCode: boolean;
  detectedPattern?: string;
} {
  if (!input || typeof input !== 'string') {
    return { hasCode: false };
  }

  for (const pattern of MALICIOUS_PATTERNS) {
    if (pattern.test(input)) {
      return {
        hasCode: true,
        detectedPattern: pattern.source.slice(0, 30),
      };
    }
  }

  // Check for raw HTML tags
  if (/<[a-z][\s\S]*>/i.test(input)) {
    return {
      hasCode: true,
      detectedPattern: 'html_tag',
    };
  }

  return { hasCode: false };
}

/**
 * Specifically cleans and sanitizes translation correction fields,
 * subtitle segments, and dialogue cues.
 *
 * Guarantees:
 * 1. Zero executable code, HTML tags, or script handlers can pass through.
 * 2. Natural spoken speech, punctuation (., !? «» "" ()), line breaks,
 *    and foreign language characters remain intact for high-quality dubbing.
 * 3. Enforces strict maximum length to prevent browser memory exhaustion.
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
 * General strict sanitizer for normal inputs:
 * Names, emails, passwords, promo codes, card numbers, tracking IDs, notes.
 */
export function sanitizeGeneralInput(
  input: string | undefined | null,
  maxLength: number = 250
): string {
  if (!input || typeof input !== 'string') return '';

  return input
    .replace(DANGEROUS_UNICODE, '')
    .replace(/[<>'"`;\\]/g, '') // Strip dangerous code delimiters
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * HTML entity escaper for safe DOM or text display
 */
export function escapeHtml(str: string): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
