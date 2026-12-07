import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { openFastGooglePopup, ensureGoogleScriptLoaded } from '../utils/googleAuth.ts';
import { useSeo } from '../seo/useSeo.ts';
import { sanitizeGeneralInput } from '../utils/security.ts';
import {
  LogIn,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  CheckCircle2,
  Loader2,
  Gift,
  CreditCard,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  BookOpen,
  Home,
  Headphones,
} from 'lucide-react';
import { SUBSCRIPTION_PLANS, BANK_INFO } from '../components/SubscriptionDropdown.tsx';
import { executeRecaptcha, loadRecaptchaScript } from '../utils/recaptcha.ts';

interface AuthPageProps {
  onNavigateHome: () => void;
  onNavigateDashboard: () => void;
  onNavigateAdmin: () => void;
  onNavigateGuide: () => void;
  onNavigateSupport?: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onNavigateHome,
  onNavigateDashboard,
  onNavigateAdmin,
  onNavigateGuide,
}) => {
  useSeo({
    title: 'ثبت نام و ورود به سامانه دوبله یوتیوب | youtube-dubb.ir',
    description:
      'صفحه رسمی ثبت نام و ورود یوتیوبرها در سامانه هوشمند دوبله یوتیوب (youtube-dubb.ir). دسترسی به پایگاه داده ابری، دریافت اشتراک، ذخیره پروژه‌ها و افزایش درآمد ارزی یوتیوب.',
    path: '/auth',
    pageType: 'auth',
  });

  const { currentUser, isAdmin, loginUnified, loginWithGoogle, loginWithGoogleOAuth } = useAuth();

  // Mode: 'register' vs 'login'
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');

  // Unified login credentials
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPricingDropdown, setShowPricingDropdown] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);

  // Honeypot anti-bot traps
  const [honeypotTrap, setHoneypotTrap] = useState('');
  const [authSecurityTokenTrap, setAuthSecurityTokenTrap] = useState('');
  const [mountTimestamp] = useState<number>(Date.now());

  // Verified admin state
  const [isIpBlocked, setIsIpBlocked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittingStatus, setSubmittingStatus] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    loadRecaptchaScript().catch(() => {});
    ensureGoogleScriptLoaded().catch(() => {});
  }, []);

  const handleCopyCard = () => {
    navigator.clipboard.writeText(BANK_INFO.cardNumber);
    setCopiedCard(true);
    setTimeout(() => setCopiedCard(false), 2000);
  };

  const handleGoogleLogin = async () => {
    if (isIpBlocked) return;
    setError(null);
    setIsSubmitting(true);
    setSubmittingStatus('در حال باز کردن پنجره امن انتخاب حساب Google...');

    try {
      // 1. Immediately launch Google OAuth modal with 0 prior delay
      const googleUser = await openFastGooglePopup();

      setSubmittingStatus(`در حال تایید و ورود با حساب ${googleUser.email}...`);

      // 2. Authenticate on backend via verified Google token
      const res = await loginWithGoogleOAuth({
        accessToken: googleUser.accessToken,
        credential: googleUser.idToken,
        email: googleUser.email,
        name: googleUser.name || name.trim() || undefined,
        avatar: googleUser.picture,
        promoCode: promoCode.trim() || undefined,
      });

      if (res.success) {
        setSuccessMsg(`ورود موفقیت‌آمیز با حساب گوگل (${googleUser.email})`);
        setTimeout(() => {
          onNavigateDashboard();
        }, 800);
      } else {
        setError(res.error || 'خطا در ثبت حساب گوگل.');
      }
    } catch (popupErr: any) {
      console.warn('Google popup notice:', popupErr);

      // Graceful fallback if user typed an email
      const cleanEmail = identifier.trim();
      if (cleanEmail && cleanEmail.includes('@')) {
        setSubmittingStatus(`در حال ورود مستقیم با آدرس ${cleanEmail}...`);
        try {
          const fallbackRes = await loginWithGoogle(
            cleanEmail,
            name.trim() || undefined,
            promoCode.trim() || undefined
          );
          if (fallbackRes.success) {
            setSuccessMsg(`ورود با حساب (${cleanEmail}) با موفقیت انجام شد.`);
            setTimeout(() => {
              onNavigateDashboard();
            }, 800);
            return;
          }
        } catch {
          // ignore fallback err
        }
      }

      setError(popupErr.message || 'پنجره ورود گوگل بسته شد یا لغو گردید.');
    } finally {
      setIsSubmitting(false);
      setSubmittingStatus('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isIpBlocked) return;
    setError(null);
    setSuccessMsg(null);

    const cleanIdentifier = sanitizeGeneralInput(identifier, 100);
    const cleanPassword = password.trim().slice(0, 64);
    const cleanName = sanitizeGeneralInput(name, 60);
    const cleanPromo = sanitizeGeneralInput(promoCode, 30);

    if (!cleanIdentifier) {
      setError('لطفاً ایمیل یا نام کاربری خود را وارد فرمایید.');
      return;
    }

    setIsSubmitting(true);
    setSubmittingStatus('در حال بررسی امنیتی و ارزیابی رفتار کاربر...');

    let recaptchaToken: string | null = null;
    try {
      recaptchaToken = await executeRecaptcha('auth_page');
    } catch (recaptchaErr) {
      console.warn('reCAPTCHA non-blocking verification error:', recaptchaErr);
    }

    setSubmittingStatus('در حال ورود و همگام‌سازی امن اطلاعات...');

    try {
      const res = await loginUnified(
        cleanIdentifier,
        cleanPassword || undefined,
        cleanName || undefined,
        'email',
        cleanPromo || undefined,
        honeypotTrap,
        recaptchaToken,
        mountTimestamp,
        authSecurityTokenTrap
      );

      if (res.success) {
        if (res.isAdmin) {
          setSuccessMsg('هویت مدیر کل (Arash) تایید شد. انتقال به پنل مدیریت ارشد...');
          setTimeout(() => {
            onNavigateAdmin();
          }, 1200);
        } else {
          setSuccessMsg('با موفقیت وارد حساب کاربری شدید. در حال انتقال به داشبورد...');
          setTimeout(() => {
            onNavigateDashboard();
          }, 1200);
        }
      } else {
        if (res.isBlocked) {
          setIsIpBlocked(true);
          setError('دسترسی شما به دلیل رفتار مشکوک مسدود شد.');
        } else {
          setError(res.error || 'خطا در احراز هویت.');
        }
      }
    } catch {
      setError('خطای سیستمی در برقراری ارتباط با پایگاه داده.');
    } finally {
      setIsSubmitting(false);
      setSubmittingStatus('');
    }
  };

  // If already logged in
  if (currentUser) {
    return (
      <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col font-sans" dir="rtl">
        <header className="border-b border-neutral-800 bg-[#12141a]/95 sticky top-0 z-30 shadow-md">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onNavigateHome}
                className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>استودیو دوبله</span>
              </button>
              <h1 className="text-sm sm:text-base font-black text-white">دوبله یوتیوب | حساب کاربری</h1>
            </div>
            <button
              type="button"
              onClick={onNavigateGuide}
              className="text-xs text-neutral-300 hover:text-white font-bold flex items-center gap-1.5 bg-neutral-800/80 hover:bg-neutral-700/80 px-3 py-1.5 rounded-lg border border-neutral-700 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-red-400" />
              <span>راهنمای استفاده</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-xl w-full mx-auto px-4 py-12 flex items-center justify-center">
          <div className="w-full bg-[#12141c] border border-neutral-800 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-950/60 border border-emerald-800 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white">شما با موفقیت وارد حساب شده‌اید</h2>
              <p className="text-xs text-neutral-400 mt-1">
                حساب کاربری: <span className="font-bold text-neutral-200">{currentUser.name || currentUser.email}</span>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <button
                type="button"
                onClick={isAdmin ? onNavigateAdmin : onNavigateDashboard}
                className="flex-1 py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition-colors cursor-pointer shadow-md"
              >
                {isAdmin ? 'ورود به پنل مدیریت ارشد' : 'ورود به داشبورد کاربری'}
              </button>
              <button
                type="button"
                onClick={onNavigateHome}
                className="py-3 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold text-xs transition-colors cursor-pointer"
              >
                استودیو دوبله
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col font-sans" dir="rtl">
      {/* Top Header */}
      <header className="border-b border-neutral-800 bg-[#12141a]/95 sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateHome}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              title="بازگشت به استودیو دوبله"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">استودیو دوبله</span>
            </button>
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg font-black text-white tracking-tight">دوبله یوتیوب</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-950/70 text-red-400 border border-red-800/70 font-bold" dir="ltr">
                youtube-dubb.ir
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onNavigateGuide}
              className="text-xs text-neutral-300 hover:text-white font-bold flex items-center gap-1.5 bg-neutral-800/80 hover:bg-neutral-700/80 px-3 py-1.5 rounded-lg border border-neutral-700 transition-colors"
              title="مشاهده راهنمای استفاده و پشتیبانی"
            >
              <BookOpen className="w-3.5 h-3.5 text-red-400" />
              <span>راهنمای استفاده</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-8 pb-32 lg:pb-12 space-y-6">
        {/* Auth Card */}
        <section aria-labelledby="auth-heading" className="bg-[#12141c] border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
          {/* Header & Tabs */}
          <div>
            <div className="text-center space-y-1.5 mb-6">
              <h1 id="auth-heading" className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {authMode === 'register' ? 'ثبت‌نام در استودیو دوبله یوتیوب' : 'ورود به حساب کاربری دوبله یوتیوب'}
              </h1>
              <p className="text-xs text-neutral-400">
                جهت ذخیره پروژه‌ها، مدیریت اعتبار ابری و دوبله ویدیوها وارد شوید
              </p>
            </div>

            {/* Segmented Mode Control */}
            <div className="flex items-center p-1 bg-neutral-900 border border-neutral-800 rounded-2xl">
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                ثبت‌نام کاربر جدید
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                ورود به حساب کاربری
              </button>
            </div>
          </div>

          {/* Error & Success Messages */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Quick Google Login */}
          <div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isSubmitting || isIpBlocked}
              className="w-full py-3 px-4 rounded-xl bg-[#1a1d28] hover:bg-[#232738] border border-neutral-700 text-neutral-100 text-xs font-bold flex items-center justify-center gap-2.5 transition-all cursor-pointer shadow-sm disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>ورود سریع و امن با حساب گوگل</span>
            </button>

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-neutral-800" />
              <span className="text-[11px] text-neutral-500 font-medium">یا با مشخصات کاربری</span>
              <div className="flex-1 h-px bg-neutral-800" />
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Invisible Honeypot Anti-Bot Security Traps */}
            <div style={{ display: 'none', position: 'absolute', left: '-9999px' }} aria-hidden="true">
              <input
                type="text"
                name="website_url_honeypot_trap"
                value={honeypotTrap}
                onChange={(e) => setHoneypotTrap(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
              <input
                type="text"
                name="auth_security_token_verification_trap"
                value={authSecurityTokenTrap}
                onChange={(e) => setAuthSecurityTokenTrap(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                  نام و نام خانوادگی (اختیاری)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: علی رضایی"
                    className="w-full bg-neutral-900 border border-neutral-700/80 rounded-xl pr-10 pl-3.5 py-2.5 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                ایمیل یا نام کاربری <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-neutral-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@example.com یا نام کاربری"
                  dir="ltr"
                  className="w-full bg-neutral-900 border border-neutral-700/80 rounded-xl pr-10 pl-3.5 py-2.5 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-red-500 text-left font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                رمز عبور <span className="text-neutral-500 font-normal">(حداقل ۴ کاراکتر)</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-neutral-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  maxLength={64}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="رمز عبور شما"
                  dir="ltr"
                  className="w-full bg-neutral-900 border border-neutral-700/80 rounded-xl pr-10 pl-10 py-2.5 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-red-500 text-left font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                  کد معرف یا تخفیف ویژه (اختیاری)
                </label>
                <div className="relative">
                  <Gift className="w-4 h-4 text-neutral-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={30}
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="کد معرف دوستان یا کد تخفیف"
                    dir="ltr"
                    className="w-full bg-neutral-900 border border-neutral-700/80 rounded-xl pr-10 pl-3.5 py-2.5 text-xs text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-red-500 text-left font-mono uppercase"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isIpBlocked}
              className="w-full py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all cursor-pointer shadow-lg shadow-red-950/60 flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{submittingStatus || 'در حال انجام عملیات...'}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>{authMode === 'register' ? 'تکمیل ثبت‌نام و ساخت حساب' : 'ورود به حساب کاربری'}</span>
                </>
              )}
            </button>
          </form>

          {/* Pricing & Subscription Information Toggle */}
          <div className="pt-2 border-t border-neutral-800">
            <button
              type="button"
              onClick={() => setShowPricingDropdown(!showPricingDropdown)}
              className="w-full flex items-center justify-between text-xs text-neutral-400 hover:text-neutral-200 transition-colors py-2 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-red-400" />
                <span className="font-semibold">تعرفه‌ها و شماره کارت واریز اشتراک</span>
              </div>
              {showPricingDropdown ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showPricingDropdown && (
              <div className="mt-3 space-y-3 p-4 rounded-2xl bg-neutral-900/90 border border-neutral-800 text-xs animate-in fade-in duration-150">
                <div className="space-y-2">
                  <div className="font-bold text-neutral-200">پلن‌های اشتراک ماهانه دوبله یوتیوب:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    {SUBSCRIPTION_PLANS.map((plan) => (
                      <div key={plan.id} className="p-2.5 rounded-xl bg-neutral-800/60 border border-neutral-700/60">
                        <div className="font-bold text-white flex items-center justify-between">
                          <span>{plan.title}</span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-800/60">{plan.tag}</span>
                        </div>
                        <div className="text-red-400 font-mono mt-0.5">{plan.price}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#181d28] via-[#10131c] to-[#0a0c12] border border-amber-500/30">
                  <div className="flex items-center justify-between text-[11px] mb-2 pb-1.5 border-b border-neutral-800">
                    <span className="text-amber-300 font-bold">{BANK_INFO.bankName}</span>
                    <span className="text-[10px] text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/40">
                      {BANK_INFO.directionGuide}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-neutral-400">شماره کارت جهت واریز اشتراک:</div>
                      <div className="font-mono text-xs sm:text-sm font-bold text-neutral-100 tracking-wider mt-0.5 inline-flex items-center gap-1.5" dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>
                        <span className="text-amber-300 font-bold">6274</span>
                        <span className="text-neutral-500">-</span>
                        <span>1211</span>
                        <span className="text-neutral-500">-</span>
                        <span>9776</span>
                        <span className="text-neutral-500">-</span>
                        <span className="text-amber-300 font-bold">9490</span>
                      </div>
                      <div className="text-[10px] text-neutral-400 mt-1 flex items-center gap-2">
                        <span>به‌نام {BANK_INFO.holder}</span>
                        <span className="text-neutral-500 font-mono" dir="ltr">{BANK_INFO.persianDigits}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCard}
                      className="p-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors cursor-pointer shrink-0 border border-neutral-700"
                      title="کپی شماره کارت ۱۶ رقمی"
                    >
                      {copiedCard ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Quick Links */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-neutral-400">
          <button
            type="button"
            onClick={onNavigateHome}
            className="hover:text-red-400 transition-colors cursor-pointer"
          >
            ← استودیو دوبله
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={onNavigateGuide}
            className="hover:text-red-400 transition-colors cursor-pointer"
          >
            راهنمای جامع یوتیوب و رفع اشکال
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-800 bg-[#13151c] py-6 pb-24 lg:pb-6 text-xs text-neutral-400">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
          <div>
            <p className="font-medium text-neutral-200">
              © {new Date().getFullYear()} <strong>دوبله یوتیوب</strong> (<span dir="ltr">youtube-dubb.ir</span>) — استودیو تخصصی دوبله هوشمند یوتیوب.
            </p>
            <p className="text-neutral-500 mt-0.5">
              احراز هویت و ذخیره‌سازی ابری پروژه‌ها در پایگاه داده مستقل
            </p>
          </div>
          <div className="text-neutral-500 text-xs">
            طراحی تخصصی از <a href="https://sorena-it.ir" target="_blank" rel="noopener noreferrer" className="text-neutral-400 hover:text-red-400 font-semibold underline underline-offset-4">Sorena-IT</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
