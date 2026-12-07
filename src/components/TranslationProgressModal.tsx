import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Languages,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  X,
  Cpu,
  ArrowRightLeft,
  Clock,
  Sparkles,
  FileText,
  RefreshCw,
  Key,
  CreditCard,
  WifiOff,
  ServerCrash,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
} from 'lucide-react';
import { TimingSegment, DubbingProcessLog, ApiHandoverEvent, TargetLanguage } from '../types.ts';

interface TranslationProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  progressPercent: number;
  currentStage: string;
  activeApi?: number;
  liveSegments: TimingSegment[];
  handovers?: ApiHandoverEvent[];
  logs?: DubbingProcessLog[];
  isExtracting: boolean;
  targetLanguage?: TargetLanguage;
  errorMessage?: string | null;
  onRetry?: () => void;
  onOpenApiSettings?: () => void;
  onOpenSubscription?: () => void;
}

interface ParsedErrorDiagnostic {
  category: 'quota_exhausted' | 'network_error' | 'server_overload' | 'auth_subscription' | 'invalid_key' | 'general';
  badge: string;
  badgeColor: string;
  title: string;
  description: string;
  technicalDetails: string;
  solutionHint: string;
  actionRequired: 'switch_key' | 'retry' | 'subscription' | 'check_network' | 'general';
}

function parseDiagnosticError(rawError?: string | null): ParsedErrorDiagnostic {
  const err = String(rawError || '').trim();
  const lower = err.toLowerCase();

  // 1. Quota / Rate limit (429, Resource Exhausted, Daily token limit, Free tier quota)
  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate_limit') ||
    lower.includes('rate limit') ||
    lower.includes('سهمیه') ||
    lower.includes('محدودیت نرخ') ||
    lower.includes('توکن') ||
    lower.includes('عدم داشتن توکن') ||
    lower.includes('سهمیه روزانه') ||
    lower.includes('tpm') ||
    lower.includes('rpm') ||
    lower.includes('exhausted')
  ) {
    return {
      category: 'quota_exhausted',
      badge: 'اتمام سهمیه توکن‌های روزانه (Rate Limit 429)',
      badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      title: 'اتمام سهمیه توکن رایگان روزانه یا نرخ مجاز درخواست (RPM/TPM)',
      description:
        'کلید فعال جاری به سقف مجاز توکن‌های رایگان ۲۴ ساعته گوگل یا سقف تعداد فراخوانی در دقیقه رسیده است.',
      technicalDetails: err || 'HTTP 429 RESOURCE_EXHAUSTED: Quota exceeded for quota metric and limit',
      solutionHint:
        'سیستم چرخش خودکار کلیدها به اسلات پشتیبان بعدی فعال است. شما می‌توانید کلید API دیگری در بخش اسلات‌های ۲ یا ۳ ثبت کنید تا پردازش بدون توقف ادامه یابد یا از اشتراک ویژه استودیو استفاده فرمایید.',
      actionRequired: 'switch_key',
    };
  }

  // 2. Network Disconnect, Connection reset, or Timeout
  if (
    lower.includes('fetch') ||
    lower.includes('network') ||
    lower.includes('timeout') ||
    lower.includes('مهلت زمانی') ||
    lower.includes('connection') ||
    lower.includes('اتصال') ||
    lower.includes('abort') ||
    lower.includes('econnreset') ||
    lower.includes('قطع')
  ) {
    return {
      category: 'network_error',
      badge: 'اختلال شبکه / تاخیر در اتصال اینترنت',
      badgeColor: 'bg-red-500/15 text-red-300 border-red-500/40',
      title: 'قطع موقت ارتباط شبکه یا انقضای مهلت سرور هوش مصنوعی',
      description:
        'ارتباط با سرور هوش مصنوعی به علت افت سرعت اینترنت، تاخیر پروکسی/فیلترشکن یا قطعی سوکت قطع گردید.',
      technicalDetails: err || 'NetworkError: Connection aborted or read timeout after socket inactivity',
      solutionHint:
        'وضعیت اتصال اینترنت و فیلترشکن خود را بررسی کرده و روی دکمه «تلاش دوباره» کلیک کنید. فایل صوتی شما در حافظه ذخیره مانده است و نیاز به آپلود مجدد ندارد.',
      actionRequired: 'retry',
    };
  }

  // 3. Google AI High Demand / 503 Spike
  if (
    lower.includes('503') ||
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('ترافیک')
  ) {
    return {
      category: 'server_overload',
      badge: 'ترافیک بالای سرور گوگل (HTTP 503)',
      badgeColor: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
      title: 'ترافیک سنگین موقت در سرورهای مرکزی گوگل',
      description:
        'مدل هوش مصنوعی در سرور مرکزی گوگل موقتاً با اوج تقاضای جهانی مواجه شده و پاسخ‌دهی را به تاخیر انداخته است.',
      technicalDetails: err || 'HTTP 503 UNAVAILABLE: Model is currently experiencing high demand',
      solutionHint:
        'این وضعیت موقت است. سیستم مدل‌های سبک‌تر با پاسخ‌دهی ۱ ثانیه‌ای (نظیر gemini-3.1-flash-lite) را فعال نموده است؛ دکمه تلاش مجدد را بزنید.',
      actionRequired: 'retry',
    };
  }

  // 4. Subscription Expired or Auth Required (401/403)
  if (
    lower.includes('اشتراک') ||
    lower.includes('subscription') ||
    lower.includes('403') ||
    lower.includes('401') ||
    lower.includes('ورود') ||
    lower.includes('حساب')
  ) {
    return {
      category: 'auth_subscription',
      badge: 'نیاز به اشتراک یا احراز هویت',
      badgeColor: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
      title: 'انقضای مهلت اشتراک تست رایگان یا نیاز به ورود',
      description:
        'مهلت استفاده از سرور ابری تست پایان یافته است یا نشست ورود کاربری شما منقضی شده است.',
      technicalDetails: err || 'HTTP 403 FORBIDDEN: Active subscription or personal API key required',
      solutionHint:
        'شما می‌توانید با وارد کردن کلیدهای اختصاصی API جمینای خود در بخش اسلات‌ها به صورت کاملاً رایگان دوبله کنید یا اشتراک خود را فعال نمایید.',
      actionRequired: 'subscription',
    };
  }

  // 5. Invalid API Key (400/401/API_KEY_INVALID)
  if (
    lower.includes('invalid') ||
    lower.includes('api_key') ||
    lower.includes('نامعتبر') ||
    lower.includes('کلیدی وارد نشده')
  ) {
    return {
      category: 'invalid_key',
      badge: 'کلید API نامعتبر',
      badgeColor: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
      title: 'کلید API جمینای ثبت شده نامعتبر یا فاقد دسترسی است',
      description:
        'فرمت کلید صحیح نیست یا در سامانه گوگل فعال نشده است یا متدهای صوتی برای آن مجاز نمی‌باشد.',
      technicalDetails: err || 'API_KEY_INVALID: Provided credentials cannot authenticate with generative service',
      solutionHint:
        'یک کلید API معتبر از Google AI Studio دریافت کرده و آن را در اسلات‌های ۱ تا ۳ استودیو ذخیره فرمایید.',
      actionRequired: 'switch_key',
    };
  }

  // 6. General / Fallback
  return {
    category: 'general',
    badge: 'خطای پردازش گفتار',
    badgeColor: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
    title: 'خطای غیرمنتظره در پردازش و ترجمه صوت',
    description: 'عملیات در یکی از مراحل تحلیل فرکانس یا ترجمه کلمات با وقفه روبرو گردید.',
    technicalDetails: err || 'Unknown execution failure during speech synthesis and alignment',
    solutionHint:
      'لطفاً کیفیت فایل صوتی و کلیدهای API را بررسی فرمایید و مجدداً برای استخراج و ترجمه اقدام نمایید.',
    actionRequired: 'general',
  };
}

export const TranslationProgressModal: React.FC<TranslationProgressModalProps> = ({
  isOpen,
  onClose,
  progressPercent,
  currentStage,
  activeApi,
  liveSegments,
  handovers,
  logs,
  isExtracting,
  targetLanguage,
  errorMessage,
  onRetry,
  onOpenApiSettings,
  onOpenSubscription,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const [copiedError, setCopiedError] = useState(false);
  const [showLogList, setShowLogList] = useState(false);

  // Track elapsed processing time while modal is open
  useEffect(() => {
    if (!isOpen) {
      setElapsedSeconds(0);
      setShowTechnicalDetails(false);
      setCopiedError(false);
      return;
    }
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  // Auto-close ONLY when reaching 100% completion (Never auto-close on error!)
  useEffect(() => {
    if (progressPercent >= 100 && !isExtracting && isOpen && !errorMessage) {
      const timer = setTimeout(() => {
        onClose();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [progressPercent, isExtracting, isOpen, onClose, errorMessage]);

  // Close modal when pressing Escape key (only if not actively extracting)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isExtracting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isExtracting, onClose]);

  if (!isOpen) return null;

  const isCompleted = progressPercent >= 100 && !errorMessage;
  const isError = Boolean(errorMessage) || (!isExtracting && progressPercent === 0 && currentStage.includes('خطا'));
  const hasHandovers = handovers && handovers.length > 0;
  const diagnostic = isError ? parseDiagnosticError(errorMessage || currentStage) : null;

  const handleCopyErrorText = () => {
    if (!diagnostic) return;
    const fullLog = `[خطای استودیو دوبله یوتیوب]\nدسته: ${diagnostic.title}\nشرح: ${diagnostic.description}\nجزئیات فنی: ${diagnostic.technicalDetails}\nزمان: ${new Date().toLocaleString('fa-IR')}`;
    navigator.clipboard.writeText(fullLog).then(() => {
      setCopiedError(true);
      setTimeout(() => setCopiedError(false), 2500);
    });
  };

  return (
    <AnimatePresence>
      <div
        id="translation-progress-modal-backdrop"
        onClick={(e) => {
          // Prevent accidental backdrop dismissal while extraction is actively taking place
          if (e.target === e.currentTarget && !isExtracting) {
            onClose();
          }
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto"
        dir="rtl"
      >
        <motion.div
          id="translation-progress-modal-content"
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 12 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="relative w-full max-w-xl bg-[#111319] border border-neutral-700/80 rounded-2xl shadow-2xl p-5 sm:p-6 overflow-hidden text-neutral-100"
        >
          {/* Subtle decorative glow */}
          <div className="absolute -top-24 -left-24 w-52 h-52 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-52 h-52 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Modal Header */}
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-neutral-800">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs border ${
                  isError
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                    : isCompleted
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                    : 'bg-blue-500/15 border-blue-500/40 text-blue-400'
                }`}
              >
                {isError ? (
                  <ShieldAlert className="w-5 h-5 text-rose-400" />
                ) : (
                  <Languages className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-neutral-100 flex items-center gap-2">
                  <span>{isError ? 'گزارش و راهنمای رفع خطای پردازش' : 'روند استخراج و ترجمه متن گفتار'}</span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full border font-mono ${
                      isError
                        ? 'bg-rose-950/70 text-rose-300 border-rose-800/60'
                        : isCompleted
                        ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60'
                        : 'bg-blue-950/70 text-blue-300 border-blue-800/60'
                    }`}
                  >
                    {isError ? 'Diagnostics' : 'Text Pipeline'}
                  </span>
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {isError
                    ? 'بررسی تخصصی علت وقفه، وضعیت سهمیه کلیدها و اتصال شبکه'
                    : `استخراج زمانی کلمات فارسی و ترجمه هماهنگ به ${targetLanguage?.nameFa || 'انگلیسی'}`}
                </p>
              </div>
            </div>

            {/* Close Button: Disabled visual prominence during extraction to prevent accidental abandonment */}
            <button
              type="button"
              id="close-translation-modal-btn"
              onClick={onClose}
              disabled={isExtracting}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isExtracting
                  ? 'text-neutral-600 cursor-not-allowed opacity-50'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
              }`}
              title={isExtracting ? 'فرآیند در حال اجراست؛ لطفاً پنجره را نبندید' : 'بستن پنجره'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* ACTIVE EXTRACTION PROTECTION NOTICE (Never urge closing!) */}
          {isExtracting && (
            <div className="mt-4 p-3 rounded-xl bg-blue-950/40 border border-blue-600/40 flex items-start gap-2.5">
              <span className="relative flex h-3 w-3 mt-0.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
              </span>
              <div className="space-y-0.5 text-xs text-blue-200">
                <p className="font-bold text-blue-100 flex items-center gap-1.5">
                  <span>هوش مصنوعی با دقت بالا در حال استخراج و تحلیل داده‌ها است</span>
                  <span className="font-mono text-[11px] px-1.5 py-0.2 rounded bg-blue-900/60 text-blue-300 border border-blue-700/50">
                    {elapsedSeconds}s
                  </span>
                </p>
                <p className="text-[11px] text-blue-200/90 leading-relaxed">
                  ⚠️ جهت حفظ یکپارچگی اطلاعات و جلوگیری از هدررفت توکن‌ها، <strong className="text-white">از بستن این پنجره و رفرش تب مرورگر خودداری فرمایید</strong>. تمامی کدهای زمانی و جملات فارسی و ترجمه به صورت زنده ظاهر خواهند شد.
                </p>
              </div>
            </div>
          )}

          {/* Progress Indicators & Stage */}
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                {isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : isError ? (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0" />
                )}
                <span
                  className={`font-semibold ${
                    isError
                      ? 'text-rose-300'
                      : isCompleted
                      ? 'text-emerald-300'
                      : 'text-neutral-200'
                  }`}
                >
                  {currentStage || 'در حال پردازش ترجمه...'}
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono font-bold text-sm">
                <span
                  className={
                    isCompleted
                      ? 'text-emerald-400 text-base'
                      : isError
                      ? 'text-rose-400 text-base'
                      : 'text-blue-400 text-base'
                  }
                >
                  {progressPercent}٪
                </span>
              </div>
            </div>

            {/* Main Progress Bar Track */}
            <div
              id="translation-modal-progress-track"
              className="w-full bg-neutral-800/90 rounded-full h-3 p-0.5 overflow-hidden border border-neutral-700/80 shadow-inner"
            >
              <motion.div
                id="translation-modal-progress-fill"
                className={`h-full rounded-full transition-all duration-300 ${
                  isCompleted
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-md shadow-emerald-950'
                    : isError
                    ? 'bg-gradient-to-r from-rose-600 to-rose-400 shadow-md shadow-rose-950'
                    : 'bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-400 shadow-md shadow-blue-950'
                }`}
                initial={{ width: '0%' }}
                animate={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
                transition={{ ease: 'easeOut', duration: 0.3 }}
              />
            </div>

            {/* Badges: Active API & Handovers */}
            <div className="flex items-center justify-between pt-0.5 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                {activeApi && (
                  <span
                    id="translation-modal-active-api"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-800 border border-neutral-700 text-neutral-300 text-[11px]"
                  >
                    <Cpu className="w-3 h-3 text-blue-400" />
                    <span>API فعال: اسلات شماره {activeApi}</span>
                  </span>
                )}
                {hasHandovers && (
                  <span
                    id="translation-modal-handover-pill"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-950/70 border border-amber-700/70 text-amber-300 text-[11px]"
                  >
                    <ArrowRightLeft className="w-3 h-3 text-amber-400 animate-pulse" />
                    <span>{handovers.length} انتقال هوشمند API</span>
                  </span>
                )}
              </div>

              {isCompleted && (
                <span className="text-[11px] text-emerald-400 font-medium flex items-center gap-1 animate-pulse">
                  <Sparkles className="w-3 h-3" />
                  <span>تکمیل ۱۰۰٪ با موفقیت!</span>
                </span>
              )}
            </div>
          </div>

          {/* DETAILED PROFESSIONAL ERROR DIAGNOSTIC CARD */}
          {isError && diagnostic && (
            <div className="mt-4 p-4 rounded-xl bg-gradient-to-b from-rose-950/40 to-neutral-900 border border-rose-800/80 text-rose-200 text-xs space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span className="font-bold text-rose-200 text-xs sm:text-sm">
                    {diagnostic.title}
                  </span>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${diagnostic.badgeColor}`}>
                  {diagnostic.badge}
                </span>
              </div>

              <p className="text-[12px] text-neutral-300 leading-relaxed font-sans">
                {diagnostic.description}
              </p>

              {/* Action Hint */}
              <div className="p-2.5 rounded-lg bg-neutral-900/90 border border-neutral-800 flex items-start gap-2">
                <span className="text-amber-400 font-bold shrink-0 text-sm">💡</span>
                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  <strong className="text-amber-300 ml-1">اقدام پیشنهادی:</strong>
                  {diagnostic.solutionHint}
                </p>
              </div>

              {/* Technical Details Toggle */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowTechnicalDetails(!showTechnicalDetails)}
                  className="flex items-center gap-1.5 text-[11px] text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer"
                >
                  {showTechnicalDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <span>{showTechnicalDetails ? 'مخفی کردن جزئیات سیستمی خطا' : 'مشاهده جزئیات سیستمی و متن خام خطا (Log)'}</span>
                </button>

                {showTechnicalDetails && (
                  <div className="mt-2 p-2.5 rounded-lg bg-black/60 border border-neutral-800 font-mono text-[10px] text-neutral-400 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral-500 font-bold">RAW TRACE:</span>
                      <button
                        type="button"
                        onClick={handleCopyErrorText}
                        className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors cursor-pointer"
                      >
                        {copiedError ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedError ? 'کپی شد' : 'کپی خطا'}</span>
                      </button>
                    </div>
                    <pre className="overflow-x-auto whitespace-pre-wrap text-rose-300/90 leading-tight">
                      {diagnostic.technicalDetails}
                    </pre>
                  </div>
                )}
              </div>

              {/* Direct Corrective Action Buttons */}
              <div className="pt-2 flex items-center gap-2 flex-wrap border-t border-rose-900/40">
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="px-3.5 py-1.5 rounded-lg font-bold text-xs bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>تلاش دوباره هوشمند</span>
                  </button>
                )}

                {onOpenApiSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenApiSettings();
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg font-bold text-xs bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-amber-600/40 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Key className="w-3.5 h-3.5 text-amber-400" />
                    <span>تنظیم کلیدهای API (اسلات ۱ تا ۳)</span>
                  </button>
                )}

                {onOpenSubscription && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenSubscription();
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg font-bold text-xs bg-purple-900/60 hover:bg-purple-800 text-purple-200 border border-purple-700/50 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-purple-300" />
                    <span>تمدید یا ارتقای اشتراک</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Live Translation Segments Stream */}
          {liveSegments && liveSegments.length > 0 && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-neutral-400">
                <span className="flex items-center gap-1.5 font-medium text-neutral-300">
                  <FileText className="w-3.5 h-3.5 text-neutral-400" />
                  <span>قطعات ترجمه شده زنده ({liveSegments.length} قطعه):</span>
                </span>
                <span className="font-mono text-[11px]">
                  {liveSegments[liveSegments.length - 1].end_time}
                </span>
              </div>

              <div
                id="translation-modal-live-segments"
                className="max-h-44 overflow-y-auto space-y-2 p-3 bg-neutral-900/90 rounded-xl border border-neutral-800 text-xs divide-y divide-neutral-800/60"
              >
                {liveSegments.map((seg) => (
                  <div key={seg.id} className="pt-2 first:pt-0 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-neutral-500 font-mono">
                      <span className="flex items-center gap-1 text-blue-400 font-semibold">
                        <Clock className="w-3 h-3" />
                        <span>
                          {seg.start_time} - {seg.end_time} ({seg.duration_seconds.toFixed(2)}s)
                        </span>
                      </span>
                      {seg.apiUsed && (
                        <span className="text-neutral-400">API {seg.apiUsed}</span>
                      )}
                    </div>
                    <p className="text-neutral-200 text-right leading-relaxed font-medium">
                      {seg.persian_text}
                    </p>
                    <p
                      dir={targetLanguage?.direction || 'ltr'}
                      className={`text-blue-300 ${
                        targetLanguage?.direction === 'rtl' ? 'text-right' : 'text-left'
                      } text-[11px] font-sans leading-relaxed`}
                    >
                      {seg.english_text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Optional Live Logs Collapsible */}
          {logs && logs.length > 0 && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setShowLogList(!showLogList)}
                className="text-[11px] text-neutral-400 hover:text-neutral-300 flex items-center gap-1 transition-colors cursor-pointer"
              >
                {showLogList ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                <span>مشاهده گزارش رویدادهای زنده ({logs.length} رویداد)</span>
              </button>

              {showLogList && (
                <div className="mt-1.5 p-2 bg-neutral-950/80 border border-neutral-800 rounded-lg max-h-32 overflow-y-auto space-y-1 font-mono text-[10px]">
                  {logs.slice(-8).map((l, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-neutral-400">
                      <span className="text-neutral-600 shrink-0">[{l.timestamp}]</span>
                      <span
                        className={
                          l.type === 'error'
                            ? 'text-rose-400 font-bold'
                            : l.type === 'warning'
                            ? 'text-amber-400'
                            : l.type === 'success'
                            ? 'text-emerald-400'
                            : 'text-neutral-300'
                        }
                      >
                        {l.message}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Modal Footer */}
          <div className="mt-5 pt-3.5 border-t border-neutral-800/80 flex items-center justify-between text-xs gap-3">
            <p className="text-neutral-400 text-[11px] leading-tight">
              {isExtracting
                ? '🔒 هوش مصنوعی در حال استخراج و تحلیل داده‌ها است؛ لطفاً تا پایان فرآیند پنجره را باز نگه دارید.'
                : isCompleted
                ? 'استخراج و ترجمه متن به اتمام رسید و پنجره بسته می‌شود.'
                : isError
                ? 'فرآیند متوقف شد؛ جزئیات خطا و راهکار تخصصی در کادر بالا درج گردیده است.'
                : 'لطفاً شکیبا باشید؛ سیستم در حال پردازش داده‌ها است.'}
            </p>

            <div className="flex items-center gap-2 shrink-0">
              {isCompleted ? (
                <button
                  type="button"
                  id="confirm-close-translation-modal"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg font-bold text-xs transition-colors cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm"
                >
                  مشاهده متن استخراج‌شده
                </button>
              ) : isError ? (
                <button
                  type="button"
                  id="confirm-close-translation-modal"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg font-bold text-xs transition-colors cursor-pointer bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700"
                >
                  بستن پنجره
                </button>
              ) : isExtracting ? (
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-blue-950/40 border border-blue-600/40 text-blue-300 text-xs font-medium select-none">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
                  <span>در حال پردازش صوتی...</span>
                </div>
              ) : (
                <button
                  type="button"
                  id="confirm-close-translation-modal"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg font-bold text-xs transition-colors cursor-pointer bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                >
                  بستن پنجره
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
