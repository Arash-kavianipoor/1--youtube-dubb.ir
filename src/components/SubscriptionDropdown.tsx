import React, { useState } from 'react';
import {
  CreditCard,
  Copy,
  Check,
  Gift,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ShieldCheck,
  Clock,
  ArrowLeft,
  AlertCircle,
  FileText,
  Send,
  History,
  Calendar,
  Database,
  Receipt,
  LayoutDashboard,
  Cloud,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { sanitizeGeneralInput } from '../utils/security.ts';

interface SubscriptionDropdownProps {
  isOpen?: boolean;
  onToggle?: () => void;
  onRequestLogin?: () => void;
  onNavigateDashboard?: () => void;
  compact?: boolean;
}

export const SUBSCRIPTION_PLANS = [
  { id: '1m', months: 1, title: 'اشتراک ۱ ماهه', price: '۱,۲۰۰,۰۰۰ تومان', rawPrice: 1200000, tag: 'پایه' },
  { id: '2m', months: 2, title: 'اشتراک ۲ ماهه', price: '۲,۲۰۰,۰۰۰ تومان', rawPrice: 2200000, tag: 'محبوب' },
  { id: '3m', months: 3, title: 'اشتراک ۳ ماهه', price: '۳,۲۰۰,۰۰۰ تومان', rawPrice: 3200000, tag: 'ویژه' },
];

export const BANK_INFO = {
  cardNumber: '6274121197769490',
  formattedCard: '6274 - 1211 - 9776 - 9490',
  holder: 'آرش کاویانی',
  bankName: 'بانک اقتصاد نوین',
  directionGuide: 'شروع از ۶۲۷۴ تا ۹۴۹۰',
  persianDigits: '۶۲۷۴ - ۱۲۱۱ - ۹۷۷۶ - ۹۴۹۰',
};

export const SubscriptionDropdown: React.FC<SubscriptionDropdownProps> = ({
  isOpen: controlledIsOpen,
  onToggle: controlledOnToggle,
  onRequestLogin,
  onNavigateDashboard,
  compact = false,
}) => {
  const { currentUser, isAdmin, applyPromoCode, invoices, submitInvoice, refreshInvoices, d1Config } = useAuth();

  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isDropdownOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const toggleDropdown = controlledOnToggle || (() => setInternalIsOpen(!internalIsOpen));

  const [selectedPlanId, setSelectedPlanId] = useState<string>('1m');
  const [copied, setCopied] = useState(false);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoStatus, setPromoStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);

  // Invoice / Payment Receipt registration states
  const [trackingCode, setTrackingCode] = useState('');
  const [cardLastDigits, setCardLastDigits] = useState('');
  const [invoiceNote, setInvoiceNote] = useState('');
  const [isSubmittingInvoice, setIsSubmittingInvoice] = useState(false);
  const [invoiceStatusMsg, setInvoiceStatusMsg] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const selectedPlan = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlanId) || SUBSCRIPTION_PLANS[0];

  const handleRegisterInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setInvoiceStatusMsg(null);

    if (!currentUser) {
      if (onRequestLogin) onRequestLogin();
      setInvoiceStatusMsg({
        type: 'error',
        message: 'برای ثبت فاکتور پرداخت، ابتدا وارد حساب کاربری خود شوید.',
      });
      return;
    }

    if (!trackingCode.trim()) {
      setInvoiceStatusMsg({
        type: 'error',
        message: 'لطفاً شماره پیگیری یا ارجاع بانکی را وارد نمایید.',
      });
      return;
    }

    setIsSubmittingInvoice(true);
    const cleanTracking = sanitizeGeneralInput(trackingCode, 60);
    const cleanDigits = sanitizeGeneralInput(cardLastDigits, 6);
    const cleanNote = sanitizeGeneralInput(invoiceNote, 500);

    const res = await submitInvoice({
      amount: selectedPlan.rawPrice,
      planName: selectedPlan.title,
      durationMonths: selectedPlan.months,
      trackingCode: cleanTracking,
      cardLastDigits: cleanDigits,
      description: cleanNote,
    });
    setIsSubmittingInvoice(false);

    if (res.success && res.invoice) {
      setInvoiceStatusMsg({
        type: 'success',
        message: `فاکتور با شماره ${res.invoice.invoiceNumber} در سامانه ابری دوبله یوتیوب ثبت شد و به زودی توسط مدیریت تایید خواهد شد.`,
      });
      setTrackingCode('');
      setCardLastDigits('');
      setInvoiceNote('');
    } else {
      setInvoiceStatusMsg({
        type: 'error',
        message: res.error || 'خطا در ثبت فاکتور پرداخت.',
      });
    }
  };

  const hasActiveSubscription =
    isAdmin || (currentUser?.status === 'approved' && !currentUser?.isExpired);

  const handleCopyCard = () => {
    navigator.clipboard.writeText(BANK_INFO.cardNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoStatus(null);

    const clean = sanitizeGeneralInput(promoCodeInput, 30);
    if (!clean) {
      setPromoStatus({ type: 'error', message: 'لطفاً کد تخفیف را وارد نمایید.' });
      return;
    }

    if (!currentUser) {
      if (onRequestLogin) {
        onRequestLogin();
      }
      setPromoStatus({
        type: 'error',
        message: 'برای استفاده از کد تخفیف، ابتدا وارد حساب کاربری خود شوید.',
      });
      return;
    }

    setIsApplyingPromo(true);
    const res = await applyPromoCode(clean);
    setIsApplyingPromo(false);

    if (res.success) {
      setPromoStatus({
        type: 'success',
        message: res.message || 'کد تخفیف با موفقیت تایید شد و ۱ ماه اشتراک رایگان برای شما فعال گردید.',
      });
      setPromoCodeInput('');
    } else {
      setPromoStatus({
        type: 'error',
        message: res.error || 'کد تخفیف معتبر نمی‌باشد.',
      });
    }
  };

  return (
    <div
      id="subscription-dropdown-container"
      className="bg-[#11131a] border border-neutral-800 rounded-xl overflow-hidden transition-all shadow-xs"
    >
      {/* Dropdown Header / Trigger Button */}
      <button
        type="button"
        id="toggle-subscription-dropdown"
        onClick={toggleDropdown}
        className="w-full p-4 flex items-center justify-between text-right hover:bg-[#151821] transition-colors cursor-pointer select-none"
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              hasActiveSubscription
                ? 'bg-emerald-950/60 border border-emerald-800/80 text-emerald-400'
                : 'bg-red-950/60 border border-red-800/80 text-red-400'
            }`}
          >
            {hasActiveSubscription ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <CreditCard className="w-5 h-5" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-neutral-100">
                تهیه اشتراک و اطلاعات واریز
              </h3>
              {hasActiveSubscription ? (
                <span className="text-[10px] font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-800/80 px-2 py-0.5 rounded-full">
                  {currentUser?.approvedMonths && currentUser.approvedMonths > 0
                    ? `اشتراک فعال (${currentUser.daysRemaining || 0} روز)`
                    : `اشتراک تست ۲ روزه (${currentUser?.daysRemaining || 0} روز باقی‌مانده)`}
                </span>
              ) : (
                <span className="text-[10px] font-medium text-rose-300 bg-rose-950/60 border border-rose-800/80 px-2 py-0.5 rounded-full">
                  {currentUser?.isExpired
                    ? 'پایان مهلت تست ۲ روزه (نیازمند واریز وجه)'
                    : 'نیازمند واریز وجه جهت استفاده'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              مشاهده ۳ پلن اشتراک، شماره کارت آرش کاویانی و ثبت فیش واریزی
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-neutral-400 text-xs shrink-0">
          <span className="hidden sm:inline text-[11px]">
            {isDropdownOpen ? 'بستن اطلاعات واریز' : 'مشاهده جزئیات واریز و تعرفه‌ها'}
          </span>
          {isDropdownOpen ? (
            <ChevronUp className="w-4 h-4 text-neutral-300" />
          ) : (
            <ChevronDown className="w-4 h-4 text-neutral-300" />
          )}
        </div>
      </button>

      {/* Dropdown Content */}
      {isDropdownOpen && (
        <div className="p-4 sm:p-5 border-t border-neutral-800/90 bg-[#0d0e14] space-y-5">
          {/* Quick Notice for non-subscribed users */}
          {!hasActiveSubscription && (
            <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-900/60 text-xs text-neutral-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <span className="font-bold text-rose-300">پایان مهلت اشتراک تست ۲ روزه:</span> مهلت تست رایگان ۲ روزه شما به پایان رسیده است. طبق قوانین سامانه، دقیقاً پس از اتمام ۲ روز برای فعال‌سازی مجدد و دسترسی به تمامی ۶ اسلات API، سنتز صدا و دوبله کامل ویدیو، حتماً باید واریز وجه انجام داده و فیش را ثبت فرمایید.
              </div>
            </div>
          )}

          {/* 1. Plans Selection Grid */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-neutral-200">
                انتخاب دوره اشتراک:
              </span>
              <span className="text-[11px] text-neutral-400">
                فعال‌سازی توسط مدیریت پس از واریز
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {SUBSCRIPTION_PLANS.map((plan) => {
                const isSelected = selectedPlanId === plan.id;
                return (
                  <button
                    type="button"
                    key={plan.id}
                    onClick={() => setSelectedPlanId(plan.id)}
                    className={`p-3 rounded-xl border text-right transition-all cursor-pointer relative flex flex-col justify-between ${
                      isSelected
                        ? 'bg-neutral-800 border-red-500/80 text-neutral-100 shadow-xs ring-1 ring-red-500/40'
                        : 'bg-[#14161f] border-neutral-800/90 hover:border-neutral-700 text-neutral-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-xs font-bold">{plan.title}</span>
                        <span
                          className={`text-[9px] px-1.5 py-0.2 rounded-sm ${
                            isSelected
                              ? 'bg-red-500 text-white'
                              : 'bg-neutral-800 text-neutral-400'
                          }`}
                        >
                          {plan.tag}
                        </span>
                      </div>
                      <div className="text-[13px] font-black text-white mt-1">
                        {plan.price}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Bank Deposit Info Card (Minimal & Clean) */}
          <div className="p-4 rounded-xl bg-[#131620] border border-neutral-800 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-neutral-200">
                  اطلاعات حساب بانکی جهت واریز
                </span>
              </div>
              <span className="text-[11px] text-neutral-400">
                صاحب حساب: <strong className="text-neutral-100 font-semibold">{BANK_INFO.holder}</strong>
              </span>
            </div>

            {/* Card number display with one-click copy and orientation guide */}
            <div className="rounded-xl p-3 bg-gradient-to-br from-[#131620] via-[#0d1017] to-[#080a0f] border border-amber-500/30 shadow-md">
              <div className="flex items-center justify-between text-[11px] mb-2 pb-1.5 border-b border-neutral-800/80">
                <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{BANK_INFO.bankName}</span>
                </div>
                <span className="text-[10px] text-amber-400 font-medium bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/40">
                  {BANK_INFO.directionGuide}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-[10px] text-neutral-400">شماره کارت (آرش کاویانی):</span>
                  <span className="font-mono text-sm sm:text-base font-bold text-neutral-100 tracking-wider inline-flex items-center gap-1.5 mt-0.5" dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>
                    <span className="text-amber-300 font-bold">6274</span>
                    <span className="text-neutral-500">-</span>
                    <span>1211</span>
                    <span className="text-neutral-500">-</span>
                    <span>9776</span>
                    <span className="text-neutral-500">-</span>
                    <span className="text-amber-300 font-bold">9490</span>
                  </span>
                  <span className="text-[10px] text-neutral-400 font-mono mt-0.5" dir="ltr">
                    {BANK_INFO.persianDigits}
                  </span>
                </div>

                <button
                  type="button"
                  id="copy-card-number-btn"
                  onClick={handleCopyCard}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                    copied
                      ? 'bg-emerald-900/80 text-emerald-200 border border-emerald-700'
                      : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700'
                  }`}
                  title="کپی شماره کارت ۱۶ رقمی"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>کپی شد</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-neutral-400" />
                      <span>کپی شماره کارت</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-neutral-400 leading-relaxed">
              لطفاً پس از واریز وجه معادل دوره انتخابی به حساب فوق، فیش یا شناسه پرداخت را به مدیریت اعلام نمایید تا حساب کاربری شما فوراً فعال شود.
            </p>
          </div>

          {/* 3. Promo Code Section (Free 1 Month) */}
          <div className="p-4 rounded-xl bg-[#151722] border border-red-900/30 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-red-400" />
                <span className="text-xs font-bold text-neutral-200">
                  ثبت کد تخفیف اختصاصی:
                </span>
              </div>
              <span className="text-[11px] text-neutral-400">
                در صورت داشتن کد تخفیف یا معرف، آن را در کادر زیر وارد فرمایید
              </span>
            </div>

            <form onSubmit={handleApplyPromo} className="flex items-center gap-2">
              <input
                type="text"
                value={promoCodeInput}
                onChange={(e) => setPromoCodeInput(e.target.value)}
                placeholder="کد تخفیف را وارد نمایید"
                dir="ltr"
                className="flex-1 px-3.5 py-2 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 font-mono focus:outline-hidden focus:border-red-500 transition-colors"
              />

              <button
                type="submit"
                id="apply-promo-button"
                disabled={isApplyingPromo}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-xs shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isApplyingPromo ? 'در حال اعمال...' : 'اعمال و فعال‌سازی ۱ ماه رایگان'}</span>
              </button>
            </form>

            {promoStatus && (
              <div
                className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                  promoStatus.type === 'success'
                    ? 'bg-emerald-950/60 border border-emerald-800 text-emerald-300'
                    : 'bg-rose-950/60 border border-rose-800 text-rose-300'
                }`}
              >
                {promoStatus.type === 'success' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{promoStatus.message}</span>
              </div>
            )}
          </div>

          {/* 4. Register Payment Invoice Form */}
          <div className="p-4 rounded-xl bg-[#141620] border border-neutral-800 space-y-3.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-neutral-200">
                  ثبت فاکتور پرداخت و ارجاع بانکی (ذخیره در سامانه ابری):
                </span>
              </div>
              <span className="text-[11px] text-neutral-400">
                طرح انتخابی: <strong className="text-neutral-200">{selectedPlan.title} ({selectedPlan.price})</strong>
              </span>
            </div>

            <p className="text-[11px] text-neutral-400 leading-normal">
              پس از کارت‌به‌کارت وجه به حساب آرش کاویانی، شماره پیگیری بانکی را در کادر زیر ثبت کنید تا فاکتور رسمی در سامانه ابری ثبت و اشتراک شما فعال شود:
            </p>

            <form onSubmit={handleRegisterInvoice} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">
                    شماره پیگیری / کد ارجاع بانکی <span className="text-red-400">*</span>:
                  </label>
                  <input
                    type="text"
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    placeholder="مثال: 9845123067"
                    dir="ltr"
                    required
                    className="w-full px-3 py-2 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 font-mono focus:outline-hidden focus:border-amber-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-neutral-400 mb-1">
                    ۴ رقم آخر کارت واریزکننده (اختیاری):
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLastDigits}
                    onChange={(e) => setCardLastDigits(e.target.value)}
                    placeholder="مثال: 4589"
                    dir="ltr"
                    className="w-full px-3 py-2 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 font-mono focus:outline-hidden focus:border-amber-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-neutral-400 mb-1">
                  توضیحات یا نام واریزکننده (اختیاری):
                </label>
                <input
                  type="text"
                  value={invoiceNote}
                  onChange={(e) => setInvoiceNote(e.target.value)}
                  placeholder="یادداشت تکمیلی برای مدیریت..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0a0b10] border border-neutral-700 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-hidden focus:border-amber-500 transition-colors"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-neutral-500">
                  مبلغ فاکتور: <strong className="text-amber-400">{selectedPlan.price}</strong>
                </span>

                <button
                  type="submit"
                  disabled={isSubmittingInvoice || !trackingCode.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-black text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmittingInvoice ? 'در حال ثبت در سامانه...' : 'ثبت رسمی فاکتور'}</span>
                </button>
              </div>
            </form>

            {invoiceStatusMsg && (
              <div
                className={`p-2.5 rounded-lg text-xs flex items-center gap-2 ${
                  invoiceStatusMsg.type === 'success'
                    ? 'bg-emerald-950/60 border border-emerald-800 text-emerald-300'
                    : 'bg-rose-950/60 border border-rose-800 text-rose-300'
                }`}
              >
                {invoiceStatusMsg.type === 'success' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{invoiceStatusMsg.message}</span>
              </div>
            )}
          </div>

          {/* 5. User Invoices List (Cloudflare D1 Invoices) */}
          {invoices && invoices.length > 0 && (
            <div className="p-4 rounded-xl bg-[#11131a] border border-neutral-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-bold text-neutral-200">
                    سوابق فاکتورهای شما در سامانه دوبله یوتیوب ({invoices.length} فاکتور):
                  </span>
                </div>
                <button
                  type="button"
                  onClick={refreshInvoices}
                  className="text-[11px] text-neutral-400 hover:text-neutral-200 transition-colors"
                >
                  بروزرسانی وضعیت
                </button>
              </div>

              <div className="space-y-2 overflow-x-auto">
                {invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-2.5 rounded-lg bg-[#0e1017] border border-neutral-800/80 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-neutral-200">{inv.invoiceNumber}</span>
                        <span className="text-neutral-400">({inv.planName})</span>
                        <span className="font-bold text-amber-400">
                          {inv.amount ? inv.amount.toLocaleString('fa-IR') : '۰'} تومان
                        </span>
                      </div>
                      <div className="text-[11px] text-neutral-500 flex items-center gap-2">
                        <span>کد پیگیری: <span className="font-mono text-neutral-400">{inv.trackingCode || '—'}</span></span>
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
                          در انتظار تایید مدیریت
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Standalone Dashboard Link */}
          {onNavigateDashboard && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onNavigateDashboard}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-neutral-800 to-neutral-800/80 hover:from-neutral-700 hover:to-neutral-700/80 border border-neutral-700 text-xs font-bold text-neutral-200 hover:text-white flex items-center justify-between transition-all cursor-pointer shadow-sm group"
              >
                <div className="flex items-center gap-2">
                  <LayoutDashboard className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                  <span>ورود به صفحه مستقل و اختصاصی داشبورد کاربری</span>
                </div>
                <div className="flex items-center gap-1 text-[11px] text-neutral-400 group-hover:text-emerald-300">
                  <span>مشاهده جزئیات کامل</span>
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                </div>
              </button>
            </div>
          )}

          {/* Cloud Service Footer Info */}
          <div className="p-3 rounded-xl bg-[#0d0e14] border border-neutral-800/70 flex items-center justify-between flex-wrap gap-2 text-[11px] text-neutral-400">
            <div className="flex items-center gap-2">
              <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>سرویس ابری: <strong className="text-neutral-200">فعال و متصل</strong></span>
            </div>
            <div className="text-[10px] text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
              ارتباط امن
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
