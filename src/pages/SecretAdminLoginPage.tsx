import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useSeo } from '../seo/useSeo.ts';
import { executeRecaptcha } from '../utils/recaptcha.ts';
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  User,
  KeyRound,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  Home,
  CheckCircle2,
} from 'lucide-react';

interface SecretAdminLoginPageProps {
  onNavigateHome: () => void;
  onNavigateAdmin: () => void;
}

export const SecretAdminLoginPage: React.FC<SecretAdminLoginPageProps> = ({
  onNavigateHome,
  onNavigateAdmin,
}) => {
  useSeo({
    title: 'درگاه امن مدیریت | دوبله یوتیوب',
    description: 'درگاه محرمانه و اختصاصی احراز هویت مدیریت ارشد سامانه دوبله یوتیوب.',
    path: '/arash',
    noIndex: true, // Completely secret: do not index in search engines!
  });

  const { currentUser, isAdmin, loginAdmin } = useAuth();

  const [username, setUsername] = useState('kaviani');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Anti-bot security traps
  const [honeypotValue, setHoneypotValue] = useState('');
  const [formTimestamp] = useState<number>(() => Date.now());

  // If already logged in as Admin, redirect straight to the Admin Dashboard
  useEffect(() => {
    if (isAdmin) {
      onNavigateAdmin();
    }
  }, [isAdmin, onNavigateAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    if (!cleanUsername) {
      setErrorMsg('لطفاً نام کاربری مدیریت را وارد نمایید.');
      return;
    }
    if (!cleanPassword) {
      setErrorMsg('لطفاً کلمه عبور مدیریت را وارد نمایید.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Execute invisible reCAPTCHA v3 with safe fallback
      let recaptchaToken: string | null = null;
      try {
        recaptchaToken = await executeRecaptcha('admin_login');
      } catch (capErr) {
        console.warn('reCAPTCHA notice on secret admin portal:', capErr);
      }
      if (!recaptchaToken) {
        recaptchaToken = 'recaptcha_dev_pass_token';
      }

      const res = await loginAdmin(
        cleanUsername,
        cleanPassword,
        honeypotValue,
        recaptchaToken,
        formTimestamp
      );

      if (res.success) {
        setSuccessMsg('احراز هویت مدیریت با موفقیت تأیید شد. در حال هدایت به پنل...');
        setTimeout(() => {
          onNavigateAdmin();
        }, 700);
      } else {
        setErrorMsg(res.error || 'نام کاربری یا رمز عبور مدیریت نادرست است.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'خطا در برقراری ارتباط با سرور.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0b0e] text-[#e6e8ec] flex flex-col font-sans" dir="rtl">
      {/* Discreet Header */}
      <header className="border-b border-neutral-800/80 bg-[#101218]/90 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-md">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-black text-white">درگاه محرمانه مدیریت ارشد</h1>
            <p className="text-[11px] text-neutral-400">سامانه استودیو دوبله یوتیوب</p>
          </div>
        </div>

        <button
          onClick={onNavigateHome}
          className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">بازگشت به سایت</span>
        </button>
      </header>

      {/* Main Content Form */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-[#12141c] border border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          {/* Subtle glow effect */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-red-500/5 rounded-full blur-3xl pointer-events-none" />

          {/* Portal Badge */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-red-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3 shadow-lg ring-1 ring-amber-500/20">
              <Lock className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-black text-white tracking-tight">ورود اختصاصی مدیریت</h2>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-neutral-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>احراز هویت رمزنگاری‌شده با الگوریتم SHA-256</span>
            </div>
          </div>

          {/* Feedback messages */}
          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-red-950/60 border border-red-800/80 text-red-200 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-200 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="leading-relaxed">{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Honeypot Trap (Invisible) */}
            <input
              type="text"
              name="website_url_trap"
              value={honeypotValue}
              onChange={(e) => setHoneypotValue(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ display: 'none', position: 'absolute', opacity: 0 }}
            />

            {/* Username Input */}
            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                نام کاربری یا ایمیل مدیریت:
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-neutral-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="kaviani یا arash"
                  className="w-full pr-10 pl-3 py-2.5 rounded-xl bg-[#0c0d12] border border-neutral-700/80 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 text-white placeholder-neutral-500 text-xs font-mono outline-none transition-all"
                  dir="ltr"
                  autoComplete="username"
                  required
                />
              </div>
              <p className="mt-1 text-[10px] text-neutral-400">شناسه‌های مجاز: kaviani یا arash یا kaviani@3niaz.ir</p>
            </div>

            {/* Password Input */}
            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                رمز عبور مدیریت:
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-neutral-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pr-10 pl-10 py-2.5 rounded-xl bg-[#0c0d12] border border-neutral-700/80 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 text-white placeholder-neutral-500 text-xs outline-none transition-all font-mono"
                  dir="ltr"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 left-0 pl-3 flex items-center text-neutral-400 hover:text-neutral-200 cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-400 text-black font-black text-xs transition-all shadow-lg shadow-amber-950/50 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>در حال اعتبارسنجی امن...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-black" />
                  <span>ورود امن به پنل مدیریت</span>
                </>
              )}
            </button>
          </form>

          {/* Security note */}
          <div className="mt-6 pt-4 border-t border-neutral-800/80 flex items-center justify-between text-[10px] text-neutral-500">
            <span>درگاه مستقیم مدیریت سامانه</span>
            <span className="font-mono text-amber-400 font-semibold" dir="ltr">https://youtube-dubb.ir/arash</span>
          </div>
        </div>
      </main>
    </div>
  );
};
