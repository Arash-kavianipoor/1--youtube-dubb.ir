import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Layers,
  FileAudio,
  CheckCircle2,
  X,
  Clock,
  Info,
  BookOpen,
  ExternalLink,
} from 'lucide-react';
import { InfoTooltip } from './Tooltip.tsx';

interface StartupWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenGuide?: () => void;
}

export const StartupWarningModal: React.FC<StartupWarningModalProps> = ({
  isOpen,
  onClose,
  onOpenGuide,
}) => {
  const [dontShowAgain, setDontShowAgain] = useState(false);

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

  const handleConfirm = () => {
    if (dontShowAgain) {
      try {
        localStorage.setItem('3niaz_startup_warning_dismissed', 'true');
      } catch (e) {
        console.warn('Cannot write to localStorage', e);
      }
    }
    onClose();
  };

  return (
    <div
      id="startup-warning-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 cursor-pointer"
      dir="rtl"
    >
      <div
        id="startup-warning-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#12141d] border border-amber-500/40 rounded-2xl shadow-2xl shadow-black/80 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 cursor-default"
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-amber-950/70 via-neutral-900 to-neutral-900 px-5 py-4 border-b border-amber-500/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-400 animate-pulse" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-neutral-100 flex items-center gap-2">
                <span>توصیه‌های مهم قبل از دوبله</span>
              </h2>
              <p className="text-[11px] sm:text-xs text-neutral-400 mt-0.5">
                راهنمای پایداری پردازش صوت (تا ۱ ساعت)
              </p>
            </div>
          </div>

          <button
            type="button"
            id="close-startup-warning-btn"
            onClick={handleConfirm}
            className="w-8 h-8 rounded-lg text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="بستن"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-3 max-h-[75vh] overflow-y-auto custom-scrollbar text-xs leading-relaxed text-neutral-300">
          {/* Card 1: Keeping studio tab open while closing unrelated apps */}
          <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-600/30 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
              <Layers className="w-4 h-4" />
            </div>
            <div className="space-y-1 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-amber-300 text-xs sm:text-sm">
                  ۱. باز نگه داشتن پنجره استودیو (بستن تب‌های متفرقه)
                </h3>
                <InfoTooltip text="در طول استخراج و دوبله هوشمند، این پنجره را نبندید تا اطلاعات متنی و فایلی حفظ گردد. بستن سایر تب‌های سنگین متفرقه به تسریع سیستم کمک می‌کند." />
              </div>
              <p className="text-[12px] text-neutral-300 leading-normal">
                در حین فرآیند استخراج و سنتز صدا، <strong className="text-amber-200">این پنجره را نبندید</strong>. جهت افزایش سرعت، تنها تب‌ها و برنامه‌های متفرقه و سنگین دیگر را ببندید.
              </p>
            </div>
          </div>

          {/* Card 2: Preferred formats AAC & MP3 */}
          <div className="p-3 rounded-xl bg-blue-950/20 border border-blue-600/30 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-300 flex items-center justify-center shrink-0 mt-0.5">
              <FileAudio className="w-4 h-4" />
            </div>
            <div className="space-y-1 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-blue-300 text-xs sm:text-sm">
                  ۲. فرمت بهینه: MP3 یا AAC
                </h3>
                <InfoTooltip text="از آپلود ویدیوهای سنگین یا WAV خام چندصد مگابایتی پرهیز کنید تا تبدیل و پردازش در حداکثر سرعت انجام شود." />
              </div>
              <p className="text-[12px] text-neutral-300 leading-normal">
                فایل ورودی را با فرمت فشرده <span className="font-mono font-bold text-blue-400">MP3</span> یا <span className="font-mono font-bold text-blue-400">AAC</span> (زیر ۲۵ مگابایت) انتخاب کنید.
              </p>
            </div>
          </div>

          {/* Card 3: 3 Keys rotation for up to 1 hour */}
          <div className="p-3 rounded-xl bg-neutral-900/90 border border-neutral-800 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-neutral-800 border border-neutral-700 text-neutral-300 flex items-center justify-center shrink-0 mt-0.5">
              <Clock className="w-4 h-4" />
            </div>
            <div className="space-y-1 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-neutral-200 text-xs sm:text-sm">
                  ۳. پایداری تا ۱ ساعت با ۳ کلید
                </h3>
                <InfoTooltip text="سیستم به صورت خودکار سهمیه زمانی را بین ۳ کلید موازی چرخش می‌دهد تا فایل‌های طولانی بدون وقفه دوبله شوند." />
              </div>
              <p className="text-[12px] text-neutral-400 leading-normal">
                چرخش خودکار بین ۳ کلید، امکان دوبله پایدار تا ۱ ساعت را فراهم می‌کند.
              </p>
            </div>
          </div>

          {/* Don't show again checkbox */}
          <div className="pt-2 flex items-center gap-2 select-none">
            <input
              type="checkbox"
              id="dont-show-startup-warning-checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="w-4 h-4 rounded bg-neutral-900 border-neutral-700 text-amber-500 focus:ring-amber-500/30 cursor-pointer"
            />
            <label
              htmlFor="dont-show-startup-warning-checkbox"
              className="text-xs text-neutral-400 cursor-pointer hover:text-neutral-300"
            >
              این پیام را در دفعات بعدی نمایش نده (ذخیره در مرورگر)
            </label>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-neutral-950/80 border-t border-neutral-800/80 flex items-center justify-between gap-3">
          <span
            id="startup-warning-guide-link"
            role="button"
            tabIndex={0}
            onClick={() => {
              onClose();
              if (onOpenGuide) {
                onOpenGuide();
              } else {
                if (window.history.pushState) {
                  window.history.pushState(null, '', '/guide');
                }
                window.dispatchEvent(new PopStateEvent('popstate'));
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClose();
                if (onOpenGuide) {
                  onOpenGuide();
                } else {
                  if (window.history.pushState) {
                    window.history.pushState(null, '', '/guide');
                  }
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              }
            }}
            className="text-[11px] text-amber-400 hover:text-amber-300 hover:underline flex items-center gap-1.5 transition-colors cursor-pointer group underline-offset-4 decoration-amber-600/60 hover:decoration-amber-400 select-none py-1 px-1.5 rounded-lg hover:bg-amber-500/10"
            title="مشاهده صفحه اختصاصی راهنمای گام‌به‌گام دوبله برای یوتیوبرها"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform shrink-0" />
            <span className="font-semibold text-amber-300 group-hover:text-amber-200">
              راهنمای گام‌به‌گام دوبله
            </span>
            <ExternalLink className="w-3 h-3 text-amber-400/80 opacity-70 group-hover:opacity-100 shrink-0" />
          </span>

          <button
            type="button"
            id="confirm-startup-warning-button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-black font-bold text-xs shadow-lg shadow-amber-950/50 transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>متوجه شدم، شروع</span>
          </button>
        </div>
      </div>
    </div>
  );
};
