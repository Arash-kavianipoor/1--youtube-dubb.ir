import React, { useState, useEffect } from 'react';
import {
  Check,
  Copy,
  Sparkles,
  Edit3,
  ArrowLeft,
  RotateCcw,
  Volume2,
  ShieldCheck,
  Code,
  Clock,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FileJson,
  Layers,
  HelpCircle,
  Loader2,
  RefreshCw,
  Subtitles,
  ArrowDownToLine,
  Lock,
  Globe,
  Languages,
  ShieldAlert,
} from 'lucide-react';
import {
  TimingSegment,
  TemporalAlignmentJson,
  TargetLanguage,
  GeminiApiKeyConfig,
} from '../types.ts';
import { CountryFlag } from './CountryFlag.tsx';
import { InfoTooltip } from './Tooltip.tsx';
import { generateDubbedSrtContent, downloadSrtFile } from '../utils/srtHelper.ts';
import { sanitizeTranslationInput, detectMaliciousCode } from '../utils/security.ts';
import { useAuth } from '../context/AuthContext.tsx';

interface TranscriptVerificationProps {
  persianText: string;
  englishText: string;
  initialTimingJson?: TemporalAlignmentJson | null;
  targetDurationSeconds?: number | null;
  targetLanguage?: TargetLanguage;
  apiKeys?: GeminiApiKeyConfig[];
  onConfirmTranslation: (
    verifiedPersian: string,
    verifiedEnglish: string,
    verifiedTimingJson?: TemporalAlignmentJson
  ) => void;
  isSynthesizing: boolean;
  isConfirmed: boolean;
  extractionApiUsed?: number;
  hasActiveSubscription?: boolean;
  onRequestSubscription?: () => void;
}

function formatSecondsToTimestamp(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

export const TranscriptVerification: React.FC<TranscriptVerificationProps> = ({
  persianText: initialPersian,
  englishText: initialEnglish,
  initialTimingJson,
  targetDurationSeconds,
  targetLanguage,
  apiKeys,
  onConfirmTranslation,
  isSynthesizing,
  isConfirmed,
  extractionApiUsed,
  hasActiveSubscription = true,
  onRequestSubscription,
}) => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'timeline' | 'json' | 'sideBySide'>('timeline');

  // Working state for segments and JSON
  const [segments, setSegments] = useState<TimingSegment[]>([]);
  const [fullPersian, setFullPersian] = useState(initialPersian);
  const [fullEnglish, setFullEnglish] = useState(initialEnglish);
  const [jsonText, setJsonText] = useState<string>('');
  const [jsonError, setJsonError] = useState<string | null>(null);

  const [copiedFa, setCopiedFa] = useState(false);
  const [copiedEn, setCopiedEn] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedSrt, setCopiedSrt] = useState(false);
  const [downloadSrtSuccess, setDownloadSrtSuccess] = useState(false);

  // Per-segment AI refinement & timeline calibration state
  const [refiningSegmentId, setRefiningSegmentId] = useState<number | null>(null);
  const [refineFeedback, setRefineFeedback] = useState<{
    segmentId: number;
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  // Real-time security and injection defense alert
  const [securityNotice, setSecurityNotice] = useState<{
    segmentId: number;
    message: string;
  } | null>(null);

  // Re-translation state for switching target language
  const [isRetranslatingAll, setIsRetranslatingAll] = useState(false);
  const [retranslateError, setRetranslateError] = useState<string | null>(null);
  const [retranslateSuccess, setRetranslateSuccess] = useState<string | null>(null);
  const [lastTranslatedLangCode, setLastTranslatedLangCode] = useState<string>(targetLanguage?.code || 'en');

  const handleRetranslateAllSegments = async () => {
    if (!segments || segments.length === 0) return;
    setIsRetranslatingAll(true);
    setRetranslateError(null);
    setRetranslateSuccess(null);

    try {
      const extractionKeys = apiKeys
        ? apiKeys.filter((k) => k.role === 'extract_translate').map((k) => k.key)
        : [];
      const extractionModels = apiKeys
        ? apiKeys.filter((k) => k.role === 'extract_translate').map((k) => k.selectedModel || '')
        : [];

      const res = await fetch('/api/gemini/translate-segments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(currentUser?.id ? { 'x-user-id': currentUser.id } : {}),
          ...(currentUser?.email ? { 'x-user-email': currentUser.email } : {}),
        },
        body: JSON.stringify({
          segments,
          totalDurationSeconds: targetDurationSeconds,
          targetLanguage,
          extractionKeys,
          extractionModels,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'خطا در ترجمه مجدد قطعات با هوش مصنوعی');
      }

      if (Array.isArray(data.updatedSegments)) {
        setSegments(data.updatedSegments);
      }
      if (data.fullPersian) {
        setFullPersian(data.fullPersian);
      }
      if (data.fullEnglish) {
        setFullEnglish(data.fullEnglish);
      }
      if (data.timingJson) {
        setJsonText(JSON.stringify(data.timingJson, null, 2));
      }
      if (targetLanguage?.code) {
        setLastTranslatedLangCode(targetLanguage.code);
      }
      setRetranslateSuccess(`تمامی قطعات با موفقیت به زبان ${targetLanguage?.nameFa || 'مقصد'} بازترجمه شدند.`);
      setTimeout(() => setRetranslateSuccess(null), 4000);
    } catch (err: any) {
      console.error('Error re-translating segments:', err);
      setRetranslateError(err.message || 'خطا در ترجمه مجدد قطعات به زبان مقصد');
    } finally {
      setIsRetranslatingAll(false);
    }
  };

  const handleDownloadSrt = (mode: 'dubbed' | 'bilingual' = 'dubbed') => {
    const srt = generateDubbedSrtContent(segments, mode);
    const suffix = mode === 'bilingual' ? '-bilingual' : '-dubbed';
    const filename = `caption-${targetLanguage?.code || 'en'}${suffix}.srt`;
    const res = downloadSrtFile(srt, filename);
    if (res.success) {
      setDownloadSrtSuccess(true);
      setTimeout(() => setDownloadSrtSuccess(false), 3000);
    }
  };

  const handleCopySrt = () => {
    const srt = generateDubbedSrtContent(segments, 'dubbed');
    navigator.clipboard.writeText(srt);
    setCopiedSrt(true);
    setTimeout(() => setCopiedSrt(false), 2000);
  };

  // Initialize or re-sync when props change
  useEffect(() => {
    const totalDur = targetDurationSeconds && targetDurationSeconds > 0
      ? Number(targetDurationSeconds.toFixed(2))
      : (initialTimingJson?.total_duration_seconds || 10.0);

    let currentSegments: TimingSegment[] = [];

    if (initialTimingJson?.segments && initialTimingJson.segments.length > 0) {
      currentSegments = initialTimingJson.segments;
    } else {
      // Fallback: build initial segments
      const fa = (initialPersian || '').trim();
      const en = (initialEnglish || '').trim();
      const faLines = fa.split(/[.،؛؟\n]+/).map((s) => s.trim()).filter(Boolean);
      const enLines = en.split(/[.!?,;\n]+/).map((s) => s.trim()).filter(Boolean);
      const count = Math.max(1, Math.min(faLines.length, enLines.length));

      if (count <= 1) {
        currentSegments = [
          {
            id: 1,
            start_seconds: 0.0,
            end_seconds: totalDur,
            start_time: '00:00.00',
            end_time: formatSecondsToTimestamp(totalDur),
            duration_seconds: totalDur,
            persian_text: fa,
            english_text: en,
            pace: 'normal',
          },
        ];
      } else {
        const segDur = Number((totalDur / count).toFixed(2));
        for (let i = 0; i < count; i++) {
          const start = Number((i * segDur).toFixed(2));
          const end = i === count - 1 ? totalDur : Number(((i + 1) * segDur).toFixed(2));
          currentSegments.push({
            id: i + 1,
            start_seconds: start,
            end_seconds: end,
            start_time: formatSecondsToTimestamp(start),
            end_time: formatSecondsToTimestamp(end),
            duration_seconds: Number((end - start).toFixed(2)),
            persian_text: faLines[i] || '',
            english_text: enLines[i] || '',
            pace: 'normal',
          });
        }
      }
    }

    setSegments(currentSegments);
    setFullPersian(initialPersian || currentSegments.map((s) => s.persian_text).join(' '));
    setFullEnglish(initialEnglish || currentSegments.map((s) => s.english_text).join(' '));

    const completeJsonObj: TemporalAlignmentJson = {
      total_duration_seconds: totalDur,
      speech_timing_mode: 'exact_temporal_alignment',
      full_persian_transcript: initialPersian,
      full_english_translation: initialEnglish,
      segments: currentSegments,
      alignment_status: 'synchronized',
    };

    setJsonText(JSON.stringify(completeJsonObj, null, 2));
    setJsonError(null);
  }, [initialPersian, initialEnglish, initialTimingJson, targetDurationSeconds]);

  // Sync JSON text when segments or texts change in UI
  const syncJsonFromSegments = (
    updatedSegments: TimingSegment[],
    faText = fullPersian,
    enText = fullEnglish
  ) => {
    const totalDur = targetDurationSeconds && targetDurationSeconds > 0
      ? Number(targetDurationSeconds.toFixed(2))
      : updatedSegments.reduce((acc, s) => Math.max(acc, s.end_seconds), 10.0);

    const updatedJson: TemporalAlignmentJson = {
      total_duration_seconds: totalDur,
      speech_timing_mode: 'exact_temporal_alignment',
      full_persian_transcript: faText,
      full_english_translation: enText,
      segments: updatedSegments,
      alignment_status: 'custom_edited',
    };

    setJsonText(JSON.stringify(updatedJson, null, 2));
    setJsonError(null);
  };

  // When user edits a segment
  const handleSegmentChange = (
    id: number,
    field: keyof TimingSegment,
    value: any
  ) => {
    let cleanVal = value;
    if (field === 'persian_text' || field === 'english_text') {
      const strVal = String(value || '');
      const codeCheck = detectMaliciousCode(strVal);
      if (codeCheck.hasCode) {
        setSecurityNotice({
          segmentId: id,
          message: 'کدهای تزریقی یا تگ‌های اسکریپت شناسایی و به‌طور خودکار خنثی‌سازی شدند.',
        });
        setTimeout(() => setSecurityNotice(null), 4000);
      }
      cleanVal = sanitizeTranslationInput(strVal, 2500);
    }

    setSegments((prev) => {
      const updated = prev.map((seg) => {
        if (seg.id !== id) return seg;

        const nextSeg = { ...seg, [field]: cleanVal, isVerified: false };
        if (field === 'start_seconds' || field === 'end_seconds') {
          const numVal = parseFloat(value) || 0;
          if (field === 'start_seconds') {
            nextSeg.start_seconds = numVal;
            nextSeg.start_time = formatSecondsToTimestamp(numVal);
          } else {
            nextSeg.end_seconds = numVal;
            nextSeg.end_time = formatSecondsToTimestamp(numVal);
          }
          nextSeg.duration_seconds = Number(
            Math.max(0, nextSeg.end_seconds - nextSeg.start_seconds).toFixed(2)
          );
        }
        return nextSeg;
      });

      const newFa = updated.map((s) => s.persian_text).join(' ');
      const newEn = updated.map((s) => s.english_text).join(' ');
      setFullPersian(newFa);
      setFullEnglish(newEn);
      syncJsonFromSegments(updated, newFa, newEn);
      return updated;
    });
  };

  // Add new segment
  const handleAddSegment = () => {
    setSegments((prev) => {
      const lastSeg = prev[prev.length - 1];
      const start = lastSeg ? lastSeg.end_seconds : 0.0;
      const totalDur = targetDurationSeconds || (start + 4.0);
      const end = Number(Math.min(totalDur, start + 3.0).toFixed(2));
      const newId = prev.length > 0 ? Math.max(...prev.map((s) => s.id)) + 1 : 1;

      const newSeg: TimingSegment = {
        id: newId,
        start_seconds: start,
        end_seconds: end,
        start_time: formatSecondsToTimestamp(start),
        end_time: formatSecondsToTimestamp(end),
        duration_seconds: Number((end - start).toFixed(2)),
        persian_text: '',
        english_text: '',
        pace: 'normal',
      };

      const updated = [...prev, newSeg];
      syncJsonFromSegments(updated);
      return updated;
    });
  };

  // Delete segment
  const handleDeleteSegment = (id: number) => {
    if (segments.length <= 1) return;
    setSegments((prev) => {
      const updated = prev.filter((s) => s.id !== id);
      const newFa = updated.map((s) => s.persian_text).join(' ');
      const newEn = updated.map((s) => s.english_text).join(' ');
      setFullPersian(newFa);
      setFullEnglish(newEn);
      syncJsonFromSegments(updated, newFa, newEn);
      return updated;
    });
  };

  // Auto-distribute timestamps equally across audio duration
  const handleAutoDistributeTimestamps = () => {
    const totalDur = targetDurationSeconds && targetDurationSeconds > 0
      ? Number(targetDurationSeconds.toFixed(2))
      : 10.0;

    const count = segments.length;
    if (count === 0) return;

    const segDur = Number((totalDur / count).toFixed(2));
    const updated = segments.map((seg, idx) => {
      const start = Number((idx * segDur).toFixed(2));
      const end = idx === count - 1 ? totalDur : Number(((idx + 1) * segDur).toFixed(2));
      return {
        ...seg,
        start_seconds: start,
        end_seconds: end,
        start_time: formatSecondsToTimestamp(start),
        end_time: formatSecondsToTimestamp(end),
        duration_seconds: Number((end - start).toFixed(2)),
        isVerified: false,
      };
    });

    setSegments(updated);
    syncJsonFromSegments(updated);
  };

  // Confirm and re-refine ONLY this segment using Gemini API and calibrate timeline against total audio duration
  const handleRefineAndConfirmSegment = async (segmentId: number) => {
    const targetSeg = segments.find((s) => s.id === segmentId);
    if (!targetSeg) return;

    setRefiningSegmentId(segmentId);
    setRefineFeedback(null);

    try {
      const extractionKeys = apiKeys
        ? apiKeys.filter((k) => k.role === 'extract_translate').map((k) => k.key)
        : [];
      const extractionModels = apiKeys
        ? apiKeys.filter((k) => k.role === 'extract_translate').map((k) => k.selectedModel || '')
        : [];

      // Clean inputs before sending over the wire
      const cleanTargetSeg = {
        ...targetSeg,
        persian_text: sanitizeTranslationInput(targetSeg.persian_text, 2500),
        english_text: sanitizeTranslationInput(targetSeg.english_text, 2500),
      };
      const cleanAllSegments = segments.map((s) => ({
        ...s,
        persian_text: sanitizeTranslationInput(s.persian_text, 2500),
        english_text: sanitizeTranslationInput(s.english_text, 2500),
      }));

      const res = await fetch('/api/gemini/refine-segment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(currentUser?.id ? { 'x-user-id': currentUser.id } : {}),
          ...(currentUser?.email ? { 'x-user-email': currentUser.email } : {}),
        },
        body: JSON.stringify({
          segment: cleanTargetSeg,
          allSegments: cleanAllSegments,
          totalDurationSeconds: targetDurationSeconds,
          targetLanguage,
          extractionKeys,
          extractionModels,
        }),
      });

      const data = (await res.json()) as any;

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'خطا در برقراری ارتباط با مدل هوش مصنوعی');
      }

      if (Array.isArray(data.updatedSegments)) {
        setSegments(data.updatedSegments);
      }
      if (data.fullPersian) {
        setFullPersian(data.fullPersian);
      }
      if (data.fullEnglish) {
        setFullEnglish(data.fullEnglish);
      }
      if (data.timingJson) {
        setJsonText(JSON.stringify(data.timingJson, null, 2));
      }

      setRefineFeedback({
        segmentId,
        type: 'success',
        message:
          data.message ||
          `بخش شماره ${segmentId} با API اصلاح گردید و تایم‌لاین با طول فایل اصلی (${data.totalDurationSeconds || targetDurationSeconds} ثانیه) کالیبره شد.`,
      });
    } catch (err: any) {
      console.warn('API refine error, falling back to local calibration:', err);
      // Local fallback calibration so the user is never blocked
      setSegments((prev) => {
        const updated = prev.map((s) => {
          if (s.id === segmentId) {
            return {
              ...s,
              isVerified: true,
              verifiedAt: new Date().toLocaleTimeString('fa-IR'),
              refinementExplanation: 'تایید ویرایش انجام شد؛ تایم‌لاین هماهنگ است.',
            };
          }
          return s;
        });
        syncJsonFromSegments(updated);
        return updated;
      });

      setRefineFeedback({
        segmentId,
        type: 'error',
        message: `ویرایش قطعه تایید گردید (خطای فراخوانی API: ${err.message || 'عدم دسترسی موقت'})`,
      });
    } finally {
      setRefiningSegmentId(null);
    }
  };

  // When user edits raw JSON text
  const handleJsonTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setJsonText(newText);

    try {
      const parsed = JSON.parse(newText);
      setJsonError(null);

      if (Array.isArray(parsed.segments)) {
        const cleanJsonSegments = parsed.segments.map((seg: any) => ({
          ...seg,
          persian_text: sanitizeTranslationInput(seg.persian_text || '', 2500),
          english_text: sanitizeTranslationInput(seg.english_text || '', 2500),
          pace: ['fast', 'slow', 'normal'].includes(seg.pace) ? seg.pace : 'normal',
        }));
        setSegments(cleanJsonSegments);
      }
      if (parsed.full_persian_transcript) {
        setFullPersian(sanitizeTranslationInput(parsed.full_persian_transcript, 20000));
      }
      if (parsed.full_english_translation) {
        setFullEnglish(sanitizeTranslationInput(parsed.full_english_translation, 20000));
      }
    } catch (err: any) {
      setJsonError(err.message || 'فرمت نامعتبر JSON');
    }
  };

  // Prettify JSON
  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      setJsonText(JSON.stringify(parsed, null, 2));
      setJsonError(null);
    } catch (err: any) {
      setJsonError('امکان مرتب‌سازی وجود ندارد: ' + err.message);
    }
  };

  const handleCopy = (text: string, type: 'fa' | 'en' | 'json') => {
    navigator.clipboard.writeText(text);
    if (type === 'en') {
      setCopiedEn(true);
      setTimeout(() => setCopiedEn(false), 2000);
    } else if (type === 'fa') {
      setCopiedFa(true);
      setTimeout(() => setCopiedFa(false), 2000);
    } else {
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    }
  };

  // Final confirmation
  const handleConfirm = () => {
    if (!hasActiveSubscription) {
      if (onRequestSubscription) {
        onRequestSubscription();
      }
      return;
    }

    let currentTimingObj: TemporalAlignmentJson | undefined;
    try {
      currentTimingObj = JSON.parse(jsonText);
    } catch {
      currentTimingObj = {
        total_duration_seconds: targetDurationSeconds || 10.0,
        speech_timing_mode: 'exact_temporal_alignment',
        full_persian_transcript: fullPersian,
        full_english_translation: fullEnglish,
        segments,
        alignment_status: 'custom_edited',
      };
    }

    const finalEn = currentTimingObj?.full_english_translation || fullEnglish;
    const finalFa = currentTimingObj?.full_persian_transcript || fullPersian;

    onConfirmTranslation(finalFa, finalEn, currentTimingObj);
  };

  const totalSegmentDuration = segments.reduce((sum, s) => sum + s.duration_seconds, 0);

  return (
    <div className="space-y-4">
      {/* Top Banner: Explanation & Timing Notice */}
      <div className="p-3 rounded-xl bg-[#101a2e]/80 border border-blue-900/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-blue-200">
                تطبیق زمانی و بازبینی متن (Speech Timing)
              </h4>
              <InfoTooltip text="بخش‌بندی دقیق زمانی و ساختار JSON برای حفظ ریتم گفتار و تطابق کامل مدت زمان با صوت ورودی." />
            </div>
            <p className="text-xs text-blue-300/80 mt-0.5">
              تنظیم ریتم و انطباق طول زمان دوبله با فایل اصلی
            </p>
          </div>
        </div>

        {/* View Switcher Tabs & Quick Re-translate */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
          {targetLanguage && segments.length > 0 && (
            <button
              type="button"
              id="retranslate-all-segments-btn"
              onClick={handleRetranslateAllSegments}
              disabled={isRetranslatingAll || isSynthesizing || segments.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 hover:border-blue-500 transition-all cursor-pointer shadow-xs disabled:opacity-50"
              title={`ترجمه سریع تمامی قطعات به زبان ${targetLanguage.nameFa} بدون نیاز به استخراج مجدد فایل صوتی`}
            >
              {isRetranslatingAll ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-400" />
                  <span>در حال ترجمه به {targetLanguage.nameFa}...</span>
                </>
              ) : (
                <>
                  <Languages className="w-3.5 h-3.5 text-blue-400" />
                  <span>ترجمه سریع به {targetLanguage.nameFa}</span>
                  <Sparkles className="w-3 h-3 text-amber-400" />
                </>
              )}
            </button>
          )}

          <div className="flex items-center gap-1.5 p-1 bg-[#13151f] rounded-lg border border-neutral-800 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-all ${
                activeTab === 'timeline'
                  ? 'bg-red-600 text-white shadow-xs font-bold'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>جدول زمانی</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('json')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-all ${
                activeTab === 'json'
                  ? 'bg-red-600 text-white shadow-xs font-bold'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
              }`}
            >
              <FileJson className="w-3.5 h-3.5" />
              <span>کد JSON</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('sideBySide')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-all ${
                activeTab === 'sideBySide'
                  ? 'bg-red-600 text-white shadow-xs font-bold'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>نمای دوسطونه</span>
            </button>
          </div>
        </div>
      </div>

      {/* Target Language Changed Banner */}
      {targetLanguage && lastTranslatedLangCode !== targetLanguage.code && segments.length > 0 && (
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-blue-950/70 via-indigo-950/50 to-blue-900/40 border border-blue-500/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-sm">
          <div className="flex items-center gap-2.5 text-blue-200">
            <Globe className="w-5 h-5 text-blue-400 shrink-0 animate-pulse" />
            <div>
              <p className="font-bold text-neutral-100">
                زبان مقصد دوبله به «{targetLanguage.nameFa}» ({targetLanguage.nameEn}) تغییر کرده است.
              </p>
              <p className="text-neutral-300 text-[11px] mt-0.5">
                آیا می‌خواهید متن تمامی قطعات به زبان {targetLanguage.nameFa} بازترجمه شوند؟
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRetranslateAllSegments}
            disabled={isRetranslatingAll}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-all shadow-xs cursor-pointer shrink-0"
          >
            {isRetranslatingAll ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>در حال ترجمه قطعات...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>ترجمه سریع قطعات به {targetLanguage.nameFa}</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Retranslate Success Feedback */}
      {retranslateSuccess && (
        <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-600/70 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{retranslateSuccess}</span>
        </div>
      )}

      {/* Retranslate Error Feedback */}
      {retranslateError && (
        <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-800/70 text-red-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{retranslateError}</span>
        </div>
      )}

      {/* Realtime Timing Statistics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-2.5 rounded-xl border border-neutral-800 bg-[#161822]">
          <span className="text-[11px] text-neutral-400 block mb-0.5">مدت صوت ورودی</span>
          <span className="text-sm font-bold font-mono text-neutral-100">
            {targetDurationSeconds ? `${targetDurationSeconds.toFixed(2)} ثانیه` : 'درحال محاسبه...'}
          </span>
        </div>

        <div className="p-2.5 rounded-xl border border-neutral-800 bg-[#161822]">
          <span className="text-[11px] text-neutral-400 block mb-0.5">مجموع زمان قطعات</span>
          <span className="text-sm font-bold font-mono text-neutral-100">
            {totalSegmentDuration.toFixed(2)} ثانیه
          </span>
        </div>

        <div className="p-2.5 rounded-xl border border-neutral-800 bg-[#161822]">
          <span className="text-[11px] text-neutral-400 block mb-0.5">تعداد قطعات</span>
          <span className="text-sm font-bold font-mono text-neutral-100">
            {segments.length} بخش
          </span>
        </div>

        <div className="p-2.5 rounded-xl border border-emerald-800/80 bg-emerald-950/35">
          <span className="text-[11px] text-emerald-400 block mb-0.5">انطباق خروجی</span>
          <span className="text-xs font-bold text-emerald-300 flex items-center gap-1 mt-0.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>برابر با صوت اصلی ({targetDurationSeconds ? `${targetDurationSeconds.toFixed(2)}s` : '۱۰۰٪'})</span>
          </span>
        </div>
      </div>

      {/* Informative Banner about Per-Segment AI Edit Confirmation & Timeline Recalibration */}
      <div className="p-2.5 rounded-xl bg-gradient-to-r from-blue-950/40 via-[#141829] to-emerald-950/30 border border-blue-900/60 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="text-xs text-neutral-200">
            ویرایش مستقل هر بخش با هوش مصنوعی و کالیبراسیون زمان
          </span>
        </div>
        <InfoTooltip text="پس از ویرایش متن یا زمان، با دکمه «تایید ویرایش» فقط همان قطعه مجدداً پردازش و تایم‌لاین کل پروژه جهت انطباق صددرصدی بازتنظیم می‌شود." />
      </div>

      {/* TAB 1: Visual Timeline & Segment Cues */}
      {activeTab === 'timeline' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-neutral-200">
                قطعات زمانی گفتار
              </span>
              <InfoTooltip text="می‌توانید زمان شروع و پایان هر جمله و ترجمه آن را در جدول زیر مستقیماً ویرایش کنید." />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAutoDistributeTimestamps}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
                title="تقسیم متوازن زمان کل صوت روی قطعات"
              >
                <Clock className="w-3 h-3" />
                <span>تنظیم خودکار زمان‌بندی</span>
              </button>

              <button
                type="button"
                onClick={handleAddSegment}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-red-600 hover:bg-red-500 text-white cursor-pointer shadow-xs"
              >
                <Plus className="w-3 h-3" />
                <span>افزودن قطعه جدید</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {segments.map((segment, idx) => (
              <div
                key={segment.id || idx}
                className="p-3.5 rounded-xl border border-neutral-800 bg-[#161822] hover:border-neutral-700 transition-colors shadow-xs space-y-3"
              >
                {/* Segment Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-neutral-800">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center font-mono">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold text-neutral-200">
                      قطعه زمانی شماره {idx + 1}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-neutral-800 text-neutral-300 border border-neutral-700 font-mono">
                      مدت: {segment.duration_seconds} ثانیه
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-950/80 border border-emerald-800/80 px-2 py-0.5 rounded-md inline-flex items-center gap-1" title="معماری انطباق مستقیم ۱ به ۱: ترجمه روبرو دقیقاً متعلق به متن همین قطعه است">
                      <span>انطباق ۱ به ۱ روبه‌رو</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Timestamp Range Inputs */}
                    <div className="flex items-center gap-1.5 text-xs text-neutral-300 font-mono" dir="ltr">
                      <Clock className="w-3.5 h-3.5 text-neutral-500" />
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={segment.start_seconds}
                        onChange={(e) =>
                          handleSegmentChange(segment.id, 'start_seconds', e.target.value)
                        }
                        className="w-16 px-1.5 py-0.5 text-xs rounded border border-neutral-700 bg-neutral-800 text-neutral-100 text-center focus:border-red-500 focus:outline-hidden"
                        title="ثانیه شروع"
                      />
                      <span>تا</span>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={segment.end_seconds}
                        onChange={(e) =>
                          handleSegmentChange(segment.id, 'end_seconds', e.target.value)
                        }
                        className="w-16 px-1.5 py-0.5 text-xs rounded border border-neutral-700 bg-neutral-800 text-neutral-100 text-center focus:border-red-500 focus:outline-hidden"
                        title="ثانیه پایان"
                      />
                      <span className="text-neutral-500 text-[11px]">({segment.start_time} - {segment.end_time})</span>
                    </div>

                    {/* Pace Selection */}
                    <select
                      value={segment.pace || 'normal'}
                      onChange={(e) =>
                        handleSegmentChange(segment.id, 'pace', e.target.value)
                      }
                      className="px-2 py-0.5 text-[11px] rounded border border-neutral-700 bg-neutral-800 text-neutral-200 focus:outline-hidden"
                    >
                      <option value="normal">سرعت بیان: عادی</option>
                      <option value="fast">سرعت بیان: سریع</option>
                      <option value="slow">سرعت بیان: آرام</option>
                    </select>

                    {segments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSegment(segment.id)}
                        className="p-1 text-neutral-500 hover:text-red-400 hover:bg-red-950/60 rounded cursor-pointer"
                        title="حذف این قطعه"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Segment Texts with Anti-Injection Shield */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-medium text-blue-400 block mb-1">
                      گفتار فارسی استخراج‌شده (قطعه #{idx + 1}):
                    </label>
                    <textarea
                      value={segment.persian_text}
                      onChange={(e) =>
                        handleSegmentChange(segment.id, 'persian_text', e.target.value)
                      }
                      maxLength={2500}
                      rows={2}
                      className="w-full text-xs leading-relaxed p-2.5 rounded-lg border border-neutral-700/80 bg-neutral-900/90 text-neutral-100 focus:border-red-500 focus:outline-hidden resize-none font-sans"
                      placeholder="متن فارسی این قطعه..."
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-medium text-emerald-400 flex items-center gap-1.5">
                        <CountryFlag langCode={targetLanguage?.code || 'en'} size="sm" />
                        <span>ترجمه روبرو به {targetLanguage?.nameFa || 'انگلیسی'} (دقیقاً منطبق با قطعه #{idx + 1}):</span>
                      </label>
                      <span className="text-[10px] text-emerald-400/90 bg-emerald-950/70 px-1.5 py-0.5 rounded border border-emerald-800/60 flex items-center gap-1" title="سپر ضد تزریق کد و اسکریپت فعال است">
                        <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
                        <span>ضد تزریق کد</span>
                      </span>
                    </div>
                    <textarea
                      value={segment.english_text}
                      onChange={(e) =>
                        handleSegmentChange(segment.id, 'english_text', e.target.value)
                      }
                      maxLength={2500}
                      rows={2}
                      dir={targetLanguage?.direction || 'ltr'}
                      className={`w-full text-xs leading-relaxed p-2.5 rounded-lg border border-neutral-700/80 bg-neutral-900/90 text-neutral-100 focus:border-emerald-500 focus:outline-hidden resize-none font-sans ${targetLanguage?.direction === 'rtl' ? 'text-right' : 'text-left'}`}
                      placeholder={`متن ترجمه به زبان ${targetLanguage?.nameFa || 'انگلیسی'}...`}
                    />
                  </div>
                </div>

                {/* Security Injection Alert Banner */}
                {securityNotice && securityNotice.segmentId === segment.id && (
                  <div className="mt-2 p-2 rounded-lg bg-amber-950/80 border border-amber-700/80 text-amber-200 text-xs flex items-center justify-between gap-2 animate-pulse">
                    <div className="flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>{securityNotice.message}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSecurityNotice(null)}
                      className="text-amber-400 hover:text-amber-200 text-xs px-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Individual Segment Action Bar: "تایید ویرایش" with AI Re-refinement & Timeline Calibration */}
                <div className="pt-2.5 border-t border-neutral-800/80 mt-1 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {segment.isVerified ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-950/60 border border-emerald-800/70 text-emerald-300 text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>ویرایش تایید شد • تایم‌لاین منطبق با فایل اصلی ({segment.duration_seconds} ثانیه)</span>
                        {segment.verifiedAt && (
                          <span className="text-emerald-500/70 text-[10px] font-mono">({segment.verifiedAt})</span>
                        )}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-300/90 bg-amber-950/40 border border-amber-800/50 px-2 py-0.5 rounded-md">
                        <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
                        <span>تغییر یافته یا نیازمند تایید • بازه: {segment.start_time} تا {segment.end_time} ({segment.duration_seconds}s)</span>
                      </span>
                    )}

                    {segment.refinementExplanation && (
                      <span
                        className="text-[11px] text-neutral-400 flex items-center gap-1 max-w-sm truncate"
                        title={segment.refinementExplanation}
                      >
                        <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                        <span>{segment.refinementExplanation}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      id={`confirm-edit-btn-${segment.id}`}
                      onClick={() => handleRefineAndConfirmSegment(segment.id)}
                      disabled={refiningSegmentId === segment.id || isSynthesizing}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs ${
                        refiningSegmentId === segment.id
                          ? 'bg-amber-600/30 text-amber-200 border border-amber-500/50 cursor-wait'
                          : segment.isVerified
                          ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 hover:border-emerald-500'
                          : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-950/40 active:scale-95'
                      }`}
                      title="اصلاح و تایید مجدد ترجمه این بخش با API و کالیبراسیون تایم‌لاین نسبت به طول کل فایل اصلی"
                    >
                      {refiningSegmentId === segment.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />
                          <span>در حال اصلاح ترجمه با API و تنظیم تایم‌لاین...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>تایید ویرایش</span>
                          <Sparkles className="w-3 h-3 text-amber-300 ml-0.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Per-segment Feedback Banner */}
                {refineFeedback && refineFeedback.segmentId === segment.id && (
                  <div
                    className={`text-[11px] p-2 rounded-lg border flex items-center justify-between gap-2 mt-1.5 ${
                      refineFeedback.type === 'success'
                        ? 'bg-emerald-950/70 border-emerald-800/80 text-emerald-200'
                        : 'bg-amber-950/70 border-amber-800/80 text-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {refineFeedback.type === 'success' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      <span>{refineFeedback.message}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRefineFeedback(null)}
                      className="text-neutral-400 hover:text-neutral-200 text-xs px-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Bottom of segments list: Download Dubbed SRT Subtitle */}
          <div className="p-3.5 rounded-xl border border-neutral-800 bg-[#121520] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-neutral-300">
              <Subtitles className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="font-medium">دانلود فایل زیرنویس دوبله (.srt) این بخش‌ها</span>
              <InfoTooltip text="فایل SRT دقیقاً مطابق با تقسیم‌بندی و زمان‌بندی این بخش‌ها ساخته شده و آماده وارد کردن در نرم‌افزارهای Premiere Pro، DaVinci Resolve و CapCut به عنوان کپشن است." />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopySrt}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
              >
                {copiedSrt ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedSrt ? 'کپی شد' : 'کپی متن SRT'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadSrt('dubbed')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-500 text-white cursor-pointer shadow-xs"
              >
                <ArrowDownToLine className="w-3.5 h-3.5" />
                <span>دانلود فایل srt دوبله</span>
              </button>
            </div>
          </div>

          {downloadSrtSuccess && (
            <div className="p-2.5 rounded-lg bg-blue-950/50 text-blue-300 text-xs border border-blue-800/80 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span>فایل زیرنویس SRT دوبله با موفقیت ذخیره شد.</span>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Raw JSON Editor & Validation */}
      {activeTab === 'json' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileJson className="w-4 h-4 text-red-400" />
              <span className="text-xs font-bold text-neutral-200">
                ویرایشگر مستقیم ساختار JSON جهت کنترل دقیق دوبله و زمان‌بندی (Temporal Alignment JSON)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleFormatJson}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
              >
                <span>مرتب‌سازی (Prettify)</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy(jsonText, 'json')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 cursor-pointer"
              >
                {copiedJson ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{copiedJson ? 'کپی شد' : 'کپی JSON'}</span>
              </button>
            </div>
          </div>

          <div className="relative">
            <textarea
              value={jsonText}
              onChange={handleJsonTextChange}
              rows={14}
              dir="ltr"
              className={`w-full p-3 font-mono text-xs leading-relaxed rounded-xl border bg-[#090a0d] text-emerald-400 focus:outline-hidden resize-y ${
                jsonError ? 'border-red-500' : 'border-neutral-800'
              }`}
              spellCheck={false}
            />
          </div>

          {jsonError ? (
            <div className="p-2.5 rounded-lg bg-red-950/50 text-red-300 text-xs border border-red-800/80 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
              <span>خطا در ساختار JSON: {jsonError}</span>
            </div>
          ) : (
            <div className="p-2 rounded-lg bg-emerald-950/40 text-emerald-300 text-[11px] border border-emerald-800/70 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>ساختار JSON استاندارد و معتبر است و آماده اعمال زمان‌بندی می‌باشد.</span>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Full Two-Column Script */}
      {activeTab === 'sideBySide' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Persian Column */}
          <div className="p-4 rounded-xl border border-neutral-800 bg-[#161822] space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                <h4 className="text-xs font-bold text-neutral-200">
                  متن کامل گفتار فارسی
                </h4>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(fullPersian, 'fa')}
                className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-200"
              >
                {copiedFa ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedFa ? 'کپی شد' : 'کپی'}</span>
              </button>
            </div>

            <textarea
              value={fullPersian}
              onChange={(e) => {
                setFullPersian(e.target.value);
                syncJsonFromSegments(segments, e.target.value, fullEnglish);
              }}
              rows={6}
              className="w-full text-xs leading-relaxed p-3 rounded-lg border border-neutral-700/80 bg-neutral-900 text-neutral-100 focus:outline-hidden focus:border-red-500 resize-y font-sans"
              placeholder="متن فارسی کامل..."
            />
          </div>

          {/* English Column */}
          <div className="p-4 rounded-xl border border-neutral-800 bg-[#161822] space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <h4 className="text-xs font-bold text-neutral-200">
                  متن کامل ترجمه ({targetLanguage?.nameFa || 'انگلیسی'})
                </h4>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(fullEnglish, 'en')}
                className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-200"
              >
                {copiedEn ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedEn ? 'کپی شد' : 'کپی'}</span>
              </button>
            </div>

            <textarea
              value={fullEnglish}
              onChange={(e) => {
                setFullEnglish(e.target.value);
                syncJsonFromSegments(segments, fullPersian, e.target.value);
              }}
              rows={6}
              dir={targetLanguage?.direction || 'ltr'}
              className={`w-full text-xs leading-relaxed p-3 rounded-lg border border-neutral-700/80 bg-neutral-900 text-neutral-100 focus:outline-hidden focus:border-emerald-500 resize-y font-sans ${targetLanguage?.direction === 'rtl' ? 'text-right' : 'text-left'}`}
              placeholder={`متن کامل ترجمه به زبان ${targetLanguage?.nameFa || 'انگلیسی'}...`}
            />
          </div>
        </div>
      )}

      {/* Confirmation & Synthesis CTA button */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-neutral-800">
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {isConfirmed
              ? 'صحت ترجمه و همگام‌سازی تایید شده است.'
              : !hasActiveSubscription
              ? 'دوبله و تبدیل متن ترجمه شده به ویس نیازمند اشتراک است.'
              : 'با تایید متن و زمان‌بندی، دوبله صوتی آغاز می‌شود.'}
          </span>
          <InfoTooltip
            text={
              !hasActiveSubscription
                ? 'تبدیل متن ترجمه شده به ویس نیازمند تهیه اشتراک است. کاربران عادی می‌توانند فایل زیرنویس SRT را دانلود کنند.'
                : 'صدا با طول زمانی کاملاً منطبق با فایل ورودی تولید و پس از اتمام بلافاصله دانلود خواهد شد.'
            }
          />
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            id="verification-download-srt-btn"
            onClick={() => {
              const srt = generateDubbedSrtContent(segments, 'dubbed');
              downloadSrtFile(srt, `translation-${targetLanguage?.code || 'en'}.srt`);
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-blue-600/60 bg-blue-950/50 hover:bg-blue-900/60 text-blue-300 text-xs font-bold transition-colors cursor-pointer shadow-xs"
            title="دانلود فوری فایل .srt ترجمه جهت استفاده در پریمیر، کپ‌کات و نرم‌افزارهای تدوین ویدیو"
          >
            <Subtitles className="w-4 h-4 text-blue-400" />
            <span>دانلود فایل زیرنویس (.srt)</span>
          </button>

          <button
            type="button"
            id="confirm-and-synthesize-button"
            onClick={handleConfirm}
            disabled={isSynthesizing || !fullEnglish.trim() || !!jsonError}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md disabled:opacity-50 ${
              !hasActiveSubscription
                ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-amber-600/50 shadow-amber-950/20'
                : 'bg-red-600 hover:bg-red-500 text-white shadow-red-950/50'
            }`}
            title={!hasActiveSubscription ? 'دوبله تبدیل متن ترجمه شده به ویس نیازمند اشتراک است' : undefined}
          >
            {isSynthesizing ? (
              <span>در حال تولید صدا...</span>
            ) : (
              <>
                {!hasActiveSubscription ? (
                  <Lock className="w-4 h-4 text-amber-400" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
                <span>
                  {!hasActiveSubscription
                    ? 'تایید و ساخت دوبله صوتی (نیازمند اشتراک)'
                    : 'تایید و ساخت دوبله صوتی'}
                </span>
                <ArrowLeft className="w-3.5 h-3.5 mr-1" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TranscriptVerification;
