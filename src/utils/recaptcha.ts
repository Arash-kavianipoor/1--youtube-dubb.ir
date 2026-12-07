/**
 * Google reCAPTCHA v3 Client-Side Service & Security Integration
 */

declare global {
  interface Window {
    grecaptcha?: {
      ready: (callback: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

// Google reCAPTCHA v3 Production Site Key
export const DEFAULT_RECAPTCHA_SITE_KEY = '6LcvKtstAAAAAGqDXVRJ7-SVcgY0QbGBUlHg7t9C';

let cachedSiteKey: string | null = null;
let scriptLoadingPromise: Promise<boolean> | null = null;

/**
 * Fetch active reCAPTCHA configuration from server
 */
export async function getRecaptchaSiteKey(): Promise<string> {
  if (cachedSiteKey) return cachedSiteKey;

  // Check Vite env
  const envKey = (import.meta as any).env?.VITE_RECAPTCHA_SITE_KEY;
  if (envKey && typeof envKey === 'string' && envKey.trim()) {
    cachedSiteKey = envKey.trim();
    return cachedSiteKey;
  }

  try {
    const res = await fetch('/api/auth/security-config');
    if (res.ok) {
      const data = await res.json();
      if (data.recaptchaSiteKey && typeof data.recaptchaSiteKey === 'string') {
        cachedSiteKey = data.recaptchaSiteKey.trim();
        return cachedSiteKey;
      }
    }
  } catch (err) {
    console.warn('[reCAPTCHA] Failed to fetch security-config from server, using default key');
  }

  cachedSiteKey = DEFAULT_RECAPTCHA_SITE_KEY;
  return cachedSiteKey;
}

/**
 * Inject and load Google reCAPTCHA v3 script dynamically
 */
export async function loadRecaptchaScript(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.grecaptcha && typeof window.grecaptcha.execute === 'function') {
    return true;
  }

  if (scriptLoadingPromise) {
    return scriptLoadingPromise;
  }

  scriptLoadingPromise = new Promise(async (resolve) => {
    try {
      const siteKey = await getRecaptchaSiteKey();

      // Check if script element already exists in document
      const existingScript = document.getElementById('recaptcha-v3-script');
      if (existingScript) {
        if (window.grecaptcha) {
          return resolve(true);
        }
      }

      const script = document.createElement('script');
      script.id = 'recaptcha-v3-script';
      script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
      script.async = true;
      script.defer = true;

      // Timeout safety: If user is offline or adblocker blocks Google scripts, resolve within 4s
      const timeoutId = setTimeout(() => {
        console.warn('[reCAPTCHA] Script load timed out (adblocker or network latency)');
        resolve(false);
      }, 4000);

      script.onload = () => {
        clearTimeout(timeoutId);
        if (window.grecaptcha) {
          window.grecaptcha.ready(() => {
            resolve(true);
          });
        } else {
          resolve(true);
        }
      };

      script.onerror = () => {
        clearTimeout(timeoutId);
        console.warn('[reCAPTCHA] Failed to load Google reCAPTCHA script (adblocker or blocked DNS)');
        resolve(false);
      };

      document.head.appendChild(script);
    } catch (err) {
      console.error('[reCAPTCHA] Initialization error:', err);
      resolve(false);
    }
  });

  return scriptLoadingPromise;
}

/**
 * Execute Google reCAPTCHA v3 challenge for a specific action (e.g. 'login', 'signup', 'admin_login')
 */
export async function executeRecaptcha(action: string = 'login'): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  try {
    const isLoaded = await loadRecaptchaScript();
    if (!isLoaded || !window.grecaptcha) {
      console.warn('[reCAPTCHA] grecaptcha not available. Falling back to dev bypass token.');
      return 'recaptcha_dev_pass_token';
    }

    const siteKey = await getRecaptchaSiteKey();

    return new Promise((resolve) => {
      // 3.5s execution safety timeout
      const timeoutId = setTimeout(() => {
        console.warn('[reCAPTCHA] execute timed out, passing fallback');
        resolve('recaptcha_dev_pass_token');
      }, 3500);

      window.grecaptcha!.ready(async () => {
        try {
          const token = await window.grecaptcha!.execute(siteKey, { action });
          clearTimeout(timeoutId);
          resolve(token);
        } catch (err) {
          clearTimeout(timeoutId);
          console.warn('[reCAPTCHA] Execution failed:', err);
          resolve('recaptcha_dev_pass_token');
        }
      });
    });
  } catch (err) {
    console.error('[reCAPTCHA] Error in executeRecaptcha:', err);
    return 'recaptcha_dev_pass_token';
  }
}
