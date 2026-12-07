import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  ShieldCheck,
  Clock,
  AlertCircle,
  CheckCircle2,
  Calendar,
  CreditCard,
  KeyRound,
  FileText,
  Copy,
  Check,
  LogOut,
  Sparkles,
  Lock,
  Send,
  Database,
  Receipt,
  Layers,
  ChevronLeft,
  Cloud,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { SUBSCRIPTION_PLANS, BANK_INFO } from './SubscriptionDropdown.tsx';
import { sanitizeGeneralInput } from '../utils/security.ts';

interface UserAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAdminPanel?: () => void;
}

export const UserAccountModal: React.FC<UserAccountModalProps> = ({
  isOpen,
  onClose,
  onOpenAdminPanel,
}) => {
  const {
    currentUser,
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
    if (isOpen && currentUser) {
      setNewName(currentUser.name || '');
      setNewPassword('');
      setProfileMsg(null);
      setPromoMsg(null);
      setInvFeedback(null);
      refreshInvoices();
    }
  }, [isOpen, currentUser]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !currentUser) return null;

  const handleCopyEmail = () => {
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
    const cleanName = sanitizeGeneralInput(newName, 60);
    const cleanPass = newPassword ? sanitizeGeneralInput(newPassword, 64) : undefined;
    const res = await updateProfile({
      name: cleanName,
      password: cleanPass ? cleanPass : undefined,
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
    const cleanPromo = sanitizeGeneralInput(promoInput, 30);
    if (!cleanPromo) return;

    setIsApplyingPromo(true);
    const res = await applyPromoCode(cleanPromo);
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
    const cleanTrack = sanitizeGeneralInput(trackingCode, 60);
    const cleanCard = sanitizeGeneralInput(cardDigits, 10);
    const cleanDesc = sanitizeGeneralInput(invoiceDesc, 500);

    if (!cleanTrack) {
      setInvFeedback({ type: 'error', text: 'لطفاً شماره پیگیری بانکی را وارد نمایید.' });
      return;
    }

    setIsSubmittingInv(true);
    const res = await submitInvoice({
      amount: selectedPlan.rawPrice,
      planName: selectedPlan.title,
      durationMonths: selectedPlan.months,
      trackingCode: cleanTrack,
      cardLastDigits: cleanCard,
      description: cleanDesc,
    });
    setIsSubmittingInv(false);

    if (res.success && res.invoice) {
      setInvFeedback({
        type: 'success',
        text: `فاکتور رسمی ${res.invoice.invoiceNumber} در سامانه ابری دوبله یوتیوب ثبت شد. پس از تایید مدیریت، اشتراک شما فعال می‌گردد.`,
      });
      setTrackingCode('');
      setCardDigits('');
      setInvoiceDesc('');
    } else {
      setInvFeedback({ type: 'error', text: res.error || 'خطا در ثبت فاکتور' });
    }
  };

  const hasActiveSub = isAdmin || (currentUser.status === 'approved' && !currentUser.isExpired);
  const activeKeysCount = savedApiKeys.filter((k) => k.key && k.key.trim().length > 0).length;

  return (
    <div
      id="user-account-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-xs animate-in fade-in duration-200 cursor-pointer"
      dir="rtl"
    >
      <div
        id="user-account-modal-card"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl bg-[#12141c] border border-neutral-700/80 rounded-2xl shadow-2xl shadow-black flex flex-col max-h-[90vh] overflow-hidden cursor-default"
      >
        {/* Top Header */}
        <div className="p-5 border-b border-neutral-800 bg-[#161824] flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-red-600 to-amber-500 text-white flex items-center justify-center font-bold text-lg shadow-md shrink-0">
              {currentUser.name ? currentUser.name[0].toUpperCase() : currentUser.email[0].toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-neutral-100">
                  {currentUser.name || 'حساب کاربری دوبله یوتیوب'}
                </h3>
                {isAdmin ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-950/80 border border-amber-800/80 text-amber-300 text-[11px] font-bold">
                    مدیر ارشد سامانه
                  </span>
                ) : hasActiveSub ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-[11px] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    اشتراک فعال
                  </span>
                ) : currentUser.status === 'pending' ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-950/80 border border-amber-800 text-amber-300 text-[11px] font-bold flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-400" />
                    در انتظار تایید مدیریت
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-950/80 border border-rose-800 text-rose-300 text-[11px] font-bold">
                    اشتراک منقضی شده
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-neutral-400 font-mono" dir="ltr">
                  {currentUser.email}
                </span>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="text-neutral-500 hover:text-neutral-300 transition-colors"
                  title="کپی ایمیل"
                >
                  {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && onOpenAdminPanel && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdminPanel();
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>ورود به پنل مدیریت</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dashboard Navigation Tabs */}
        <div className="px-5 pt-3 pb-0 bg-[#141620] border-b border-neutral-800 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('subscription')}
            className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'subscription'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10 rounded-t-lg'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>طرح و اعتبار</span>
            {currentUser.daysRemaining !== undefined && currentUser.daysRemaining > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-950 border border-emerald-800 text-emerald-300 font-mono">
                {currentUser.daysRemaining} روز
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('invoices')}
            className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'invoices'
                ? 'border-blue-500 text-blue-400 bg-blue-500/10 rounded-t-lg'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>فاکتورها و سوابق مالی</span>
            {invoices.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-neutral-800 text-neutral-300 font-mono">
                {invoices.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('keys')}
            className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'keys'
                ? 'border-amber-500 text-amber-400 bg-amber-500/10 rounded-t-lg'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>کلیدهای ابری و آمار</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-neutral-800 text-neutral-300 font-mono">
              {activeKeysCount}/6
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer shrink-0 ${
              activeTab === 'settings'
                ? 'border-neutral-400 text-neutral-200 bg-neutral-800/40 rounded-t-lg'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <User className="w-4 h-4" />
            <span>تنظیمات پروفایل</span>
          </button>

          {/* Cloud Status Badge */}
          <div className="mr-auto hidden md:flex items-center gap-1.5 py-1 px-2.5 rounded-lg bg-neutral-900 border border-neutral-800 text-[11px] text-neutral-400 shrink-0">
            <Cloud className="w-3.5 h-3.5 text-emerald-400" />
            <span>سرویس ابری: <strong className="text-emerald-300">فعال و متصل</strong></span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* TAB 1: SUBSCRIPTION */}
          {activeTab === 'subscription' && (
            <div className="space-y-4">
              {/* Status Card */}
              <div className="p-4 rounded-xl border border-neutral-800 bg-[#161824] space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-neutral-200">وضعیت کنونی اشتراک:</span>
                  </div>
                  {isAdmin ? (
                    <span className="text-xs font-bold text-amber-300 bg-amber-950/80 px-2.5 py-0.5 rounded-full border border-amber-800">
                      دسترسی دائمی مدیر کل
                    </span>
                  ) : hasActiveSub ? (
                    <span className="text-xs font-bold text-emerald-300 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-800">
                      {currentUser.approvedMonths && currentUser.approvedMonths > 0
                        ? `${currentUser.daysRemaining} روز باقی‌مانده (تا ${currentUser.expiresAt ? new Date(currentUser.expiresAt).toLocaleDateString('fa-IR') : '—'})`
                        : `اشتراک تست ۲ روزه (${currentUser.daysRemaining} روز باقی‌مانده)`}
                    </span>
                  ) : (
                    <span className="text-xs font-bold text-rose-300 bg-rose-950/80 px-2.5 py-0.5 rounded-full border border-rose-800">
                      مهلت تست ۲ روزه منقضی شده (واریز وجه جهت فعال‌سازی الزامی است)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-neutral-800/80 text-xs">
                  <div className="p-2.5 rounded-lg bg-[#0e1017] border border-neutral-800">
                    <span className="text-neutral-400 block text-[11px]">مجموع ماه‌های تایید شده:</span>
                    <strong className="text-neutral-100 font-mono text-sm mt-0.5 block">
                      {currentUser.approvedMonths || (isAdmin ? 'نامحدود' : 0)} ماه
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#0e1017] border border-neutral-800">
                    <span className="text-neutral-400 block text-[11px]">دسترسی فیلدهای کلید:</span>
                    <strong className="text-neutral-100 font-mono text-sm mt-0.5 block">
                      {hasActiveSub ? 'تمامی ۶ اسلات فعال' : '۱ اسلات پایه'}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#0e1017] border border-neutral-800">
                    <span className="text-neutral-400 block text-[11px]">سرویس ابری:</span>
                    <strong className="text-emerald-300 font-mono text-xs mt-0.5 block">
                      فعال و متصل
                    </strong>
                  </div>
                </div>
              </div>

              {/* Promo Code Form */}
              <div className="p-4 rounded-xl border border-red-900/40 bg-[#161824] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-red-400" />
                    <span className="text-xs font-bold text-neutral-200">ثبت کد تخفیف اختصاصی:</span>
                  </div>
                </div>

                <form onSubmit={handleApplyPromo} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="کد تخفیف را وارد نمایید"
                    dir="ltr"
                    className="flex-1 px-3 py-2 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 font-mono focus:outline-hidden focus:border-red-500"
                  />
                  <button
                    type="submit"
                    disabled={isApplyingPromo}
                    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs shrink-0"
                  >
                    {isApplyingPromo ? 'در حال بررسی...' : 'اعمال'}
                  </button>
                </form>

                {promoMsg && (
                  <div
                    className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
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

              {/* Bank Card Info */}
              <div className="p-4 rounded-xl border border-neutral-800 bg-[#141620] space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-bold text-neutral-200">اطلاعات واریز جهت خرید اشتراک ({BANK_INFO.bankName}):</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/40">
                      {BANK_INFO.directionGuide}
                    </span>
                    <span className="text-[11px] text-neutral-400">به نام {BANK_INFO.holder}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-br from-[#121520] via-[#0b0e14] to-[#07080c] border border-amber-500/30">
                  <div className="flex flex-col">
                    <span className="text-amber-300 font-bold tracking-wider text-sm inline-flex items-center gap-1.5 font-mono" dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>
                      <span className="text-amber-200 font-bold">6274</span>
                      <span className="text-neutral-500">-</span>
                      <span>1211</span>
                      <span className="text-neutral-500">-</span>
                      <span>9776</span>
                      <span className="text-neutral-500">-</span>
                      <span className="text-amber-200 font-bold">9490</span>
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono mt-0.5" dir="ltr">
                      {BANK_INFO.persianDigits}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCard}
                    className="text-xs text-neutral-300 hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 cursor-pointer transition-colors border border-neutral-700"
                    title="کپی شماره کارت ۱۶ رقمی"
                  >
                    {copiedCard ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCard ? 'کپی شد' : 'کپی کارت'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: INVOICES */}
          {activeTab === 'invoices' && (
            <div className="space-y-4">
              {/* Form to submit an invoice */}
              <div className="p-4 rounded-xl border border-neutral-800 bg-[#161824] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-200 flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-amber-400" />
                    ثبت فاکتور پرداخت بانکی:
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    مبلغ: <strong className="text-amber-400">{selectedPlan.price}</strong>
                  </span>
                </div>

                <form onSubmit={handleRegisterInvoice} className="space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {SUBSCRIPTION_PLANS.map((p) => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => setSelectedPlanId(p.id)}
                        className={`p-2 rounded-lg border text-right text-xs transition-colors cursor-pointer ${
                          selectedPlanId === p.id
                            ? 'bg-amber-600/20 border-amber-500 text-amber-300 font-bold'
                            : 'bg-[#0e1017] border-neutral-800 text-neutral-400 hover:border-neutral-700'
                        }`}
                      >
                        <div>{p.title}</div>
                        <div className="text-[10px] opacity-80">{p.price}</div>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">
                        کد پیگیری / ارجاع بانکی <span className="text-red-400">*</span>:
                      </label>
                      <input
                        type="text"
                        value={trackingCode}
                        onChange={(e) => setTrackingCode(e.target.value)}
                        placeholder="مثال: 9845123067"
                        dir="ltr"
                        required
                        className="w-full px-3 py-1.5 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 font-mono focus:outline-hidden focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">
                        ۴ رقم آخر کارت واریزکننده (اختیاری):
                      </label>
                      <input
                        type="text"
                        maxLength={4}
                        value={cardDigits}
                        onChange={(e) => setCardDigits(e.target.value)}
                        placeholder="مثال: 4589"
                        dir="ltr"
                        className="w-full px-3 py-1.5 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 font-mono focus:outline-hidden focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isSubmittingInv || !trackingCode.trim()}
                      className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmittingInv ? 'در حال ثبت...' : 'ثبت رسمی فاکتور'}</span>
                    </button>
                  </div>
                </form>

                {invFeedback && (
                  <div
                    className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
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

              {/* Invoices List */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-neutral-300 block">
                  سوابق فاکتورهای شما ({invoices.length} فاکتور):
                </span>
                {invoices.length === 0 ? (
                  <div className="p-6 rounded-xl border border-neutral-800 bg-[#0e1017] text-center text-xs text-neutral-400">
                    هنوز فاکتور پرداختی ثبت نکرده‌اید.
                  </div>
                ) : (
                  invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-3 rounded-xl border border-neutral-800 bg-[#161824] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-neutral-200">{inv.invoiceNumber}</span>
                          <span className="text-neutral-400">({inv.planName})</span>
                          <span className="font-bold text-amber-400">
                            {inv.amount ? inv.amount.toLocaleString('fa-IR') : '۰'} تومان
                          </span>
                        </div>
                        <div className="text-[11px] text-neutral-500 flex items-center gap-3">
                          <span>کد پیگیری: <span className="font-mono text-neutral-300">{inv.trackingCode || '—'}</span></span>
                          {inv.cardLastDigits && <span>(کارت: {inv.cardLastDigits})</span>}
                          <span>• {new Date(inv.createdAt).toLocaleDateString('fa-IR')}</span>
                        </div>
                      </div>

                      <div>
                        {inv.status === 'verified' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-950/80 border border-emerald-700 text-emerald-300">
                            <Check className="w-3 h-3 text-emerald-400" />
                            تایید شده و فعال
                          </span>
                        ) : inv.status === 'rejected' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-950/80 border border-rose-700 text-rose-300">
                            رد شده
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-950/80 border border-amber-700 text-amber-300">
                            <Clock className="w-3 h-3 text-amber-400" />
                            در انتظار بررسی
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: CLOUD KEYS & STATS */}
          {activeTab === 'keys' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-neutral-800 bg-[#161824] space-y-1">
                  <span className="text-xs text-neutral-400 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-amber-400" />
                    کلیدهای API ذخیره شده در حساب
                  </span>
                  <div className="text-2xl font-bold font-mono text-neutral-100">
                    {activeKeysCount} <span className="text-xs text-neutral-500 font-sans">از ۶ اسلات</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-neutral-800 bg-[#161824] space-y-1">
                  <span className="text-xs text-neutral-400 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-400" />
                    ترجمه‌ها و پروژه‌های آرشیو شده
                  </span>
                  <div className="text-2xl font-bold font-mono text-neutral-100">
                    {translations.length} <span className="text-xs text-neutral-500 font-sans">پروژه ابری</span>
                  </div>
                </div>
              </div>

              {/* Slots breakdown */}
              <div className="p-4 rounded-xl border border-neutral-800 bg-[#161824] space-y-2.5">
                <span className="text-xs font-bold text-neutral-200 block">
                  وضعیت اسلات‌های کلید هوش مصنوعی در سامانه دوبله یوتیوب:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((slot) => {
                    const saved = savedApiKeys.find((k) => k.slot === slot && k.key.trim().length > 0);
                    return (
                      <div
                        key={slot}
                        className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${
                          saved
                            ? 'bg-emerald-950/20 border-emerald-800/60 text-emerald-300'
                            : 'bg-[#0e1017] border-neutral-800 text-neutral-500'
                        }`}
                      >
                        <div>
                          <span className="font-bold">اسلات {slot}:</span>{' '}
                          <span>{slot <= 3 ? 'ترجمه/استخراج' : 'دوبله صوتی'}</span>
                        </div>
                        {saved ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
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

          {/* TAB 4: PROFILE SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-4">
              <form onSubmit={handleUpdateProfile} className="p-4 rounded-xl border border-neutral-800 bg-[#161824] space-y-3">
                <span className="text-xs font-bold text-neutral-200 block">
                  ویرایش اطلاعات کاربری:
                </span>

                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">
                    نام یا عنوان نمایشی:
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="نام شما"
                    className="w-full px-3 py-2 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-hidden focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">
                    تغییر کلمه عبور (در صورت نیاز به تغییر وارد کنید):
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="حداقل ۴ کاراکتر..."
                    className="w-full px-3 py-2 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-hidden focus:border-amber-500"
                  />
                </div>

                <div className="flex items-center justify-end pt-1">
                  <button
                    type="submit"
                    disabled={isUpdatingProfile}
                    className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    {isUpdatingProfile ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                  </button>
                </div>

                {profileMsg && (
                  <div
                    className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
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

              {/* Account Technical Details */}
              <div className="p-3.5 rounded-xl border border-neutral-800 bg-[#0e1017] space-y-2 text-xs text-neutral-400">
                <div className="flex items-center justify-between">
                  <span>شناسه اختصاصی حساب (User ID):</span>
                  <span className="font-mono text-neutral-200">{currentUser.id}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>نوع احراز هویت:</span>
                  <span className="text-neutral-200">{currentUser.authProvider === 'google' ? 'Google OAuth' : 'ایمیل و رمز عبور'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>تاریخ ایجاد حساب:</span>
                  <span className="text-neutral-200">{new Date(currentUser.createdAt).toLocaleDateString('fa-IR')}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-neutral-800 bg-[#161824] flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              logout();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-red-900/80 bg-red-950/40 hover:bg-red-900/60 text-red-300 text-xs font-bold cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 text-red-400" />
            <span>خروج از حساب</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs cursor-pointer transition-colors"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
