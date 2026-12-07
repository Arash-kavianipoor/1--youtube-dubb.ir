import React, { useState } from 'react';
import { GeminiApiKeyConfig } from '../types.ts';
import {
  KeyRound,
  RefreshCw,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  Cpu,
  Sparkles,
  ChevronDown,
  Cloud,
  Tag,
  Lock,
} from 'lucide-react';
import { InfoTooltip } from './Tooltip.tsx';

interface ApiKeysConfigProps {
  apiKeys: GeminiApiKeyConfig[];
  onChangeKey: (slot: number, value: string) => void;
  onChangeName?: (slot: number, name: string) => void;
  onChangeModel?: (slot: number, model: string) => void;
  onFetchModels: () => void;
  isFetchingModels: boolean;
  onClearAll: () => void;
  onSaveToD1?: () => void;
  isLoggedIn?: boolean;
  autoSaveStatus?: 'idle' | 'saving' | 'saved';
  hasActiveSubscription?: boolean;
  onOpenSubscription?: () => void;
}

export const ALL_CURRENT_GOOGLE_MODELS: string[] = [
  // سری پرچم‌دار و فعال نسل Gemini (تست‌شده و فوق‌العاده سریع برای صوت، تحلیل و ترجمه)
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
  'gemini-flash-latest',
  'gemini-3.5-transcribe',
  'gemini-3.1-pro-preview',

  // سری تخصصی صوتی TTS و دوبله صدا
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
];

const PRIMARY_EXTRACTION_MODEL = 'gemini-3.1-flash-lite';
const PRIMARY_TTS_MODEL = 'gemini-3.8-flash-lite-tts';

export interface ModelCapabilityInfo {
  isCapable: boolean;
  isPrimary: boolean;
  badge: string;
  tag: string;
}

export function checkModelCapability(
  modelName: string,
  role: 'extract_translate' | 'tts'
): ModelCapabilityInfo {
  const m = modelName.toLowerCase();

  if (role === 'extract_translate') {
    // In extraction/translation: audio input + structured JSON translation
    const isExcluded = m.includes('embedding') || m.includes('imagen') || m.includes('tts');
    const isPrimary = m === 'gemini-3.1-flash-lite' || m === 'gemini-flash-lite-latest' || m === 'gemini-3.8-flash' || m === 'gemini-flash-latest' || m === 'gemini-3.5-transcribe';
    const isCapable =
      !isExcluded &&
      (m.includes('gemini') ||
        m.includes('flash') ||
        m.includes('pro') ||
        m.includes('transcribe') ||
        m.includes('exp'));

    if (isPrimary) {
      return {
        isCapable: true,
        isPrimary: true,
        badge: 'توصیه طلایی (فوق‌العاده سریع و مقاوم)',
        tag: '★ [سبز: پاسخ زیر ۲ ثانیه و بالاترین دقت ترجمه یوتیوب]',
      };
    }
    if (isCapable) {
      return {
        isCapable: true,
        isPrimary: false,
        badge: 'سازگار و مجاز',
        tag: '✓ [سبز: کاملاً سازگار و قادر به استخراج و ترجمه]',
      };
    }
    return {
      isCapable: false,
      isPrimary: false,
      badge: 'ناسازگار صوتی',
      tag: '⚠️ [فاقد پشتیبانی ورودی صوت/ترجمه]',
    };
  } else {
    // TTS Role: models capable of generating speech audio
    const isPrimary = m === 'gemini-3.8-flash-lite-tts' || m === 'gemini-3.8-flash-tts';
    const isCapable =
      m.includes('tts') ||
      m.includes('audio');

    if (isPrimary) {
      return {
        isCapable: true,
        isPrimary: true,
        badge: 'توصیه طلایی TTS',
        tag: '★ [سبز: وضوح فوق‌العاده بالا و سنتز طبیعی]',
      };
    }
    if (isCapable) {
      return {
        isCapable: true,
        isPrimary: false,
        badge: 'سازگار و مجاز',
        tag: '✓ [سبز: کاملاً سازگار و مجاز برای سنتز صدا]',
      };
    }
    return {
      isCapable: false,
      isPrimary: false,
      badge: 'مدل متنی/چندحالته',
      tag: 'ℹ️ [مدل رسمی گوگل]',
    };
  }
}

function getModelsForSlot(item: GeminiApiKeyConfig) {
  const isExtraction = item.role === 'extract_translate';
  const primary = isExtraction ? PRIMARY_EXTRACTION_MODEL : PRIMARY_TTS_MODEL;

  // Combine primary, all Google models, fetched models, and currently selected model
  const rawList = Array.from(
    new Set([
      primary,
      ...ALL_CURRENT_GOOGLE_MODELS,
      ...(item.availableModels || []),
      ...(item.selectedModel ? [item.selectedModel] : []),
    ])
  );

  const capableModels = rawList.filter((m) => checkModelCapability(m, item.role).isCapable);
  const otherModels = rawList.filter((m) => !checkModelCapability(m, item.role).isCapable);

  // Primary model always first, then other capable models alphabetically
  capableModels.sort((a, b) => {
    if (a === primary) return -1;
    if (b === primary) return 1;
    return a.localeCompare(b);
  });
  otherModels.sort((a, b) => a.localeCompare(b));

  return {
    models: [...capableModels, ...otherModels],
    capableModels,
    otherModels,
    primary,
    totalCount: rawList.length,
  };
}

export const ApiKeysConfig: React.FC<ApiKeysConfigProps> = ({
  apiKeys,
  onChangeKey,
  onChangeName,
  onChangeModel,
  onFetchModels,
  isFetchingModels,
  onClearAll,
  onSaveToD1,
  isLoggedIn = false,
  autoSaveStatus = 'idle',
  hasActiveSubscription = true,
  onOpenSubscription,
}) => {
  const [showKey, setShowKey] = useState<Record<number, boolean>>({});

  const toggleShowKey = (slot: number) => {
    setShowKey((prev) => ({ ...prev, [slot]: !prev[slot] }));
  };

  const extractionGroup = apiKeys.filter((k) => k.role === 'extract_translate');
  const ttsGroup = apiKeys.filter((k) => k.role === 'tts');

  const renderSlotCard = (item: GeminiApiKeyConfig, indexInRole: number) => {
    // All 6 API slots are completely unlocked to allow seamless user key entry and automatic quota/burned failover
    const isLocked = false;

    const { capableModels, otherModels, primary, totalCount } = getModelsForSlot(item);
    const currentModel = item.selectedModel || primary;
    const currentCap = checkModelCapability(currentModel, item.role);
    const isCapable = currentCap.isCapable;

    const slotSubtitle =
      item.slot === 1
        ? '(استخراج و ترجمه اصلی)'
        : item.slot === 2
        ? '(پشتیبان استخراج ۱ • سوئیچ خودکار)'
        : item.slot === 3
        ? '(پشتیبان استخراج ۲ • سوئیچ خودکار)'
        : item.slot === 4
        ? '(صوت اصلی TTS)'
        : item.slot === 5
        ? '(پشتیبان صوت ۱ • سوئیچ خودکار)'
        : '(پشتیبان صوت ۲ • سوئیچ خودکار)';

    const isBackupSlot = item.slot === 2 || item.slot === 3 || item.slot === 5 || item.slot === 6;

    return (
      <div
        key={item.slot}
        className="p-3 rounded-xl border transition-colors space-y-2.5 relative border-neutral-800/90 bg-[#161822] hover:border-neutral-700"
      >
        <div className="flex items-center justify-between flex-wrap gap-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-semibold text-neutral-200">
              کلید API شماره {item.slot}{' '}
              <span className="text-[11px] font-normal text-neutral-400">
                {slotSubtitle}
              </span>
            </span>

            {isBackupSlot && (
              <span className="text-[10px] font-bold text-amber-300 bg-amber-950/70 border border-amber-800/80 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                چرخش و سوئیچ خودکار
              </span>
            )}

            {!isBackupSlot && (
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/70 border border-emerald-800/80 px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                کلید اولویت اول
              </span>
            )}
          </div>
          {renderStatusBadge(item)}
        </div>

        {/* Optional Custom Name Input */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              maxLength={60}
              placeholder="اسم اختیاری (مثلاً: اکانت اصلی جمینای)"
              value={item.customName || ''}
              onChange={(e) => onChangeName?.(item.slot, e.target.value)}
              className="w-full text-xs px-2.5 py-1.5 pl-7 rounded-lg border border-neutral-800 bg-[#0d0e14] text-neutral-200 placeholder:text-neutral-500 focus:outline-hidden focus:border-red-500/70"
            />
            <Tag className="w-3.5 h-3.5 text-neutral-500 absolute left-2 top-2 pointer-events-none" />
          </div>
        </div>

        {/* API Key Input */}
        <div className="relative flex items-center">
          <input
            type={showKey[item.slot] ? 'text' : 'password'}
            maxLength={120}
            placeholder={`کلید جمینای شماره ${item.slot} را وارد کنید...`}
            value={item.key}
            onChange={(e) => onChangeKey(item.slot, e.target.value)}
            dir="ltr"
            className="w-full text-xs font-mono px-3 py-2 pl-9 rounded-lg border border-neutral-700 bg-[#0e1015] text-neutral-100 placeholder-neutral-500 focus:outline-hidden focus:border-red-500 text-left"
          />
          <button
            type="button"
            onClick={() => toggleShowKey(item.slot)}
            className="absolute left-2.5 text-neutral-400 hover:text-neutral-200 cursor-pointer"
            title={showKey[item.slot] ? 'مخفی‌سازی کلید' : 'نمایش کلید'}
          >
            {showKey[item.slot] ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Selectable Model Box */}
        <div className="p-2.5 rounded-lg border border-neutral-800 bg-[#11131b] space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-1">
            <div className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-neutral-400" />
              <span className="text-[11px] font-medium text-neutral-300">
                باکس انتخاب مدل پردازشگر:
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-medium text-neutral-300 bg-neutral-800/70 border border-neutral-700/70 px-2 py-0.5 rounded-md">
              <Sparkles className="w-3 h-3 text-neutral-400 shrink-0" />
              <span>{capableModels.length} مدل سازگار از {totalCount} مدل گوگل</span>
            </div>
          </div>

          <div className="relative">
            <select
              id={`model-select-slot-${item.slot}`}
              value={currentModel}
              onChange={(e) => onChangeModel?.(item.slot, e.target.value)}
              dir="ltr"
              className={`w-full text-xs font-mono py-2 pr-3 pl-8 rounded-lg border transition-all cursor-pointer appearance-none ${
                isCapable
                  ? 'border-emerald-600/90 text-emerald-400 font-semibold bg-[#0d1410] focus:border-emerald-400 shadow-xs shadow-emerald-950/40'
                  : 'border-neutral-700 text-neutral-300 bg-[#0d0f14] focus:border-neutral-500'
              }`}
            >
              <optgroup
                label={`🌟 مدل‌های سازگار و مجاز (${capableModels.length} مدل سبز)`}
                className="bg-[#121914] text-emerald-300 font-bold"
              >
                {capableModels.map((m) => {
                  const capInfo = checkModelCapability(m, item.role);
                  return (
                    <option
                      key={m}
                      value={m}
                      className="py-1.5 text-emerald-400 font-bold bg-[#101813]"
                    >
                      {m} {capInfo.tag}
                    </option>
                  );
                })}
              </optgroup>

              {otherModels.length > 0 && (
                <optgroup
                  label={`📋 سایر مدل‌های رسمی جمینای گوگل (${otherModels.length} مدل)`}
                  className="bg-[#191b26] text-neutral-400 font-medium"
                >
                  {otherModels.map((m) => {
                    const capInfo = checkModelCapability(m, item.role);
                    return (
                      <option
                        key={m}
                        value={m}
                        className="py-1.5 text-neutral-400 bg-[#161822]"
                      >
                        {m} {capInfo.tag}
                      </option>
                    );
                  })}
                </optgroup>
              )}
            </select>
            <ChevronDown className="w-4 h-4 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-0.5 flex-wrap gap-1">
            <span className="text-neutral-300 flex items-center gap-1 font-sans">
              <CheckCircle2 className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span>
                تمام {totalCount} مدل حال حاضر گوگل قابل انتخاب هستند ({capableModels.length} مدل سازگار)
              </span>
            </span>
            {item.availableModels && item.availableModels.length > 0 && (
              <span className="text-neutral-500 font-mono text-[10px]">
                {item.availableModels.length} مدل پاسخ‌داده آنلاین
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800/80">
        <div className="flex items-center gap-2">
          <p className="text-xs text-neutral-300 font-medium">
            مدیریت ۶ کلید API و انتخاب مدل‌های هوش مصنوعی
          </p>
          <InfoTooltip text="کلیدهای اختصاصی خود را وارد کرده و با دکمه Fetch وضعیت آنها را استعلام کنید. مدل‌های بهینه با رنگ سبز مشخص شده‌اند." />
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onSaveToD1 && (
            <button
              type="button"
              id="save-keys-d1-button"
              onClick={onSaveToD1}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-emerald-600/90 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 text-xs font-bold transition-all cursor-pointer shadow-md shadow-emerald-950/40"
              title="ذخیره مطمئن کلیدها در حافظه مرورگر و پایگاه داده حساب کاربری"
            >
              <Cloud className="w-4 h-4 text-emerald-400" />
              <span>ذخیره کلیدها</span>
            </button>
          )}
          {isLoggedIn && (
            <div
              id="auto-save-keys-indicator"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-800/50 bg-emerald-950/40 text-emerald-300 text-xs font-medium transition-all"
              title="تغییرات کلیدها به صورت خودکار در حساب کاربری شما ذخیره می‌شوند"
            >
              <span className={`w-2 h-2 rounded-full ${autoSaveStatus === 'saving' ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`}></span>
              <span>
                {autoSaveStatus === 'saving'
                  ? 'در حال ذخیره...'
                  : autoSaveStatus === 'saved'
                  ? 'ذخیره شد ✓'
                  : 'همگام‌سازی ابری فعال'}
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs px-3 py-1.5 rounded-lg border border-neutral-700 text-neutral-300 hover:bg-neutral-800/80 transition-colors cursor-pointer"
          >
            پاکسازی کلیدها
          </button>
          <button
            type="button"
            id="fetch-models-button"
            onClick={onFetchModels}
            disabled={isFetchingModels}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-500 disabled:opacity-50 text-xs font-bold shadow-md shadow-red-950/40 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetchingModels ? 'animate-spin' : ''}`} />
            <span>{isFetchingModels ? 'در حال فراخوانی...' : 'فراخوانی مدل‌ها (Fetch)'}</span>
          </button>
        </div>
      </div>

      {/* 2 Pipelines Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Pipeline 1: Voice Extraction & Translation (APIs 1, 2, 3) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-neutral-400 shadow-xs"></span>
              <h3 className="text-xs font-bold text-neutral-100">
                فاز ۱: استخراج گفتار و ترجمه
              </h3>
              <InfoTooltip text="کلیدهای ۱ تا ۳ برای تبدیل صوت فارسی به متن و ترجمه دقیق با چرخش خودکار استفاده می‌شوند." />
            </div>
            <span className="text-[11px] text-neutral-400 font-mono">
              کلیدهای ۱ تا ۳
            </span>
          </div>

          <p className="text-xs text-neutral-400">
            استخراج متن فارسی و ترجمه به زبان مقصد با مدل‌های Gemini Flash
          </p>

          <div className="space-y-2.5">
            {extractionGroup.map((item, idx) => renderSlotCard(item, idx))}
          </div>
        </div>

        {/* Pipeline 2: Voice Generation / TTS (APIs 4, 5, 6) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-neutral-400 shadow-xs"></span>
              <h3 className="text-xs font-bold text-neutral-100">
                فاز ۲: سنتز و دوبله صوتی (TTS)
              </h3>
              <InfoTooltip text="کلیدهای ۴ تا ۶ برای تبدیل متن ترجمه شده به صدای طبیعی با مدل‌های تخصصی صوتی TTS جمینای به کار می‌روند." />
            </div>
            <span className="text-[11px] text-neutral-400 font-mono">
              کلیدهای ۴ تا ۶
            </span>
          </div>

          <p className="text-xs text-neutral-400">
            تولید صدای باکیفیت MP3 به زبان مقصد با مدل‌های Gemini TTS
          </p>

          <div className="space-y-2.5">
            {ttsGroup.map((item, idx) => renderSlotCard(item, idx))}
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400">
        <span className="flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
          <span>کلیدها در مرورگر شما ذخیره شده و با چرخش خودکار کار می‌کنند.</span>
        </span>
        <InfoTooltip text="در صورت بروز خطای ۴۲۹ یا پر شدن ظرفیت، سامانه خودکار به کلیدهای بعدی سوییچ می‌کند." />
      </div>
    </div>
  );
};

function renderStatusBadge(item: GeminiApiKeyConfig) {
  switch (item.status) {
    case 'valid':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 bg-emerald-950/70 border border-emerald-800/80 px-2 py-0.5 rounded-md">
          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
          آماده ({item.availableModels?.length || 0} مدل)
        </span>
      );
    case 'rate_limited':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 bg-amber-950/70 border border-amber-800/80 px-2 py-0.5 rounded-md">
          <AlertTriangle className="w-3 h-3 text-amber-400" />
          محدودیت نرخ (Rate Limit)
        </span>
      );
    case 'invalid':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-300 bg-rose-950/70 border border-rose-800/80 px-2 py-0.5 rounded-md">
          <XCircle className="w-3 h-3 text-rose-400" />
          کلید نامعتبر
        </span>
      );
    case 'testing':
      return (
        <span className="text-[11px] text-neutral-400 font-medium animate-pulse">
          در حال بررسی...
        </span>
      );
    default:
      return (
        <span className="text-[11px] text-neutral-500 font-medium">
          {item.key ? 'هنوز فراخوانی نشده' : 'خالی'}
        </span>
      );
  }
}
