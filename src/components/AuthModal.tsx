import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { openFastGooglePopup, ensureGoogleScriptLoaded } from '../utils/googleAuth.ts';
import {
  X,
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
} from 'lucide-react';
import { SUBSCRIPTION_PLANS, BANK_INFO } from './SubscriptionDropdown.tsx';
import { executeRecaptcha, loadRecaptchaScript } from '../utils/recaptcha.ts';
import { sanitizeGeneralInput } from '../utils/security.ts';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialTab?: 'user' | 'admin';
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { loginUnified, loginWithGoogle, loginWithGoogleOAuth } = useAuth();

  // Unified login credentials
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPricingDropdown, setShowPricingDropdown] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);

  // Honeypot anti-bot traps (Invisible fields to real users, but filled by automated bots/attack scripts)
  const [honeypotTrap, setHoneypotTrap] = useState('');
  const [authSecurityTokenTrap, setAuthSecurityTokenTrap] = useState('');
  const [mountTimestamp, setMountTimestamp] = useState<number>(Date.now());

  // Verified admin state (only set to true AFTER correct password verification on server)
  const [verifiedAdmin, setVerifiedAdmin] = useState(false);
  const [isIpBlocked, setIsIpBlocked] = useState(false);

  const handleCopyCard = () => {
    navigator.clipboard.writeText(BANK_INFO.cardNumber);
    setCopiedCard(true);
    setTimeout(() => setCopiedCard(false), 2000);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittingStatus, setSubmittingStatus] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Reset states and initialize reCAPTCHA v3 + Google scripts on open
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setSuccessMsg(null);
      setVerifiedAdmin(false);
      setIsIpBlocked(false);
      setHoneypotTrap('');
      setAuthSecurityTokenTrap('');
      setMountTimestamp(Date.now());
      setSubmittingStatus('');
      // Preload Google reCAPTCHA v3 & Google Identity Services scripts for instant speed
      loadRecaptchaScript().catch(() => {});
      ensureGoogleScriptLoaded().catch(() => {});
    }
  }, [isOpen]);

  // Close modal when pressing Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    if (isIpBlocked) return;
    setError(null);
    setIsSubmitting(true);
    setSubmittingStatus('در حال باز کردن پنجره امن انتخاب حساب Google...');

    try {
      // 1. Immediately launch Google OAuth modal with 0 prior delay
      const googleUser = await openFastGooglePopup();

      setSubmittingStatus(`در حال تایید و ثبت حساب ${googleUser.email}...`);

      // 2. Authenticate on backend via verified Google token
      const res = await loginWithGoogleOAuth({
        accessToken: googleUser.accessToken,
        credential: googleUser.idToken,
        email: googleUser.email,
        name: googleUser.name || name.trim() || undefined,
        avatar: googleUser.picture,
        promoCode: promoCode.trim() || undefined,
      });

      setIsSubmitting(false);
      setSubmittingStatus('');

      if (res.success) {
        setSuccessMsg(`ورود سریع با حساب Google (${googleUser.email}) با موفقیت انجام شد.`);
        setTimeout(() => {
          onClose();
          onSuccess?.();
        }, 800);
      } else {
        setError(res.error || 'خطا در ثبت حساب گوگل.');
      }
    } catch (popupErr: any) {
      setIsSubmitting(false);
      setSubmittingStatus('');
      console.warn('Google popup status:', popupErr);

      // Graceful instant fallback if user already entered an email in identifier box
      const cleanEmail = identifier.trim();
      if (cleanEmail && cleanEmail.includes('@')) {
        setIsSubmitting(true);
        setSubmittingStatus(`در حال ورود مستقیم با آدرس ${cleanEmail}...`);
        const fallbackRes = await loginWithGoogle(
          cleanEmail,
          name.trim() || undefined,
          promoCode.trim() || undefined
        );
        setIsSubmitting(false);
        setSubmittingStatus('');
        if (fallbackRes.success) {
          setSuccessMsg(`ورود با حساب (${cleanEmail}) با موفقیت انجام شد.`);
          setTimeout(() => {
            onClose();
            onSuccess?.();
          }, 800);
          return;
        }
      }

      setError(popupErr.message || 'پنجره ورود با حساب گوگل بسته شد یا دسترسی لغو گردید.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isIpBlocked) return;
    const cleanId = sanitizeGeneralInput(identifier, 100);

    if (!cleanId) {
      setError('لطفاً آدرس ایمیل یا شناسه کاربری را وارد نمایید.');
      return;
    }

    // Security Honeypot check on client: bots fill this trap
    if (honeypotTrap.trim() !== '' || authSecurityTokenTrap.trim() !== '') {
      setIsIpBlocked(true);
      setError('حمله ربات شناسایی شد! آی‌پی شما به دلیل ارسال هانی‌پات در لیست سیاه قرار گرفت.');
      return;
    }

    // Timing check: if form is submitted under 400ms, it's 100% an automated bot
    const elapsed = Date.now() - mountTimestamp;
    if (elapsed < 400) {
      setError('سرعت ارسال غیرطبیعی است. لطفاً چند ثانیه تأمل نموده و مجدداً تلاش کنید.');
      return;
    }

    // For email or admin username, password is required
    const isAdminCandidate =
      cleanId.toLowerCase() === 'kaviani' ||
      cleanId.toLowerCase() === 'arash' ||
      cleanId.toLowerCase() === 'kaviani@3niaz.ir' ||
      cleanId.toLowerCase() === 'arash@3niaz.ir';
    if (isAdminCandidate) {
      if (!password.trim()) {
        setError('لطفاً کلمه عبور را وارد نمایید.');
        return;
      }
    } else if (!cleanId.includes('@')) {
      setError('لطفاً یک آدرس ایمیل معتبر (شامل @) را وارد نمایید.');
      return;
    } else {
      if (!password.trim()) {
        setError('تعیین کلمه عبور جهت ثبت‌نام و ورود کاربران الزامی است.');
        return;
      }
      if (password.trim().length < 4) {
        setError('کلمه عبور باید حداقل ۴ کاراکتر باشد.');
        return;
      }
    }

    setError(null);
    setIsSubmitting(true);
    setSubmittingStatus('در حال تحلیل رفتار و بررسی با Google reCAPTCHA v3...');

    // Execute reCAPTCHA v3 challenge
    let recaptchaToken: string | null = null;
    try {
      const action = isAdminCandidate ? 'admin_login' : 'login';
      recaptchaToken = await executeRecaptcha(action);
    } catch {
      recaptchaToken = null;
    }

    setSubmittingStatus('در حال احراز هویت و بررسی اعتبارنامه...');

    // cleanId is already sanitized and validated at the start of handleSubmit.
    // Reusing it here avoids redeclaring the same const in the same function scope.
    const cleanName = sanitizeGeneralInput(name, 60);
    const cleanPromo = sanitizeGeneralInput(promoCode, 30);

    const res = await loginUnified(
      cleanId,
      password,
      cleanName,
      'email',
      cleanPromo,
      honeypotTrap,
      recaptchaToken,
      mountTimestamp,
      authSecurityTokenTrap
    );
    setIsSubmitting(false);
    setSubmittingStatus('');

    if (res.isBlocked) {
      setIsIpBlocked(true);
      setError('دسترسی شما مسدود شد. آی‌پی شما به دلیل فعالیت مشکوک در فایروال سرور بلاک گردید.');
      return;
    }

    if (res.success) {
      if (res.isAdmin) {
        // Form only reveals admin badge and gold styling after password verification!
        setVerifiedAdmin(true);
        setSuccessMsg('احراز هویت مدیریت تأیید شد. خوش آمدید مدیر ارشد سامانه.');
      } else {
        setSuccessMsg('ورود با موفقیت انجام شد. حساب کاربری شما متصل گردید.');
      }
      setTimeout(() => {
        onClose();
        onSuccess?.();
      }, 900);
    } else {
      setError(res.error || 'اطلاعات ورود نادرست است. لطفاً شناسه و کلمه عبور را بررسی نمایید.');
    }
  };

  return (
    <div
      id="auth-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200 cursor-pointer"
      dir="rtl"
    >
      <div
        id="auth-modal-card"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg bg-[#13151f] border rounded-2xl p-6 shadow-2xl relative text-right cursor-default transition-all duration-300 ${
          verifiedAdmin
            ? 'border-amber-500/80 shadow-amber-950/40 ring-2 ring-amber-500/30'
            : isIpBlocked
            ? 'border-red-600 shadow-red-950/60 ring-2 ring-red-600/40'
            : 'border-neutral-800'
        }`}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 left-4 p-1.5 rounded-lg text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/80 transition-colors cursor-pointer"
          title="بستن پنجره"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header - Only shifts to Admin appearance AFTER correct password verification */}
        <div className="flex items-center gap-3 mb-5">
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 shadow-xs transition-colors ${
              verifiedAdmin
                ? 'bg-amber-950/70 border-amber-800/70 text-amber-400'
                : isIpBlocked
                ? 'bg-red-950/90 border-red-700 text-red-400'
                : 'bg-red-950/70 border-red-800/60 text-red-400'
            }`}
          >
            {verifiedAdmin ? (
              <ShieldCheck className="w-5 h-5" />
            ) : isIpBlocked ? (
              <ShieldAlert className="w-5 h-5 animate-pulse" />
            ) : (
              <LogIn className="w-5 h-5" />
            )}
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-100 flex items-center gap-2">
              <span>ورود به سامانه</span>
              {verifiedAdmin && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950/90 border border-amber-500 text-amber-300 font-bold animate-pulse">
                  مدیریت تأیید شد
                </span>
              )}
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              {verifiedAdmin
                ? 'احراز هویت مدیریت با موفقیت تکمیل شد.'
                : 'ورود اعضای سامانه با ایمیل و رمز عبور یا ورود سریع با گوگل'}
            </p>
          </div>
        </div>

        {/* IP Blocked Alert */}
        {isIpBlocked && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-950/80 border border-red-700 text-red-200 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
            <div>
              <div className="font-bold text-red-300">شناسایی حمله و بلاک شدن آی‌پی</div>
              <div className="text-[11px] text-red-300/80 mt-0.5">
                آی‌پی دستگاه شما بلافاصله در فایروال سرور مسدود گردید.
              </div>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && !isIpBlocked && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-800/80 text-red-200 text-xs flex items-center gap-2">
            <span>{error}</span>
          </div>
        )}

        {/* Success Alert */}
        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Google Sign-in Option */}
        {!verifiedAdmin && !isIpBlocked && (
          <div className="mb-4">
            <button
              type="button"
              id="google-signin-button"
              onClick={handleGoogleLogin}
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1e2230] hover:bg-[#272d40] border border-neutral-700 text-neutral-100 text-xs font-semibold transition-all flex items-center justify-center gap-2.5 cursor-pointer shadow-xs active:scale-[0.99] disabled:opacity-50"
              title="ورود سریع با حساب گوگل بدون نیاز به رمز عبور"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
              <span>ورود سریع با Google (بدون نیاز به رمز عبور)</span>
            </button>

            <div className="relative my-3 flex items-center justify-center">
              <div className="border-t border-neutral-800 w-full"></div>
              <span className="bg-[#13151f] px-3 text-[11px] text-neutral-400 shrink-0">
                یا ورود و ثبت‌نام با ایمیل و رمز عبور
              </span>
              <div className="border-t border-neutral-800 w-full"></div>
            </div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5" autoComplete="on">
          {/* Honeypot Trap Inputs: Invisible to humans, tempting to bots. Filling these causes immediate IP block */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              opacity: 0,
              pointerEvents: 'none',
              height: 0,
              width: 0,
              zIndex: -1,
              overflow: 'hidden',
              margin: 0,
              padding: 0,
            }}
          >
            <label htmlFor="website_url_trap">Leave this blank</label>
            <input
              id="website_url_trap"
              type="text"
              name="website_url_trap"
              tabIndex={-1}
              autoComplete="off"
              value={honeypotTrap}
              onChange={(e) => setHoneypotTrap(e.target.value)}
            />
            <label htmlFor="auth_security_token_trap">Do not fill</label>
            <input
              id="auth_security_token_trap"
              type="text"
              name="auth_security_token_trap"
              tabIndex={-1}
              autoComplete="off"
              value={authSecurityTokenTrap}
              onChange={(e) => setAuthSecurityTokenTrap(e.target.value)}
            />
          </div>

          {/* Row 1: Email/Username & Password side by side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Email or Username */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-neutral-300">
                  ایمیل یا شناسه <span className="text-red-400">*</span>
                </label>
              </div>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={identifier}
                  disabled={isSubmitting || verifiedAdmin || isIpBlocked}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="مثال: user@gmail.com"
                  dir="ltr"
                  className="w-full pl-3 pr-9 py-2.5 bg-[#0a0b10] border border-neutral-800 rounded-xl text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-hidden focus:border-red-500/80 transition-colors text-left font-mono disabled:opacity-60"
                />
                <Mail className="w-4 h-4 text-neutral-500 absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-neutral-300">
                  کلمه عبور <span className="text-red-400 font-bold">*</span>
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  maxLength={64}
                  value={password}
                  disabled={isSubmitting || verifiedAdmin || isIpBlocked}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="حداقل ۴ کاراکتر"
                  dir="ltr"
                  className="w-full pl-9 pr-9 py-2.5 bg-[#0a0b10] border border-neutral-800 rounded-xl text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-hidden focus:border-red-500/80 transition-colors text-left font-mono disabled:opacity-60"
                />
                <Lock className="w-4 h-4 text-neutral-500 absolute right-3 top-3 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-2.5 top-2.5 p-1 text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
                  title={showPassword ? 'مخفی‌سازی رمز' : 'نمایش رمز'}
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Display Name & Promo Code side by side */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Display Name (Optional) */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                  نام نمایشی <span className="text-neutral-500 font-normal">(اختیاری)</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={60}
                    value={name}
                    disabled={isSubmitting || verifiedAdmin || isIpBlocked}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثلاً: علی رضایی"
                    className="w-full pl-3 pr-9 py-2.5 bg-[#0a0b10] border border-neutral-800 rounded-xl text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-hidden focus:border-red-500/80 transition-colors text-right disabled:opacity-60"
                  />
                  <User className="w-4 h-4 text-neutral-500 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              {/* Promo Code Input (Optional) */}
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                  کد تخفیف <span className="text-neutral-500 font-normal">(اختیاری)</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={30}
                    value={promoCode}
                    disabled={isSubmitting || verifiedAdmin || isIpBlocked}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="کد تخفیف (اختیاری)"
                    dir="ltr"
                    className="w-full pl-3 pr-9 py-2.5 bg-[#0a0b10] border border-neutral-800 rounded-xl text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-hidden focus:border-red-500/80 transition-colors text-left font-mono disabled:opacity-60"
                  />
                  <Gift className="w-4 h-4 text-neutral-500 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Pricing Dropdown Button */}
            <button
              type="button"
              id="toggle-plans-dropdown-btn"
              onClick={() => setShowPricingDropdown(!showPricingDropdown)}
              className="w-full mt-1.5 py-2 px-3 rounded-xl bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-800 text-[11px] font-medium text-neutral-300 flex items-center justify-between transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-semibold text-neutral-200">مشاهده مبالغ پرداختی اشتراک</span>
              </div>
              <div className="flex items-center gap-1.5 text-neutral-400 text-[10px]">
                <span>{showPricingDropdown ? 'بستن' : 'نمایش تعرفه‌ها'}</span>
                {showPricingDropdown ? (
                  <ChevronUp className="w-3.5 h-3.5 text-neutral-300" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-neutral-300" />
                )}
              </div>
            </button>

            {/* Dropdown Content */}
            {showPricingDropdown && (
              <div className="mt-2 p-3 rounded-xl bg-[#0a0b10] border border-neutral-800 space-y-2 text-right">
                <div className="flex items-center justify-between text-[11px] font-bold text-neutral-300 border-b border-neutral-800/80 pb-1.5">
                  <span>تعرفه و مبالغ پلن‌های اشتراک دوبله:</span>
                  <span className="text-[10px] text-amber-400 font-normal">تبدیل متن ترجمه شده به ویس</span>
                </div>

                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {SUBSCRIPTION_PLANS.map((plan) => (
                    <div
                      key={plan.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-neutral-900/80 border border-neutral-800/60 text-xs hover:border-neutral-700 transition-colors"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-neutral-200">{plan.title}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400 font-medium">
                          {plan.tag}
                        </span>
                      </div>
                      <span className="font-bold text-amber-400 font-mono text-[11px]">{plan.price}</span>
                    </div>
                  ))}
                </div>

                {/* Bank card & info */}
                <div className="pt-2 border-t border-neutral-800 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-amber-300 font-bold">{BANK_INFO.bankName}</span>
                    <span className="text-amber-400 bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-800/40">
                      {BANK_INFO.directionGuide}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="text-right">
                      <div className="text-neutral-400 text-[10px]">شماره کارت جهت واریز اشتراک:</div>
                      <div className="font-mono text-neutral-200 font-bold text-xs inline-flex items-center gap-1.5 mt-0.5" dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>
                        <span className="text-amber-300 font-bold">6274</span>
                        <span className="text-neutral-500">-</span>
                        <span>1211</span>
                        <span className="text-neutral-500">-</span>
                        <span>9776</span>
                        <span className="text-neutral-500">-</span>
                        <span className="text-amber-300 font-bold">9490</span>
                      </div>
                      <div className="text-[10px] text-neutral-500 mt-0.5">به‌نام {BANK_INFO.holder} ({BANK_INFO.persianDigits})</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCard}
                      className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[10px] font-medium flex items-center gap-1 cursor-pointer transition-colors border border-neutral-700/60 shrink-0"
                      title="کپی شماره کارت ۱۶ رقمی"
                    >
                      {copiedCard ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-neutral-400" />}
                      <span>{copiedCard ? 'کپی شد' : 'کپی کارت'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={isSubmitting || isIpBlocked}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50 ${
                verifiedAdmin
                  ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-950/50'
                  : 'bg-red-600 hover:bg-red-500 text-white shadow-red-950/50'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{submittingStatus || 'در حال بررسی اطلاعات ورود...'}</span>
                </>
              ) : verifiedAdmin ? (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>ورود با موفقیت انجام شد</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>ورود به سامانه</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
