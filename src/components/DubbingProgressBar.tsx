import React from 'react';
import {
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Terminal,
  Cpu,
  ArrowRightLeft,
  Sparkles,
} from 'lucide-react';
import { DubbingProcessLog, TimingSegment, ApiHandoverEvent } from '../types.ts';
import { InfoTooltip } from './Tooltip.tsx';

interface DubbingProgressBarProps {
  isDubbing: boolean;
  progressPercent: number;
  currentStage: string;
  logs: DubbingProcessLog[];
  activeApi?: number;
  liveSegments?: TimingSegment[];
  handovers?: ApiHandoverEvent[];
}

export const DubbingProgressBar: React.FC<DubbingProgressBarProps> = ({
  isDubbing,
  progressPercent,
  currentStage,
  logs,
  activeApi,
  liveSegments,
  handovers,
}) => {
  const steps = [
    { label: 'آماده‌سازی متن و گوینده', minPercent: 15 },
    { label: 'سنتز صدا با هوش مصنوعی', minPercent: 45 },
    { label: 'تطابق زمانی دقیق (SOLA)', minPercent: 75 },
    { label: 'کدگذاری فایل MP3', minPercent: 90 },
    { label: 'تکمیل ۱۰۰٪ و دانلود', minPercent: 100 },
  ];

  const hasHandovers = handovers && handovers.length > 0;

  return (
    <div className="space-y-4">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2">
          {isDubbing ? (
            <Loader2 className="w-5 h-5 text-red-500 animate-spin" />
          ) : progressPercent === 100 ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-neutral-500" />
          )}
          <span className="text-sm font-bold text-neutral-200">
            {currentStage || 'در انتظار شروع پروسه دوبله'}
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap justify-end">
          {hasHandovers && (
            <span
              id="handover-pill-badge"
              className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-amber-950/80 text-amber-300 border border-amber-600/80 font-medium shadow-xs"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>{handovers.length} انتقال خودکار API</span>
            </span>
          )}

          {activeApi && (
            <span
              id="active-api-badge"
              className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border font-medium shadow-xs transition-colors ${
                hasHandovers
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/80'
                  : 'bg-neutral-800 text-neutral-200 border-neutral-700'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-red-400" />
              <span>
                API فعال: شماره {activeApi}
                {hasHandovers && (
                  <span className="text-emerald-400 font-bold mr-1">
                    (ادامه هوشمند ترجمه از نقطه شکست)
                  </span>
                )}
              </span>
            </span>
          )}

          <span className="text-base font-bold font-mono text-neutral-100">
            {progressPercent}٪
          </span>
        </div>
      </div>

      {/* Progress Bar Track */}
      <div className="w-full bg-neutral-800/80 rounded-full h-3 overflow-hidden border border-neutral-700/80">
        <div
          className="bg-[#FF0000] h-full rounded-full transition-all duration-500 ease-out relative shadow-sm shadow-red-500/50"
          style={{ width: `${progressPercent}%` }}
        >
          {isDubbing && (
            <div className="absolute inset-0 bg-white/30 animate-pulse" />
          )}
        </div>
      </div>

      {/* Step Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-xs">
        {steps.map((step, idx) => {
          const isPassed = progressPercent >= step.minPercent;
          const isCurrent =
            progressPercent < step.minPercent &&
            (idx === 0 || progressPercent >= steps[idx - 1].minPercent);

          return (
            <div
              key={idx}
              className={`p-2 rounded-xl border text-center transition-colors ${
                isPassed
                  ? 'border-emerald-800/80 bg-emerald-950/40 text-emerald-300 font-semibold'
                  : isCurrent && isDubbing
                  ? 'border-red-500 bg-red-950/40 text-red-200 font-semibold shadow-xs'
                  : 'border-neutral-800 bg-[#161822] text-neutral-500'
              }`}
            >
              <div className="flex items-center justify-center gap-1.5">
                {isPassed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                {isCurrent && isDubbing && <Loader2 className="w-3 h-3 animate-spin text-red-400 shrink-0" />}
                <span>{step.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Translation Stream & API Handover Box */}
      {((liveSegments && liveSegments.length > 0) || (isDubbing && progressPercent >= 20)) && (
        <div
          id="live-translation-stream-box"
          className="p-4 rounded-xl border border-neutral-800 bg-[#0e1017] space-y-3 shadow-md"
        >
          {/* Header of the live box */}
          <div className="flex items-center justify-between border-b border-neutral-800/80 pb-2.5 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                {isDubbing && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                )}
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <h4 className="text-xs font-bold text-neutral-200">
                باکس زنده پیش‌نمایش و جریان ترجمه (Live Translation Stream & Handover)
              </h4>
            </div>

            <div className="flex items-center gap-2">
              {liveSegments && liveSegments.length > 0 && (
                <span className="text-[11px] font-mono text-neutral-400">
                  {liveSegments.length} قطعه همگام‌شده
                </span>
              )}
              {isDubbing && (
                <span className="text-[11px] text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-md flex items-center gap-1 font-medium">
                  <Sparkles className="w-3 h-3 text-emerald-400 animate-spin" />
                  <span>دریافت و رله زنده</span>
                </span>
              )}
            </div>
          </div>

          {/* Handover Alert Cards if any */}
          {hasHandovers && (
            <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-600/70 text-amber-200 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>رله و انتقال هوشمند شیفت ترجمه (Smart Handover Active):</span>
              </div>
              {handovers.map((h, hIdx) => (
                <p key={hIdx} className="leading-relaxed text-[11px] text-neutral-300 pr-5">
                  • کلید API شماره <strong className="text-amber-400">{h.fromApi}</strong> در قطعه شماره <strong className="text-amber-400">{h.atSegmentId}</strong> متوقف شد ({h.reason}). <strong className="text-emerald-400 font-semibold">ترجمه قطعات قبلی حفظ گردید</strong> و کلید API شماره <strong className="text-emerald-400 font-semibold">{h.toApi}</strong> دقیقاً از نقطه شکست تحویل گرفت و ترجمه را بدون توقف ادامه داد.
                </p>
              ))}
            </div>
          )}

          {/* List of translated segments */}
          <div className="max-h-60 overflow-y-auto space-y-2 pr-1 text-xs">
            {liveSegments && liveSegments.length > 0 ? (
              liveSegments.map((seg, sIdx) => {
                const handoverBefore = handovers?.find((h) => h.atSegmentId === seg.id);

                return (
                  <React.Fragment key={seg.id || sIdx}>
                    {handoverBefore && (
                      <div className="my-1.5 py-1 px-3 rounded-lg bg-amber-950/70 border border-amber-500/70 text-amber-200 text-[11px] flex items-center justify-between font-medium">
                        <div className="flex items-center gap-1.5">
                          <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>
                            نقطه شکست و انتقال خودکار: کلید {handoverBefore.fromApi} ⬅ ادامه ترجمه از قطعه {handoverBefore.atSegmentId} با کلید {handoverBefore.toApi}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-amber-400">
                          [{handoverBefore.timestamp}]
                        </span>
                      </div>
                    )}
                    <div className="p-2.5 rounded-lg bg-[#141620] border border-neutral-800 hover:border-neutral-700 transition-colors space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] flex-wrap gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-neutral-200">
                            قطعه {seg.id}
                          </span>
                          <span className="font-mono text-neutral-500 text-[10px]">
                            {seg.start_time} ➔ {seg.end_time} ({seg.duration_seconds.toFixed(1)}s)
                          </span>
                        </div>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-md border font-medium ${
                            seg.apiUsed === 1
                              ? 'bg-blue-950/60 text-blue-300 border-blue-800/70'
                              : seg.apiUsed === 2
                              ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/70'
                              : 'bg-purple-950/60 text-purple-300 border-purple-800/70'
                          }`}
                        >
                          تکمیل با API شماره {seg.apiUsed || 1}
                        </span>
                      </div>

                      {/* Persian & English text */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1 border-t border-neutral-800/60">
                        <div className="text-neutral-300 leading-relaxed font-sans text-right">
                          <span className="text-neutral-500 ml-1 text-[10px]">فارسی:</span>
                          {seg.persian_text}
                        </div>
                        <div className="text-emerald-400 leading-relaxed font-sans text-left" dir="ltr">
                          <span className="text-neutral-500 mr-1 text-[10px]">English:</span>
                          {seg.english_text || (
                            <span className="italic text-neutral-500">در حال دریافت ترجمه...</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })
            ) : (
              <div className="py-6 text-center text-xs text-neutral-400 space-y-2">
                <Loader2 className="w-5 h-5 text-red-500 animate-spin mx-auto" />
                <p>در حال ارسال صوت و استخراج قطعات؛ جریان زنده ترجمه اینجا نمایش داده خواهد شد...</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Event Logs & Rate-limit failover terminal */}
      {logs.length > 0 && (
        <div className="mt-3 pt-3 border-t border-neutral-800">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-300">
              <Terminal className="w-3.5 h-3.5 text-red-400" />
              <span>لاگ رویدادها</span>
              <InfoTooltip text="گزارش زنده عملیات پردازش و تغییر خودکار کلیدهای API در صورت بروز محدودیت نرخ (Rate-Limit)." />
            </div>
            <span className="text-[11px] font-mono text-neutral-500">
              {logs.length} رویداد
            </span>
          </div>

          <div className="bg-[#090a0d] border border-neutral-800 text-neutral-200 font-mono text-xs rounded-xl p-3 max-h-40 overflow-y-auto space-y-1.5 text-right dir-rtl">
            {logs.map((log, index) => (
              <div key={index} className="flex items-start gap-2 leading-relaxed">
                <span className="text-neutral-500 text-[10px] shrink-0 pt-0.5 font-sans">
                  [{log.timestamp}]
                </span>
                <span
                  className={`text-[11px] ${
                    log.type === 'error'
                      ? 'text-rose-400 font-bold'
                      : log.type === 'warning'
                      ? 'text-amber-300 font-medium'
                      : log.type === 'success'
                      ? 'text-emerald-400 font-medium'
                      : 'text-neutral-300'
                  }`}
                >
                  {log.type === 'warning' && '⚠️ '}
                  {log.type === 'success' && '✓ '}
                  {log.type === 'error' && '✕ '}
                  {log.message}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
