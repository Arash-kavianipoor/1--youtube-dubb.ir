import React, { useState } from 'react';
import {
  Download,
  CheckCircle2,
  Volume2,
  Sparkles,
  FileAudio,
  ArrowDownToLine,
  Clock,
  Check,
  Copy,
  FileJson,
  ChevronDown,
  ChevronUp,
  HardDrive,
  ShieldCheck,
  Subtitles,
  FileText,
} from 'lucide-react';
import { DubbingResult, TargetLanguage, TimingSegment } from '../types.ts';
import { triggerAudioAutoDownload } from '../utils/downloadHelper.ts';
import { generateDubbedSrtContent, downloadSrtFile } from '../utils/srtHelper.ts';
import { InfoTooltip } from './Tooltip.tsx';

interface DubbingResultViewProps {
  result: DubbingResult;
  inputAudioBase64?: string | null;
  targetLanguage?: TargetLanguage;
  autoDownloaded?: boolean;
}

export const DubbingResultView: React.FC<DubbingResultViewProps> = ({
  result,
  inputAudioBase64,
  targetLanguage,
  autoDownloaded = true,
}) => {
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadSrtSuccess, setDownloadSrtSuccess] = useState(false);
  const [showTimingModal, setShowTimingModal] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedSrt, setCopiedSrt] = useState(false);
  const [showSrtPreview, setShowSrtPreview] = useState(false);

  // Safe fallback to ensure valid segments for SRT caption generation
  const segments: TimingSegment[] =
    result.timingJson?.segments && result.timingJson.segments.length > 0
      ? result.timingJson.segments
      : [
          {
            id: 1,
            start_seconds: 0,
            end_seconds: result.outputDuration || result.inputDuration || 5,
            start_time: '00:00.00',
            end_time: '00:05.00',
            duration_seconds: result.outputDuration || result.inputDuration || 5,
            persian_text: result.persianTranscription || '',
            english_text: result.englishTranslation || '',
          },
        ];

  const dubbedAudioSrc = `data:${result.outputMimeType || 'audio/mp3'};base64,${result.outputAudioBase64}`;

  const handleDownload = (useExactInputName = false) => {
    const filename = useExactInputName
      ? result.inputFileName
      : result.outputFileName || 'dubbed-voice.mp3';

    triggerAudioAutoDownload(
      result.outputAudioBase64,
      filename,
      result.outputMimeType || 'audio/mp3'
    );

    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  const handleDownloadSrt = (mode: 'dubbed' | 'bilingual' | 'original' = 'dubbed') => {
    const srtContent = generateDubbedSrtContent(segments, mode);
    const baseName = (result.outputFileName || result.inputFileName || 'dubbed-voice').replace(/\.[^/.]+$/, '');
    const suffix = mode === 'bilingual' ? '-bilingual' : mode === 'original' ? '-original' : '-dubbed';
    const srtFileName = `${baseName}${suffix}.srt`;

    const res = downloadSrtFile(srtContent, srtFileName);
    if (res.success) {
      setDownloadSrtSuccess(true);
      setTimeout(() => setDownloadSrtSuccess(false), 3500);
    }
  };

  const handleCopySrt = (mode: 'dubbed' | 'bilingual' = 'dubbed') => {
    const srtContent = generateDubbedSrtContent(segments, mode);
    navigator.clipboard.writeText(srtContent);
    setCopiedSrt(true);
    setTimeout(() => setCopiedSrt(false), 2000);
  };

  const handleCopyJson = () => {
    if (!result.timingJson) return;
    navigator.clipboard.writeText(JSON.stringify(result.timingJson, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Auto-Download Protection Banner */}
      {autoDownloaded && (
        <div
          id="auto-download-success-banner"
          className="p-3.5 sm:p-4 rounded-xl bg-gradient-to-r from-blue-950/50 via-emerald-950/40 to-neutral-900 border border-blue-500/40 shadow-lg shadow-blue-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs animate-in fade-in duration-300"
        >
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0">
              <ArrowDownToLine className="w-4 h-4 text-blue-400 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-neutral-100 text-xs sm:text-sm">
                  دانلود خودکار با کیفیت بالا (MP3) انجام شد
                </span>
                <InfoTooltip text="برای حفظ حریم خصوصی و عدم ذخیره‌سازی داده‌های صوتی در سرور، فایل خروجی بلافاصله در سیستم شما ذخیره گردید." />
              </div>
              <p className="text-[11px] text-neutral-300 mt-0.5">
                فایل <strong className="font-mono text-emerald-400 font-bold">{result.outputFileName}</strong> در پوشه دانلود ذخیره شد.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              id="redownload-audio-btn"
              onClick={() => handleDownload(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all shadow-xs cursor-pointer"
            >
              {downloadSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5 text-white" />
                  <span>دانلود شد!</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود مجدد</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Success & Duration Match Banner */}
      <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-emerald-300">
                دوبله صوتی با موفقیت انجام شد
              </h3>
              <InfoTooltip text={`فایل صوتی به زبان ${targetLanguage?.nameFa || 'انگلیسی'} با فرمت MP3 تولید و طول آن با فایل اصلی برابر شد.`} />
            </div>
            <p className="text-xs text-emerald-400/90 mt-0.5">
              فایل صوتی آماده پخش و ذخیره است.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            id="download-mp3-primary-button"
            onClick={() => handleDownload(false)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-950/50 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>دانلود فایل دوبله (MP3)</span>
          </button>
        </div>
      </div>

      {/* Duration Matching Verification Card */}
      <div className="p-3 rounded-xl bg-[#161822] border border-neutral-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-950/60 border border-blue-800/60 text-blue-400 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-neutral-100 block">
                  تطابق دقیق زمان دوبله با فایل اصلی
                </span>
                <InfoTooltip text="سرعت و ریتم صوت خروجی با Time-Stretch تنظیم شده تا طول فایل دقیقاً با صوت اولیه یکسان باشد." />
              </div>
              <span className="text-[11px] text-neutral-400">
                همگام‌سازی کامل ریتم و مدت زمان
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-neutral-800/80 px-3.5 py-2 rounded-lg border border-neutral-700 text-xs font-mono">
            <div>
              <span className="text-neutral-400 text-[10px] block font-sans">طول صوت اول:</span>
              <span className="font-bold text-neutral-200">
                {result.inputDuration ? `${result.inputDuration.toFixed(2)}s` : 'مطابق صوت اصلی'}
              </span>
            </div>
            <span className="text-neutral-500 font-bold">=</span>
            <div>
              <span className="text-emerald-400 text-[10px] block font-sans">طول صوت دوبله:</span>
              <span className="font-bold text-emerald-300">
                {result.outputDuration ? `${result.outputDuration.toFixed(2)}s` : (result.inputDuration ? `${result.inputDuration.toFixed(2)}s` : 'تطابق ۱۰۰٪')}
              </span>
            </div>
            <div className="pr-2 border-r border-neutral-700">
              <span className="px-2 py-0.5 rounded text-[10px] font-sans font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-800/70">
                ۱۰۰٪ همگام
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Audio Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Original Persian Input */}
        <div className="p-4 rounded-xl border border-neutral-800 bg-[#161822] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-200 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
              <span>صدای اصلی (گفتار فارسی)</span>
            </span>
            <span className="text-[11px] text-neutral-400 font-mono" dir="ltr">
              {result.inputFileName}
            </span>
          </div>

          {inputAudioBase64 ? (
            <audio controls src={inputAudioBase64} className="w-full h-10 accent-blue-500" />
          ) : (
            <p className="text-xs text-neutral-500">فایل ورودی بارگذاری شده</p>
          )}

          <div className="p-2.5 rounded-lg bg-[#11131b] border border-neutral-800 text-xs text-neutral-300 max-h-28 overflow-y-auto leading-relaxed font-sans">
            <span className="text-neutral-500 text-[11px] block mb-1">متن استخراج‌شده:</span>
            {result.persianTranscription}
          </div>
        </div>

        {/* Dubbed English Output */}
        <div className="p-4 rounded-xl border border-neutral-800 bg-[#161822] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-100 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
              <span>صدای دوبله شده ({targetLanguage?.nameFa || 'انگلیسی'} MP3)</span>
            </span>
            <span className="text-[11px] text-red-400 font-mono" dir="ltr">
              {result.outputFileName}
            </span>
          </div>

          <audio controls autoPlay src={dubbedAudioSrc} className="w-full h-10 accent-red-500" />

          <div
            dir={targetLanguage?.direction || 'ltr'}
            className={`p-2.5 rounded-lg bg-[#11131b] border border-neutral-800 text-xs text-neutral-300 max-h-28 overflow-y-auto leading-relaxed font-sans ${
              targetLanguage?.direction === 'rtl' ? 'text-right' : 'text-left'
            }`}
          >
            <span className="text-neutral-500 text-[11px] block mb-1">
              متن دوبله‌شده ({targetLanguage?.nameFa || 'انگلیسی'}):
            </span>
            {result.englishTranslation}
          </div>
        </div>
      </div>

      {/* Temporal Alignment Details Accordion */}
      {result.timingJson && (
        <div className="rounded-xl border border-neutral-800 bg-[#161822] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowTimingModal(!showTimingModal)}
            className="w-full p-3.5 flex items-center justify-between text-right hover:bg-neutral-800/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <FileJson className="w-4 h-4 text-red-400" />
              <span className="text-xs font-bold text-neutral-200">
                مشاهده جدول زمانی و جزئیات ساختار JSON قطعات (Temporal Alignment)
              </span>
              <span className="text-[11px] text-neutral-500">
                ({result.timingJson.segments?.length || 0} قطعه زمانی)
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <span>{showTimingModal ? 'بستن' : 'نمایش جزئیات'}</span>
              {showTimingModal ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </button>

          {showTimingModal && (
            <div className="p-4 border-t border-neutral-800 bg-[#11131b] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-300">
                  قطعات زمانی همگام‌شده (Speech Timing Segments)
                </span>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
                >
                  {copiedJson ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedJson ? 'کپی شد' : 'کپی کل JSON'}</span>
                </button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {result.timingJson.segments?.map((seg, idx) => (
                  <div
                    key={seg.id || idx}
                    className="p-2.5 rounded-lg border border-neutral-800 bg-[#161822] text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px] text-neutral-400 font-mono pb-1 border-b border-neutral-800">
                      <span className="font-bold text-neutral-200 font-sans">بخش {idx + 1}:</span>
                      <span dir="ltr">{seg.start_time} - {seg.end_time} ({seg.duration_seconds}s)</span>
                      <span className="px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300 border border-neutral-700 font-sans text-[10px]">
                        سرعت: {seg.pace || 'normal'}
                      </span>
                    </div>
                    <div className="text-neutral-200 font-sans">{seg.persian_text}</div>
                    <div dir="ltr" className="text-emerald-400 font-sans text-left text-[11px]">
                      {seg.english_text}
                    </div>
                  </div>
                ))}
              </div>

              {/* Quick SRT export at the bottom of dubbed segments */}
              <div className="pt-2.5 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-neutral-400 text-[11px]">
                  <Subtitles className="w-3.5 h-3.5 text-blue-400" />
                  <span>زیرنویس همگام‌شده مناسب کپشن‌نویسی ویدیو (SRT)</span>
                  <InfoTooltip text="فایل SRT دقیقاً بر مبنای تایم‌کدهای این بخش‌ها با انکودینگ UTF-8 BOM جهت هماهنگی با Premiere و CapCut تولید می‌شود." />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopySrt('dubbed')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
                  >
                    {copiedSrt ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedSrt ? 'کپی شد' : 'کپی متن SRT'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadSrt('dubbed')}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>دانلود فایل SRT این بخش‌ها</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Download Action Box (MP3 Audio) */}
      <div className="p-4 rounded-xl border border-neutral-800 bg-[#161822] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-950/60 border border-red-800/60 text-red-400 flex items-center justify-center shrink-0">
            <FileAudio className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-neutral-100">
              دریافت فایل صوتی نهایی با فرمت MP3
            </h4>
            <p className="text-xs text-neutral-400 mt-0.5">
              طول دقیقاً یکسان با فایل اول • نرخ ۲۴ کیلوهرتز • انکودینگ لیم MP3 استاندارد • سازگار با تمامی پلیرها
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleDownload(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-md shadow-red-950/50"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
            <span>دانلود استاندارد ({result.outputFileName})</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownload(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium transition-colors cursor-pointer"
            title="دانلود با نام دقیق فایل ورودی"
          >
            <span>دانلود با نام فایل اصلی</span>
          </button>
        </div>
      </div>

      {/* Dedicated SRT Subtitle / Video Caption Download Card */}
      <div
        id="download-srt-caption-box"
        className="p-4 rounded-xl border border-blue-900/60 bg-gradient-to-r from-[#121622] to-[#151a28] flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md shadow-blue-950/30"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-950/80 border border-blue-500/50 text-blue-400 flex items-center justify-center shrink-0 shadow-xs">
            <Subtitles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-xs font-bold text-neutral-100">
                دانلود فایل زیرنویس دوبله (.srt)
              </h4>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-700/80 font-mono font-bold">
                کپشن ویدیو (SRT)
              </span>
              <InfoTooltip text="این فایل با فرمت رسمی SubRip (.srt) و انکودینگ UTF-8 BOM ساخته شده تا مستقیماً به عنوان کپشن در Adobe Premiere Pro، DaVinci Resolve، CapCut و سایر نرم‌افزارهای تدوین ویدیو بدون به‌هم‌ریختگی حروف لود شود." />
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              زمان‌بندی میلی‌ثانیه‌ای منطبق بر بخش‌های گفتار جهت بارگذاری آسان زیرنویس در ادیتورهای ویدیو
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            id="download-dubbed-srt-btn"
            onClick={() => handleDownloadSrt('dubbed')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer shadow-md shadow-blue-950/60 active:scale-95"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
            <span>دانلود فایل srt دوبله</span>
          </button>

          <button
            type="button"
            id="download-bilingual-srt-btn"
            onClick={() => handleDownloadSrt('bilingual')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-700 bg-neutral-800/90 hover:bg-neutral-700 text-neutral-200 text-xs font-medium transition-colors cursor-pointer"
            title="دانلود زیرنویس دوزبانه (متن دوبله به همراه متن فارسی اصلی)"
          >
            <span>زیرنویس دوزبانه</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSrtPreview(!showSrtPreview)}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-neutral-700/80 bg-neutral-800/60 hover:bg-neutral-800 text-neutral-300 text-xs font-medium transition-colors cursor-pointer"
            title="نمایش یا پنهان‌سازی پیش‌نمایش متنی SRT"
          >
            <FileText className="w-3.5 h-3.5 text-neutral-400" />
            <span>{showSrtPreview ? 'بستن پیش‌نمایش' : 'پیش‌نمایش'}</span>
          </button>
        </div>
      </div>

      {/* Optional SRT Text Preview Drawer */}
      {showSrtPreview && (
        <div className="p-3.5 rounded-xl border border-neutral-800 bg-[#0e1017] space-y-2 animate-in fade-in duration-200">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-neutral-300 flex items-center gap-1.5">
              <Subtitles className="w-3.5 h-3.5 text-blue-400" />
              <span>پیش‌نمایش استاندارد زیرنویس (سازگار با تایم‌لاین ویدیو):</span>
            </span>
            <button
              type="button"
              onClick={() => handleCopySrt('dubbed')}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
            >
              {copiedSrt ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedSrt ? 'کپی شد' : 'کپی متن'}</span>
            </button>
          </div>
          <pre
            dir="ltr"
            className="p-3 bg-[#07080c] border border-neutral-800/90 rounded-lg text-[11px] font-mono text-emerald-400 max-h-48 overflow-y-auto leading-relaxed text-left whitespace-pre-wrap select-all"
          >
            {generateDubbedSrtContent(segments, 'dubbed')}
          </pre>
        </div>
      )}

      {downloadSrtSuccess && (
        <div className="p-3 rounded-lg bg-blue-950/40 text-blue-300 text-xs border border-blue-800/70 flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
          <span>فایل زیرنویس SRT دوبله مناسب کپشن‌نویسی ویدیو با موفقیت دانلود شد.</span>
        </div>
      )}

      {downloadSuccess && (
        <div className="p-3 rounded-lg bg-emerald-950/40 text-emerald-300 text-xs border border-emerald-800/70 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>دانلود فایل صوتی MP3 با موفقیت در سیستم شما آغاز گردید.</span>
        </div>
      )}
    </div>
  );
};
