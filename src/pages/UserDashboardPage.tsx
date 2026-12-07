import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useSeo } from '../seo/useSeo.ts';
import { SUBSCRIPTION_PLANS, BANK_INFO } from '../components/SubscriptionDropdown.tsx';
import {
  User,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar,
  CreditCard,
  KeyRound,
  FileText,
  Copy,
  Check,
  LogOut,
  Sparkles,
  Send,
  Database,
  Receipt,
  ArrowRight,
  Layers,
  ChevronLeft,
  RefreshCw,
  Home,
  ExternalLink,
  Cloud,
} from 'lucide-react';

interface UserDashboardPageProps {
  onNavigateHome: () => void;
  onNavigateDubbing: () => void;
  onNavigateAdmin?: () => void;
  onNavigateHistory?: () => void;
  onNavigateGuide?: () => void;
  onRequestLogin?: () => void;
}

export const UserDashboardPage: React.FC<UserDashboardPageProps> = ({
  onNavigateHome,
  onNavigateDubbing,
  onNavigateAdmin,
  onNavigateHistory,
  onNavigateGuide,
  onRequestLogin,
}) => {
  useSeo({
    title: 'داشبورد کاربری و مدیریت اشتراک | دوبله یوتیوب (youtube-dubb.ir)',
    description: 'مدیریت جامع اشتراک دوبله هوشمند یوتیوب، ثبت و پیگیری فاکتورهای پرداخت، وضعیت اسلات‌های ۶گانه کلیدهای API و اعتبار در سامانه ابری اختصاصی.',
    path: '/dashboard',
    pageType: 'dashboard',
  });

  const {
    currentUser,
    isLoading,
    isAdmin,
    savedApiKeys,
    translations,
    invoices,
    submitInvoice,
    refreshInvoices,
    applyPromoCode,
    updateProfile,
    logout,
    d1Config,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'subscription' | 'invoices' | 'keys' | 'settings'>('subscription');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);

  // Settings form states
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Promo code states
  const [promoInput, setPromoInput] = useState('');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [promoMsg, setPromoMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Register invoice states
  const [selectedPlanId, setSelectedPlanId] = useState('1m');
  const [trackingCode, setTrackingCode] = useState('');
  const [cardDigits, setCardDigits] = useState('');
  const [invoiceDesc, setInvoiceDesc] = useState('');
  const [isSubmittingInv, setIsSubmittingInv] = useState(false);
  const [invFeedback, setInvFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (currentUser) {
      setNewName(currentUser.name || '');
      refreshInvoices();
    }
  }, [currentUser]);

  const handleCopyEmail = () => {
    if (!currentUser) return;
    navigator.clipboard.writeText(currentUser.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyCard = () => {
    navigator.clipboard.writeText(BANK_INFO.cardNumber);
    setCopiedCard(true);
    setTimeout(() => setCopiedCard(false), 2000);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setIsUpdatingProfile(true);
    const res = await updateProfile({
      name: newName.trim(),
      password: newPassword.trim() ? newPassword.trim() : undefined,
    });
    setIsUpdatingProfile(false);
    if (res.success) {
      setProfileMsg({ type: 'success', text: 'اطلاعات حساب با موفقیت بروزرسانی شد.' });
      setNewPassword('');
    } else {
      setProfileMsg({ type: 'error', text: res.error || 'خطا در ویرایش اطلاعات' });
    }
  };

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoMsg(null);
    if (!promoInput.trim()) return;

    setIsApplyingPromo(true);
    const res = await applyPromoCode(promoInput.trim());
    setIsApplyingPromo(false);

    if (res.success) {
      setPromoMsg({ type: 'success', text: res.message || '۱ ماه اشتراک رایگان با موفقیت فعال گردید!' });
      setPromoInput('');
    } else {
      setPromoMsg({ type: 'error', text: res.error || 'کد تخفیف معتبر نمی‌باشد.' });
    }
  };

  const selectedPlan = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlanId) || SUBSCRIPTION_PLANS[0];

  const handleRegisterInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setInvFeedback(null);
    if (!trackingCode.trim()) {
      setInvFeedback({ type: 'error', text: 'لطفاً شماره پیگیری بانکی را وارد نمایید.' });
      return;
    }

    setIsSubmittingInv(true);
    const res = await submitInvoice({
      amount: selectedPlan.rawPrice,
      planName: selectedPlan.title,
      durationMonths: selectedPlan.months,
      trackingCode: trackingCode.trim(),
      cardLastDigits: cardDigits.trim(),
      description: invoiceDesc.trim(),
    });
    setIsSubmittingInv(false);

    if (res.success && res.invoice) {
      setInvFeedback({
        type: 'success',
        text: `فاکتور رسمی ${res.invoice.invoiceNumber} در سامانه ابری دوبله یوتیوب با موفقیت ثبت شد. پس از تایید مدیریت، اشتراک شما فعال می‌گردد.`,
      });
      setTrackingCode('');
      setCardDigits('');
      setInvoiceDesc('');
    } else {
      setInvFeedback({ type: 'error', text: res.error || 'خطا در ثبت فاکتور' });
    }
  };

  const hasActiveSub = isAdmin || (currentUser?.status === 'approved' && !currentUser?.isExpired);
  const activeKeysCount = savedApiKeys.filter((k) => k.key && k.key.trim().length > 0).length;

  if (isLoading && !currentUser) {
    return (
      <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col items-center justify-center p-6" dir="rtl">
        <div className="w-10 h-10 border-2 border-red-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs text-neutral-400 font-medium">در حال بررسی و بارگذاری اطلاعات حساب کاربری...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col" dir="rtl">
        {/* Navigation Bar */}
        <header className="hidden lg:flex border-b border-neutral-800 bg-[#12141a]/95 px-4 sm:px-8 py-3 items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onNavigateHome}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5 text-xs font-bold"
            >
              <Home className="w-4 h-4" />
              <span>خانه</span>
            </button>
            <h1 className="text-base font-black text-white">دوبله یوتیوب | داشبورد کاربری</h1>
          </div>
          <button
            onClick={onNavigateDubbing}
            className="text-xs text-red-400 hover:text-red-300 font-bold transition-colors"
          >
            ورود به استودیو دوبله ←
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full p-8 rounded-2xl bg-[#12141c] border border-neutral-800 text-center space-y-4 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-red-950/50 border border-red-800/80 flex items-center justify-center text-red-400">
              <User className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-bold text-white">برای مشاهده داشبورد، لطفاً وارد شوید</h2>
            <p className="text-xs text-neutral-400 leading-relaxed">
              جهت مشاهده وضعیت اشتراک، فاکتورهای پرداخت و مدیریت کلیدهای هوش مصنوعی در سامانه اختصاصی، ابتدا وارد حساب کاربری خود شوید.
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={onRequestLogin || onNavigateDubbing}
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition-colors cursor-pointer shadow-md"
              >
                ورود یا ثبت‌نام در سامانه
              </button>
              <button
                onClick={onNavigateHome}
                className="w-full py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs transition-colors cursor-pointer"
              >
                بازگشت به صفحه اصلی
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col" dir="rtl">
      {/* Top Standalone Page Header */}
      <header className="hidden lg:block border-b border-neutral-800 bg-[#12141a]/95 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onNavigateDubbing}
              className="p-2 rounded-xl bg-neutral-800/90 hover:bg-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5 text-xs font-bold"
              title="بازگشت به استودیو دوبله"
            >
              <ArrowRight className="w-4 h-4" />
              <span className="hidden sm:inline">استودیو دوبله</span>
            </button>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black text-white tracking-tight">
                  داشبورد اختصاصی کاربر
                </h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700 font-mono">
                  فضای ابری
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 hidden sm:block">
                مدیریت جامع اشتراک، فاکتورها، کلیدهای هوش مصنوعی و امنیت حساب
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && onNavigateAdmin && (
              <button
                onClick={onNavigateAdmin}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold transition-colors flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">پنل مدیریت</span>
              </button>
            )}

            {onNavigateHistory && (
              <button
                onClick={onNavigateHistory}
                className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium transition-colors flex items-center gap-1.5"
              >
                <FileText className="w-4 h-4 text-blue-400" />
                <span className="hidden sm:inline">آرشیو پروژه‌ها</span>
              </button>
            )}

            <button
              onClick={onNavigateHome}
              className="p-2 rounded-xl border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors"
              title="صفحه اصلی"
            >
              <Home className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                logout();
                onNavigateHome();
              }}
              className="px-3 py-1.5 rounded-xl border border-red-900/80 bg-red-950/40 hover:bg-red-900/60 text-red-300 text-xs font-bold transition-colors flex items-center gap-1"
              title="خروج از حساب"
            >
              <LogOut className="w-3.5 h-3.5 text-red-400" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* User Identity Hero Banner */}
        <section className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-[#171926] to-[#12141e] border border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-red-600 to-amber-500 text-white flex items-center justify-center font-black text-2xl shadow-lg shrink-0">
              {currentUser.name ? currentUser.name[0].toUpperCase() : currentUser.email[0].toUpperCase()}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  {currentUser.name || 'کاربر گرامی سامانه دوبله یوتیوب'}
                </h2>
                {isAdmin ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-950/80 border border-amber-800 text-amber-300 text-xs font-bold">
                    مدیر کل سیستم (Arash)
                  </span>
                ) : hasActiveSub ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    اشتراک فعال
                  </span>
                ) : currentUser.status === 'pending' ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-950/80 border border-amber-800 text-amber-300 text-xs font-bold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    در انتظار تایید مدیریت
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-950/80 border border-rose-800 text-rose-300 text-xs font-bold">
                    اشتراک منقضی شده
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-neutral-400 flex-wrap">
                <span className="font-mono text-neutral-300" dir="ltr">{currentUser.email}</span>
                <button
                  onClick={handleCopyEmail}
                  className="text-neutral-500 hover:text-neutral-300 transition-colors"
                  title="کپی ایمیل"
                >
                  {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <span>• شناسه کاربر: <strong className="font-mono text-neutral-400">{currentUser.id}</strong></span>
              </div>
            </div>
          </div>

          {/* Cloud Sync Status Badge */}
          <div className="p-3 rounded-xl bg-neutral-900/90 border border-neutral-800 text-xs text-neutral-300 space-y-1">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-emerald-400" />
              <span>وضعیت سرویس ابری: <strong className="text-white">فعال و متصل</strong></span>
            </div>
            <div className="text-[10px] text-neutral-500">
              ارتباط امن و پایدار با سرور اختصاصی
            </div>
          </div>
        </section>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-2 border-b border-neutral-800 overflow-x-auto pb-0">
          <button
            onClick={() => setActiveTab('subscription')}
            className={`flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'subscription'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10 rounded-t-xl'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>طرح و وضعیت اعتبار</span>
            {currentUser.daysRemaining !== undefined && currentUser.daysRemaining > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs bg-emerald-950 border border-emerald-800 text-emerald-300 font-mono">
                {currentUser.daysRemaining} روز
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('invoices')}
            className={`flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'invoices'
                ? 'border-blue-500 text-blue-400 bg-blue-500/10 rounded-t-xl'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>فاکتورها و سوابق مالی</span>
            {invoices.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs bg-neutral-800 text-neutral-300 font-mono">
                {invoices.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('keys')}
            className={`flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'keys'
                ? 'border-amber-500 text-amber-400 bg-amber-500/10 rounded-t-xl'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>کلیدهای ابری و آمار</span>
            <span className="px-2 py-0.5 rounded-full text-xs bg-neutral-800 text-neutral-300 font-mono">
              {activeKeysCount}/6
            </span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'settings'
                ? 'border-neutral-300 text-white bg-neutral-800/60 rounded-t-xl'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <User className="w-4 h-4" />
            <span>تنظیمات پروفایل</span>
          </button>
        </nav>

        {/* Tab 1: Subscription */}
        {activeTab === 'subscription' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            {/* Countdown and Stats Card */}
            <div className="p-6 rounded-2xl border border-neutral-800 bg-[#141622] space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-sm sm:text-base font-bold text-white">وضعیت تفصیلی اشتراک دوبله هوشمند</h3>
                </div>
                {isAdmin ? (
                  <span className="text-xs font-bold text-amber-300 bg-amber-950/80 px-3 py-1 rounded-full border border-amber-800">
                    دسترسی مدیر کل سامانه (نامحدود)
                  </span>
                ) : hasActiveSub ? (
                  <span className="text-xs font-bold text-emerald-300 bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-800">
                    {currentUser.approvedMonths && currentUser.approvedMonths > 0
                      ? `${currentUser.daysRemaining} روز باقی‌مانده (تا ${currentUser.expiresAt ? new Date(currentUser.expiresAt).toLocaleDateString('fa-IR') : '—'})`
                      : `اشتراک تست ۲ روزه (${currentUser.daysRemaining} روز باقی‌مانده)`}
                  </span>
                ) : (
                  <span className="text-xs font-bold text-rose-300 bg-rose-950/80 px-3 py-1 rounded-full border border-rose-800">
                    مهلت تست ۲ روزه منقضی شده (واریز وجه جهت فعال‌سازی الزامی است)
                  </span>
                )}
              </div>

              {/* Visual Progress Bar for Days */}
              {!isAdmin && currentUser.expiresAt && (
                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between text-xs text-neutral-400">
                    <span>میزان اعتبار باقی‌مانده:</span>
                    <span className="font-bold text-white font-mono">{currentUser.daysRemaining || 0} روز</span>
                  </div>
                  <div className="w-full h-3 bg-neutral-900 rounded-full overflow-hidden border border-neutral-800">
                    <div
                      className={`h-full transition-all duration-500 ${
                        (currentUser.daysRemaining || 0) > 10
                          ? 'bg-emerald-500'
                          : (currentUser.daysRemaining || 0) > 3
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(5, ((currentUser.daysRemaining || 0) / 30) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-neutral-800/80 text-xs">
                <div className="p-3 rounded-xl bg-[#0e1017] border border-neutral-800">
                  <span className="text-neutral-400 block text-[11px]">مجموع دوره‌های شارژ شده:</span>
                  <strong className="text-neutral-100 font-mono text-base mt-1 block">
                    {currentUser.approvedMonths || (isAdmin ? 'دائمی' : 0)} ماه
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-[#0e1017] border border-neutral-800">
                  <span className="text-neutral-400 block text-[11px]">دسترسی فیلدهای ۶گانه کلید:</span>
                  <strong className="text-neutral-100 font-mono text-base mt-1 block">
                    {hasActiveSub ? 'تمام ۶ اسلات فعال' : '۱ اسلات پایه'}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-[#0e1017] border border-neutral-800">
                  <span className="text-neutral-400 block text-[11px]">سرویس ابری:</span>
                  <strong className="text-emerald-400 font-mono text-sm mt-1 block">
                    فعال و متصل
                  </strong>
                </div>
              </div>
            </div>

            {/* Promo Code Card */}
            <div className="p-6 rounded-2xl border border-red-900/40 bg-[#161824] space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-red-400" />
                  <h3 className="text-sm font-bold text-white">ثبت کد تخفیف اختصاصی:</h3>
                </div>
                <span className="text-xs text-neutral-400">
                  در صورت داشتن کد تخفیف یا معرف، آن را وارد فرمایید
                </span>
              </div>

              <p className="text-xs text-neutral-400 leading-relaxed">
                بدون نیاز به واریز وجه، با وارد کردن کد تخفیف معتبر، بلافاصله اشتراک کامل سامانه دوبله یوتیوب برای شما فعال می‌گردد:
              </p>

              <form onSubmit={handleApplyPromo} className="flex items-center gap-2.5 max-w-xl">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="کد تخفیف را وارد نمایید"
                  dir="ltr"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 font-mono focus:outline-hidden focus:border-red-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={isApplyingPromo}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer shadow-md shrink-0 transition-colors"
                >
                  {isApplyingPromo ? 'در حال فعال‌سازی...' : 'اعمال کد تخفیف'}
                </button>
              </form>

              {promoMsg && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    promoMsg.type === 'success'
                      ? 'bg-emerald-950/60 border border-emerald-800 text-emerald-300'
                      : 'bg-rose-950/60 border border-rose-800 text-rose-300'
                  }`}
                >
                  {promoMsg.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span>{promoMsg.text}</span>
                </div>
              )}
            </div>

            {/* Bank Transfer Info Card */}
            <div className="p-6 rounded-2xl border border-neutral-800 bg-[#141620] space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">اطلاعات حساب بانکی جهت تمدید اشتراک ({BANK_INFO.bankName}):</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/40 font-medium">
                    {BANK_INFO.directionGuide}
                  </span>
                  <span className="text-xs text-neutral-400">به نام: <strong className="text-white">{BANK_INFO.holder}</strong></span>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-br from-[#121520] via-[#0b0e14] to-[#07080c] border border-amber-500/30">
                <div className="flex flex-col">
                  <span className="text-amber-300 font-bold tracking-widest text-base sm:text-lg inline-flex items-center gap-1.5 font-mono" dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>
                    <span className="text-amber-200 font-extrabold">6274</span>
                    <span className="text-neutral-500">-</span>
                    <span>1211</span>
                    <span className="text-neutral-500">-</span>
                    <span>9776</span>
                    <span className="text-neutral-500">-</span>
                    <span className="text-amber-200 font-extrabold">9490</span>
                  </span>
                  <span className="text-xs text-neutral-400 font-mono mt-1" dir="ltr">
                    {BANK_INFO.persianDigits}
                  </span>
                </div>
                <button
                  onClick={handleCopyCard}
                  className="text-xs text-neutral-300 hover:text-white flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 cursor-pointer transition-colors border border-neutral-700"
                  title="کپی شماره کارت ۱۶ رقمی"
                >
                  {copiedCard ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedCard ? 'کپی شد' : 'کپی شماره کارت'}</span>
                </button>
              </div>

              <p className="text-xs text-neutral-400">
                پس از انتقال وجه، کد پیگیری و ۴ رقم آخر کارت را در تب «فاکتورها و سوابق مالی» ثبت نمایید تا حساب شما به سرعت فعال گردد.
              </p>
            </div>
          </div>
        )}

        {/* Tab 2: Invoices */}
        {activeTab === 'invoices' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            {/* Submit Invoice Card */}
            <div className="p-6 rounded-2xl border border-neutral-800 bg-[#161824] space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">ثبت فاکتور پرداخت بانکی و ذخیره در سامانه ابری:</h3>
                </div>
                <span className="text-xs text-neutral-400">
                  طرح انتخابی: <strong className="text-amber-400 font-bold">{selectedPlan.title} ({selectedPlan.price})</strong>
                </span>
              </div>

              <form onSubmit={handleRegisterInvoice} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {SUBSCRIPTION_PLANS.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => setSelectedPlanId(p.id)}
                      className={`p-3 rounded-xl border text-right text-xs transition-colors cursor-pointer ${
                        selectedPlanId === p.id
                          ? 'bg-amber-600/20 border-amber-500 text-amber-300 font-bold shadow-md'
                          : 'bg-[#0e1017] border-neutral-800 text-neutral-400 hover:border-neutral-700'
                      }`}
                    >
                      <div className="font-bold text-sm text-white">{p.title}</div>
                      <div className="text-xs text-amber-400/90 mt-1">{p.price}</div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">
                      شماره پیگیری یا ارجاع بانکی <span className="text-red-400">*</span>:
                    </label>
                    <input
                      type="text"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                      placeholder="مثال: 9845123067"
                      dir="ltr"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 font-mono focus:outline-hidden focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-neutral-300 mb-1">
                      ۴ رقم آخر کارت واریزکننده (اختیاری):
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={cardDigits}
                      onChange={(e) => setCardDigits(e.target.value)}
                      placeholder="مثال: 4589"
                      dir="ltr"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 font-mono focus:outline-hidden focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-neutral-300 mb-1">
                    توضیحات تکمیلی یا نام صاحب حساب واریزکننده (اختیاری):
                  </label>
                  <input
                    type="text"
                    value={invoiceDesc}
                    onChange={(e) => setInvoiceDesc(e.target.value)}
                    placeholder="توضیحات اختیاری برای مدیریت..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-hidden focus:border-amber-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-neutral-400">
                    مبلغ پرداختی: <strong className="text-amber-400 font-bold">{selectedPlan.price}</strong>
                  </span>

                  <button
                    type="submit"
                    disabled={isSubmittingInv || !trackingCode.trim()}
                    className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold disabled:opacity-50 cursor-pointer shadow-md flex items-center gap-2 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSubmittingInv ? 'در حال ثبت در سامانه...' : 'ثبت رسمی فاکتور'}</span>
                  </button>
                </div>
              </form>

              {invFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    invFeedback.type === 'success'
                      ? 'bg-emerald-950/60 border border-emerald-800 text-emerald-300'
                      : 'bg-rose-950/60 border border-rose-800 text-rose-300'
                  }`}
                >
                  {invFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span>{invFeedback.text}</span>
                </div>
              )}
            </div>

            {/* Invoices History Table */}
            <div className="p-6 rounded-2xl border border-neutral-800 bg-[#12141c] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-400" />
                  سوابق فاکتورهای ثبت شده در سامانه دوبله یوتیوب ({invoices.length} فاکتور)
                </h3>
                <button
                  onClick={refreshInvoices}
                  className="text-xs text-neutral-400 hover:text-neutral-200 transition-colors flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>بروزرسانی</span>
                </button>
              </div>

              {invoices.length === 0 ? (
                <div className="p-8 rounded-xl border border-neutral-800 bg-[#0e1017] text-center text-xs text-neutral-400">
                  هنوز فاکتور پرداختی برای شما ثبت نشده است.
                </div>
              ) : (
                <div className="space-y-3">
                  {invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-4 rounded-xl border border-neutral-800 bg-[#161824] hover:border-neutral-700 transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-mono font-bold text-white bg-neutral-900 px-2 py-0.5 rounded border border-neutral-700">
                            {inv.invoiceNumber}
                          </span>
                          <span className="font-bold text-blue-400">{inv.planName}</span>
                          <span className="font-bold text-amber-400 font-mono">
                            {inv.amount ? inv.amount.toLocaleString('fa-IR') : '۰'} تومان
                          </span>
                        </div>

                        <div className="text-neutral-400 flex items-center gap-3 flex-wrap text-[11px]">
                          <span>شماره پیگیری: <strong className="font-mono text-neutral-200">{inv.trackingCode || '—'}</strong></span>
                          {inv.cardLastDigits && <span>(۴ رقم کارت: <strong className="font-mono">{inv.cardLastDigits}</strong>)</span>}
                          <span>• ثبت در: {new Date(inv.createdAt).toLocaleString('fa-IR')}</span>
                        </div>
                      </div>

                      <div>
                        {inv.status === 'verified' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-950/80 border border-emerald-700 text-emerald-300">
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            تایید شده و فعال
                          </span>
                        ) : inv.status === 'rejected' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-950/80 border border-rose-700 text-rose-300">
                            رد شده
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-950/80 border border-amber-700 text-amber-300">
                            <Clock className="w-3.5 h-3.5 text-amber-400" />
                            در انتظار بررسی مدیریت
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Cloud Keys */}
        {activeTab === 'keys' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl border border-neutral-800 bg-[#161824] space-y-1">
                <span className="text-xs text-neutral-400 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  کلیدهای API ذخیره شده در سامانه ابری اختصاصی
                </span>
                <div className="text-3xl font-bold font-mono text-white">
                  {activeKeysCount} <span className="text-xs text-neutral-500 font-sans">از ۶ اسلات</span>
                </div>
              </div>

              <div className="p-5 rounded-2xl border border-neutral-800 bg-[#161824] space-y-1">
                <span className="text-xs text-neutral-400 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-400" />
                  ترجمه‌ها و پروژه‌های آرشیو شده
                </span>
                <div className="text-3xl font-bold font-mono text-white">
                  {translations.length} <span className="text-xs text-neutral-500 font-sans">پروژه ابری</span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-neutral-800 bg-[#141620] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">وضعیت ۶ اسلات کلید Gemini هوش مصنوعی:</h3>
                <button
                  onClick={onNavigateDubbing}
                  className="text-xs text-red-400 hover:text-red-300 font-bold transition-colors"
                >
                  ویرایش کلیدها در استودیو ←
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {[1, 2, 3, 4, 5, 6].map((slot) => {
                  const saved = savedApiKeys.find((k) => k.slot === slot && k.key.trim().length > 0);
                  return (
                    <div
                      key={slot}
                      className={`p-3.5 rounded-xl border text-xs flex items-center justify-between ${
                        saved
                          ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-300'
                          : 'bg-[#0e1017] border-neutral-800 text-neutral-500'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-white">اسلات {slot}:</div>
                        <div className="text-[11px] text-neutral-400 mt-0.5">
                          {slot <= 3 ? 'استخراج گفتار و ترجمه هوشمند' : 'سنتز صوتی و دوبله TTS'}
                        </div>
                      </div>
                      {saved ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-950 border border-emerald-700 text-emerald-300 text-[10px] font-bold">
                          فعال در فضای ابری
                        </span>
                      ) : (
                        <span className="text-[10px] text-neutral-600">خالی</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Settings */}
        {activeTab === 'settings' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <form onSubmit={handleUpdateProfile} className="p-6 rounded-2xl border border-neutral-800 bg-[#161824] space-y-4 max-w-2xl">
              <h3 className="text-sm font-bold text-white">ویرایش مشخصات و رمز عبور حساب:</h3>

              <div>
                <label className="block text-xs text-neutral-300 mb-1">
                  نام یا عنوان نمایشی شما:
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="نام شما"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-hidden focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs text-neutral-300 mb-1">
                  تغییر کلمه عبور (اختیاری - در صورت تمایل به تغییر رمز وارد کنید):
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="حداقل ۴ کاراکتر..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-hidden focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end pt-2">
                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold disabled:opacity-50 cursor-pointer shadow-md transition-colors"
                >
                  {isUpdatingProfile ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                </button>
              </div>

              {profileMsg && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    profileMsg.type === 'success'
                      ? 'bg-emerald-950/60 border border-emerald-800 text-emerald-300'
                      : 'bg-rose-950/60 border border-rose-800 text-rose-300'
                  }`}
                >
                  {profileMsg.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span>{profileMsg.text}</span>
                </div>
              )}
            </form>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-800 bg-[#13151c] py-6 pb-24 lg:pb-6 text-xs text-neutral-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
          <div>
            <p className="font-medium text-neutral-200">
              © {new Date().getFullYear()} <strong>دوبله یوتیوب</strong> (<span dir="ltr">youtube-dubb.ir</span>) — استودیو دوبله هوشمند یوتیوب.
            </p>
            <p className="text-neutral-500 mt-0.5">
              مدیریت اشتراک و حساب کاربری در سامانه ابری دوبله یوتیوب
            </p>
          </div>
          <div className="text-neutral-500 text-xs">
            طراحی از <a href="https://sorena-it.ir" target="_blank" rel="noopener noreferrer" className="text-neutral-400 hover:text-red-400 font-semibold underline underline-offset-4">Sorena-IT</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
