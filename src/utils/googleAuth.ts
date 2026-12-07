/**
 * Google OAuth 2.0 & Google Identity Services (GIS) Client
 * Client ID: 602802916696-0nfs4u0isialn7ogn0guspr0i84orv9b.apps.googleusercontent.com
 */

export const GOOGLE_CLIENT_ID =
  (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID ||
  '602802916696-0nfs4u0isialn7ogn0guspr0i84orv9b.apps.googleusercontent.com';

declare global {
  interface Window {
    google?: any;
    gapi?: any;
  }
}

export interface GoogleUserInfo {
  email: string;
  name?: string;
  picture?: string;
  sub?: string;
  accessToken?: string;
  idToken?: string;
}

/**
 * Ensures Google Identity Services script is loaded immediately.
 */
export function ensureGoogleScriptLoaded(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.google?.accounts?.oauth2 || window.google?.accounts?.id) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const existing = document.querySelector('script[src*="accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      setTimeout(() => {
        resolve(!!(window.google?.accounts?.oauth2 || window.google?.accounts?.id));
      }, 500);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

/**
 * Initializes Google OAuth One-Tap prompt when applicable.
 */
export function initGoogleOneTap(onSuccess: (user: GoogleUserInfo) => void) {
  if (typeof window === 'undefined' || !window.google?.accounts?.id) return;
  try {
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response: any) => {
        if (!response.credential) return;
        try {
          const base64Url = response.credential.split('.')[1];
          const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
          const jsonPayload = decodeURIComponent(
            atob(base64)
              .split('')
              .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
              .join('')
          );
          const payload = JSON.parse(jsonPayload);
          onSuccess({
            email: payload.email,
            name: payload.name,
            picture: payload.picture,
            sub: payload.sub,
            idToken: response.credential,
          });
        } catch {
          onSuccess({
            email: '',
            idToken: response.credential,
          });
        }
      },
      auto_select: false,
      cancel_on_tap_outside: true,
    });
  } catch (err) {
    console.warn('Google One-Tap notice:', err);
  }
}

/**
 * Opens Google Sign-In popup with maximum speed.
 * Triggers Google's OAuth2 token client directly on user gesture,
 * completely avoiding browser popup blockers and network lag.
 */
export async function openFastGooglePopup(): Promise<GoogleUserInfo> {
  const isLoaded = await ensureGoogleScriptLoaded();
  if (!isLoaded || !window.google?.accounts) {
    throw new Error('اسکریپت ورود گوگل در مرورگر بارگذاری نشد. لطفاً ارتباط اینترنت خود را بررسی نمایید.');
  }

  return new Promise((resolve, reject) => {
    try {
      if (window.google?.accounts?.oauth2) {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: 'openid email profile',
          callback: async (tokenResponse: any) => {
            if (tokenResponse.error) {
              if (tokenResponse.error === 'popup_closed_by_user') {
                reject(new Error('پنجره ورود گوگل توسط کاربر بسته شد. برای ورود آسان‌تر می‌توانید ایمیل خود را در کادر بنویسید.'));
              } else if (tokenResponse.error === 'popup_blocked_by_browser') {
                reject(new Error('پنجره ورود گوگل توسط مسدودکننده پاپ‌آپ مرورگر مسدود شد. لطفاً پاپ‌آپ را مجاز کنید یا ایمیل خود را در کادر وارد نمایید.'));
              } else if (tokenResponse.error === 'access_denied') {
                reject(new Error('دسترسی به حساب گوگل تایید نشد.'));
              } else if (tokenResponse.error === 'origin_mismatch' || tokenResponse.error === 'idpiframe_initialization_failed') {
                reject(new Error('دامنه سایت در پنل Google Cloud Console در بخش Authorized JavaScript origins ثبت نشده است.'));
              } else {
                reject(new Error(`خطای ورود گوگل (${tokenResponse.error}): ${tokenResponse.error_description || 'ارتباط با سرور گوگل برقرار نشد.'}`));
              }
              return;
            }

            try {
              // Immediately fetch profile using access_token
              const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
              });
              if (!profileRes.ok) {
                throw new Error('خطا در دریافت پروفایل از سرور گوگل');
              }
              const profile = await profileRes.json();
              resolve({
                email: profile.email,
                name: profile.name,
                picture: profile.picture,
                sub: profile.sub,
                accessToken: tokenResponse.access_token,
              });
            } catch (fetchErr: any) {
              reject(new Error(fetchErr.message || 'خطا در واکشی مشخصات حساب گوگل'));
            }
          },
          error_callback: (err: any) => {
            reject(new Error(err.message || 'خطا در راه‌اندازی پنجره گوگل'));
          },
        });

        // Trigger Google Account Picker popup immediately
        client.requestAccessToken({ prompt: 'select_account' });
      } else {
        reject(new Error('ماژول احراز هویت گوگل در دسترس نیست.'));
      }
    } catch (err: any) {
      reject(new Error(err.message || 'خطا در باز کردن مودال گوگل'));
    }
  });
}
