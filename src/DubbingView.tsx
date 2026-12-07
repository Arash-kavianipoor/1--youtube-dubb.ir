import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header.tsx';
import { CollapsibleSection } from './components/CollapsibleSection.tsx';
import { ApiKeysConfig } from './components/ApiKeysConfig.tsx';
import { VoiceSelector, VOICES } from './components/VoiceSelector.tsx';
import { AudioUploader } from './components/AudioUploader.tsx';
import TranscriptVerification from './components/TranscriptVerification.tsx';
import { DubbingProgressBar } from './components/DubbingProgressBar.tsx';
import { DubbingResultView } from './components/DubbingResultView.tsx';
import { TranslationProgressModal } from './components/TranslationProgressModal.tsx';
import { TargetLanguageSelector } from './components/TargetLanguageSelector.tsx';
import { StartupWarningModal } from './components/StartupWarningModal.tsx';
import { InfoTooltip } from './components/Tooltip.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { TranslationsDashboard } from './components/TranslationsDashboard.tsx';
import { SubscriptionDropdown } from './components/SubscriptionDropdown.tsx';
import { useAuth } from './context/AuthContext.tsx';
import { useSeo } from './seo/useSeo.ts';
import { BorderBeam } from '@/components/ui/border-beam';
import { triggerAudioAutoDownload } from './utils/downloadHelper.ts';
import { SavedTranslationRecord, checkIsUserExpired } from './types/auth.ts';
import {
  GeminiApiKeyConfig,
  DubbingResult,
  DubbingProcessLog,
  TemporalAlignmentJson,
  TimingSegment,
  ApiHandoverEvent,
  TargetLanguage,
  SUPPORTED_TARGET_LANGUAGES,
} from './types.ts';
import { createPersianSampleAudio } from './sample-audio.ts';
import { directBrowserGeminiExtract } from './utils/browserGemini.ts';
import {
  KeyRound,
  Mic,
  UploadCloud,
  FileCheck,
  Activity,
  Download,
  AlertCircle,
  ArrowRight,
  Layers,
  ChevronDown,
  ChevronUp,
  Sparkles,
  LogOut,
  Lock,
} from 'lucide-react';

const STORAGE_KEYS = '3niaz_gemini_api_keys';
const STORAGE_VOICE = '3niaz_selected_voice';
const STORAGE_TARGET_LANG = '3niaz_selected_target_lang';
const STORAGE_WARNING_DISMISSED = '3niaz_startup_warning_dismissed';

export const normalizeExtractionModel = (model?: string): string => {
  if (!model) return 'gemini-3.1-flash-lite';
  const m = model.replace(/^models\//, '').trim();
  if (
    m === 'gemini-3.6-flash' ||
    m === 'gemini-3.5-flash' ||
    m === 'gemini-3.5-flash-lite' ||
    m.includes('2.0') ||
    m.includes('2.5-flash')
  ) {
    return 'gemini-3.1-flash-lite';
  }
  return m;
};

export const normalizeTtsModel = (model?: string): string => {
  if (!model) return 'gemini-3.8-flash-lite-tts';
  const m = model.replace(/^models\//, '').trim();
  if (m.includes('3.1-flash-tts') || m.includes('2.0') || m.includes('2.5-flash-preview')) {
    return 'gemini-3.8-flash-lite-tts';
  }
  return m;
};

export function DubbingView({
  onBack,
  onNavigateToGuide,
  onNavigateToDashboard,
  onNavigateToAdmin,
  onNavigateToHistory,
  onNavigateToAuth,
  initialProject,
  onClearInitialProject,
}: {
  onBack?: () => void;
  onNavigateToGuide?: () => void;
  onNavigateToDashboard?: () => void;
  onNavigateToAdmin?: () => void;
  onNavigateToHistory?: () => void;
  onNavigateToAuth?: () => void;
  initialProject?: SavedTranslationRecord | null;
  onClearInitialProject?: () => void;
}) {
  useSeo({
    title: 'دوبله یوتیوب | استودیو هوشمند دوبله ویدیو (فارسی به ۱۹ زبان) • youtube-dubb.ir',
    description: 'سامانه هوشمند دوبله یوتیوب (youtube-dubb.ir): استخراج گفتار، ترجمه به ۱۹ زبان و سنتز صدای طبیعی با هماهنگی زمانی دقیق ۱۰۰٪ برای کسب درآمد ارزی یوتیوبرها.',
    path: '/',
    pageType: 'dubbing',
  });

  const [hasDefaultKey, setHasDefaultKey] = useState(false);
  const [isStartupWarningOpen, setIsStartupWarningOpen] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const [selectedTargetLanguage, setSelectedTargetLanguage] = useState<TargetLanguage>(
    SUPPORTED_TARGET_LANGUAGES[0]
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);

  // 6 Google Gemini API slots (APIs 1-3 for extraction/translation, APIs 4-6 for TTS)
  const [apiKeys, setApiKeys] = useState<GeminiApiKeyConfig[]>([
    {
      slot: 1,
      key: 'AQ.Ab8RN6LjnMnPnx_kl9AvXUwRsUF-aCIGmyFgedLvvo1vRasj4w',
      customName: 'کلید اصلی استخراج ۱',
      role: 'extract_translate',
      label: 'API ۱ (استخراج اصلی)',
      status: 'valid',
      selectedModel: 'gemini-3.1-flash-lite',
    },
    {
      slot: 2,
      key: 'AQ.Ab8RN6KnCXsro_iwCWqLD1kM85AgACFqUHij7gcTYgnrMRJzDg',
      customName: 'کلید پشتیبان استخراج ۲',
      role: 'extract_translate',
      label: 'API ۲ (پشتیبان استخراج ۱)',
      status: 'valid',
      selectedModel: 'gemini-3.1-flash-lite',
    },
    {
      slot: 3,
      key: 'AQ.Ab8RN6LN6mc0itJ6WTxzv5RJc_J_wMCFsR2q-b-uBaSGASQcFg',
      customName: 'کلید پشتیبان استخراج ۳',
      role: 'extract_translate',
      label: 'API ۳ (پشتیبان استخراج ۲)',
      status: 'valid',
      selectedModel: 'gemini-3.1-flash-lite',
    },
    {
      slot: 4,
      key: 'AQ.Ab8RN6IAvWfUGu4NwjNttEhv5FCbjRjkD_qV1viA9X-7gDOF9g',
      customName: 'کلید صوت اصلی ۴',
      role: 'tts',
      label: 'API ۴ (صوت اصلی TTS)',
      status: 'valid',
      selectedModel: 'gemini-3.8-flash-lite-tts',
    },
    {
      slot: 5,
      key: 'AQ.Ab8RN6JgQPbwbaewGS7BFgOTtV6RJh24O62HFFgm9KVHPzKljg',
      customName: 'کلید صوت پشتیبان ۵',
      role: 'tts',
      label: 'API ۵ (پشتیبان صوت ۱)',
      status: 'valid',
      selectedModel: 'gemini-3.8-flash-lite-tts',
    },
    {
      slot: 6,
      key: 'AQ.Ab8RN6Ja5RXZ6XKn1mVIbs_Hcw6hSiFDDz0dMc03Hp0vBl2ApQ',
      customName: 'کلید صوت پشتیبان ۶',
      role: 'tts',
      label: 'API ۶ (پشتیبان صوت ۲)',
      status: 'valid',
      selectedModel: 'gemini-3.8-flash-lite-tts',
    },
  ]);

  // Section collapse state
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    'section-api': false,
    'section-voice': false,
    'section-audio': false,
    'section-verification': false,
    'section-progress': false,
    'section-result': false,
  });

  const toggleSection = (id: string) => {
    setCollapsedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const collapseAll = () => {
    setCollapsedSections({
      'section-api': true,
      'section-voice': true,
      'section-audio': true,
      'section-verification': true,
      'section-progress': true,
      'section-result': true,
    });
  };

  const expandAll = () => {
    setCollapsedSections({
      'section-api': false,
      'section-voice': false,
      'section-audio': false,
      'section-verification': false,
      'section-progress': false,
      'section-result': false,
    });
  };

  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isDubbing, setIsDubbing] = useState(false);

  // Dedicated Text Translation Progress Popup states
  const [isTranslationModalOpen, setIsTranslationModalOpen] = useState(false);
  const [translationProgressPercent, setTranslationProgressPercent] = useState<number>(0);
  const [translationCurrentStage, setTranslationCurrentStage] = useState<string>('در انتظار شروع');
  const [translationActiveApi, setTranslationActiveApi] = useState<number | undefined>(undefined);

  // Dedicated Audio Dubbing Progress states (روند پروسس مجزای دوبله صوت)
  const [audioDubbingProgressPercent, setAudioDubbingProgressPercent] = useState<number>(0);
  const [audioDubbingStage, setAudioDubbingStage] = useState<string>('در انتظار شروع دوبله صوتی');
  const [audioDubbingActiveApi, setAudioDubbingActiveApi] = useState<number | undefined>(undefined);

  // General monitoring states
  const [activeApi, setActiveApi] = useState<number | undefined>(undefined);
  const [logs, setLogs] = useState<DubbingProcessLog[]>([]);
  const [liveSegments, setLiveSegments] = useState<TimingSegment[]>([]);
  const [handovers, setHandovers] = useState<ApiHandoverEvent[]>([]);

  // Verification & Transcript states
  const [persianTranscript, setPersianTranscript] = useState<string>('');
  const [englishTranslation, setEnglishTranslation] = useState<string>('');
  const [timingJson, setTimingJson] = useState<TemporalAlignmentJson | null>(null);
  const [extractionApiUsed, setExtractionApiUsed] = useState<number | undefined>(undefined);
  const [isVerified, setIsVerified] = useState(false);

  // Result state
  const [dubbingResult, setDubbingResult] = useState<DubbingResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Authentication & Cloud Sync States
  const { currentUser, savedApiKeys, saveAllKeysToD1, saveTranslationToD1, logout } = useAuth();
  const isAdmin =
    currentUser?.role === 'admin' ||
    currentUser?.name?.toLowerCase() === 'kaviani' ||
    currentUser?.name?.toLowerCase() === 'sorena' ||
    currentUser?.name === 'Arash' ||
    currentUser?.email === 'sorena1company@gmail.com' ||
    currentUser?.email === 'kaviani@3niaz.ir' ||
    currentUser?.email === 'arash@3niaz.ir' ||
    currentUser?.email === '3niaz.ir@gmail.com';
  const isUserExpired = !isAdmin && (currentUser ? checkIsUserExpired(currentUser) : false);
  const hasActiveSubscription =
    !!currentUser &&
    !isUserExpired &&
    (isAdmin || (currentUser?.status === 'approved' && !currentUser?.isExpired));

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isDashboardActive, setIsDashboardActive] = useState(false);
  const [isSubscriptionDropdownOpen, setIsSubscriptionDropdownOpen] = useState(false);
  const [d1StatusMessage, setD1StatusMessage] = useState<string | null>(null);

  // Load initial project if provided from standalone history page
  useEffect(() => {
    if (initialProject) {
      setPersianTranscript(initialProject.persianText);
      setEnglishTranslation(initialProject.translatedText);
      setIsVerified(false);
      setCollapsedSections((prev) => ({ ...prev, 'section-verification': false }));
      if (initialProject.targetLangCode) {
        const found = SUPPORTED_TARGET_LANGUAGES.find((l) => l.code === initialProject.targetLangCode);
        if (found) setSelectedTargetLanguage(found);
      }
      if (onClearInitialProject) {
        onClearInitialProject();
      }
    }
  }, [initialProject]);

  // Check health and load saved settings
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (data.hasDefaultKey) {
          setHasDefaultKey(true);
        }
      })
      .catch((err) => console.warn('Health error:', err));

    try {
      const isDismissed = localStorage.getItem(STORAGE_WARNING_DISMISSED);
      if (!isDismissed) {
        setIsStartupWarningOpen(true);
      }

      const savedKeys = localStorage.getItem(STORAGE_KEYS);
      if (savedKeys) {
        const parsed = JSON.parse(savedKeys);
        if (Array.isArray(parsed)) {
          setApiKeys((prev) =>
            prev.map((item, idx) => {
              const entry = parsed[idx];
              if (typeof entry === 'string') {
                const cleanStr = entry.trim();
                return { ...item, key: cleanStr.length > 10 ? cleanStr : item.key };
              }
              if (entry && typeof entry === 'object') {
                const rawKey = (entry.key || '').trim();
                const keyToUse = rawKey.length > 10 ? rawKey : item.key;
                const rawModel = entry.selectedModel || item.selectedModel;
                const normalizedModel = item.role === 'extract_translate'
                  ? normalizeExtractionModel(rawModel)
                  : normalizeTtsModel(rawModel);
                return {
                  ...item,
                  key: keyToUse,
                  customName: entry.customName || item.customName,
                  selectedModel: normalizedModel,
                  status: keyToUse ? 'valid' : item.status,
                };
              }
              return item;
            })
          );
        }
      }

      const savedVoice = localStorage.getItem(STORAGE_VOICE);
      if (savedVoice) {
        setSelectedVoice(savedVoice);
      }

      const savedLangCode = localStorage.getItem(STORAGE_TARGET_LANG);
      if (savedLangCode) {
        const found = SUPPORTED_TARGET_LANGUAGES.find((l) => l.code === savedLangCode);
        if (found) {
          setSelectedTargetLanguage(found);
        }
      }
    } catch (e) {
      console.warn('Storage read error:', e);
    }
  }, []);

  const saveKeysToLocal = (keys: GeminiApiKeyConfig[]) => {
    const json = JSON.stringify(
      keys.map((k) => ({
        slot: k.slot,
        key: k.key ? k.key.trim() : '',
        customName: k.customName || '',
        selectedModel: k.selectedModel || '',
        role: k.role,
      }))
    );
    try {
      localStorage.setItem(STORAGE_KEYS, json);
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
    try {
      sessionStorage.setItem(STORAGE_KEYS, json);
    } catch {}
    try {
      document.cookie = `${STORAGE_KEYS}=${encodeURIComponent(json)}; path=/; max-age=2592000; SameSite=Lax`;
    } catch {}
  };

  const handleSelectTargetLanguage = (lang: TargetLanguage) => {
    setSelectedTargetLanguage(lang);
    try {
      localStorage.setItem(STORAGE_TARGET_LANG, lang.code);
    } catch (e) {
      console.warn('Storage save language error:', e);
    }
  };

  // Sync keys from Cloudflare D1 when user logs in or savedApiKeys update
  const isInitialSyncDoneRef = useRef(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  useEffect(() => {
    if (savedApiKeys && savedApiKeys.length > 0) {
      setApiKeys((prev) => {
        let changed = false;
        const updated = prev.map((item) => {
          const matchingSaved = savedApiKeys.find((k) => k.slot === item.slot);
          if (matchingSaved && (matchingSaved.key || matchingSaved.name || (matchingSaved as any).customName)) {
            const newKey = matchingSaved.key || item.key;
            const newName = matchingSaved.name || (matchingSaved as any).customName || item.customName;
            const newModel = matchingSaved.selectedModel || item.selectedModel;
            if (newKey !== item.key || newName !== item.customName || newModel !== item.selectedModel) {
              changed = true;
              return {
                ...item,
                key: newKey,
                customName: newName,
                selectedModel: newModel,
              };
            }
          }
          return item;
        });
        if (changed) {
          saveKeysToLocal(updated);
          return updated;
        }
        return prev;
      });
    }
    const timer = setTimeout(() => {
      isInitialSyncDoneRef.current = true;
    }, 400);
    return () => clearTimeout(timer);
  }, [currentUser, savedApiKeys]);

  // Auto-save keys to Cloudflare D1 for logged-in or guest session user
  useEffect(() => {
    if (!isInitialSyncDoneRef.current) return;

    const timer = setTimeout(async () => {
      const payload = apiKeys.map((k) => ({
        slot: k.slot,
        name: k.customName || '',
        key: k.key ? k.key.trim() : '',
        role: k.role,
        selectedModel: k.selectedModel,
      }));

      // Only auto-save if at least one key is present
      const hasContent = payload.some((p) => p.key || p.name);
      if (!hasContent) return;

      setAutoSaveStatus('saving');
      const success = await saveAllKeysToD1(payload);
      if (success) {
        setAutoSaveStatus('saved');
        const resetTimer = setTimeout(() => setAutoSaveStatus('idle'), 2500);
        return () => clearTimeout(resetTimer);
      } else {
        setAutoSaveStatus('idle');
      }
    }, 1200);

    return () => clearTimeout(timer);
  }, [apiKeys, saveAllKeysToD1]);

  const handleKeyChange = (slot: number, value: string) => {
    setApiKeys((prev) => {
      const updated = prev.map((k) =>
        k.slot === slot ? { ...k, key: value, status: 'idle' as const, statusMessage: undefined } : k
      );
      saveKeysToLocal(updated);
      return updated;
    });
  };

  const handleKeyNameChange = (slot: number, name: string) => {
    setApiKeys((prev) => {
      const updated = prev.map((k) => (k.slot === slot ? { ...k, customName: name } : k));
      saveKeysToLocal(updated);
      return updated;
    });
  };

  const handleSaveKeysToD1 = async () => {
    saveKeysToLocal(apiKeys);

    setAutoSaveStatus('saving');
    setD1StatusMessage('در حال ذخیره کلیدها در سرور...');

    const payload = apiKeys.map((k) => ({
      slot: k.slot,
      name: k.customName || '',
      key: k.key ? k.key.trim() : '',
      role: k.role,
      selectedModel: k.selectedModel,
    }));

    const success = await saveAllKeysToD1(payload);
    if (success) {
      setAutoSaveStatus('saved');
      const activeCount = apiKeys.filter((k) => k.key && k.key.trim()).length;
      setD1StatusMessage(`تعداد ${activeCount} کلید با موفقیت در فضای سرور و حساب کاربری ثبت و ذخیره گردید.`);
      setTimeout(() => setAutoSaveStatus('idle'), 3000);
    } else {
      setAutoSaveStatus('idle');
      setD1StatusMessage('کلیدها با موفقیت در حافظه محلی ذخیره شدند.');
    }
    setTimeout(() => setD1StatusMessage(null), 4500);
  };

  const handleModelChange = (slot: number, model: string) => {
    setApiKeys((prev) =>
      prev.map((k) => (k.slot === slot ? { ...k, selectedModel: model } : k))
    );
  };

  const handleClearAllKeys = () => {
    setApiKeys((prev) =>
      prev.map((k) => ({
        ...k,
        key: '',
        status: 'idle',
        availableModels: [],
        statusMessage: undefined,
      }))
    );
    try {
      localStorage.removeItem(STORAGE_KEYS);
    } catch (e) {
      console.warn('Storage clear error:', e);
    }
  };

  const handleSelectVoice = (voiceId: string) => {
    setSelectedVoice(voiceId);
    try {
      localStorage.setItem(STORAGE_VOICE, voiceId);
    } catch (e) {
      console.warn('Storage save voice error:', e);
    }
  };

  // "Fetch" button action
  const handleFetchModels = async () => {
    setIsFetchingModels(true);
    setErrorMessage(null);

    setApiKeys((prev) =>
      prev.map((k) => (k.key.trim() ? { ...k, status: 'testing' } : k))
    );

    try {
      const response = await fetch('/api/gemini/fetch-models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keys: apiKeys.map((k) => ({
            slot: k.slot,
            key: k.key,
            role: k.role,
            label: k.label,
          })),
        }),
      });

      const data = await response.json();
      if (data.results && Array.isArray(data.results)) {
        setApiKeys((prev) =>
          prev.map((k) => {
            const resItem = data.results.find((r: any) => r.slot === k.slot);
            if (!resItem) return k;
            return {
              ...k,
              status: resItem.status,
              statusMessage: resItem.message,
              availableModels: resItem.models || [],
            };
          })
        );
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'خطا در برقراری ارتباط با مدل‌های جمینای');
    } finally {
      setIsFetchingModels(false);
    }
  };

  const handleFileSelected = (file: File, base64: string) => {
    setSelectedFile(file);
    setAudioBase64(base64);
    setDubbingResult(null);
    setPersianTranscript('');
    setEnglishTranslation('');
    setTimingJson(null);
    setIsVerified(false);
    setErrorMessage(null);
    setTranslationProgressPercent(0);
    setTranslationCurrentStage('فایل صوتی آماده شد');
    setAudioDubbingProgressPercent(0);
    setAudioDubbingStage('در انتظار شروع دوبله صوتی');

    const audio = new Audio(base64);
    audio.onloadedmetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        setAudioDuration(audio.duration);
      }
    };
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setAudioBase64(null);
    setAudioDuration(null);
    setDubbingResult(null);
    setPersianTranscript('');
    setEnglishTranslation('');
    setTimingJson(null);
    setLiveSegments([]);
    setHandovers([]);
    setIsVerified(false);
    setTranslationProgressPercent(0);
    setTranslationCurrentStage('در انتظار شروع');
    setAudioDubbingProgressPercent(0);
    setAudioDubbingStage('در انتظار شروع دوبله صوتی');
  };

  const handleLoadSample = async () => {
    try {
      const resp = await fetch('/voices/kore_fa.mp3');
      if (resp.ok) {
        const blob = await resp.blob();
        const file = new File([blob], 'persian-voice-sample.mp3', { type: 'audio/mp3' });
        const reader = new FileReader();
        reader.onload = () => {
          handleFileSelected(file, reader.result as string);
        };
        reader.readAsDataURL(blob);
        return;
      }
    } catch {
      // fallback
    }
    const { file, base64 } = createPersianSampleAudio();
    handleFileSelected(file, base64);
  };

  const handleLoadSalehiSample = async () => {
    try {
      setErrorMessage(null);
      setTranslationCurrentStage('در حال بارگذاری فایل صوتی دوره وردپرس صالحی (02_Salehi_WP.mp3)...');
      const resp = await fetch('/02_Salehi_WP.mp3');
      if (resp.ok) {
        const blob = await resp.blob();
        const file = new File([blob], '02_Salehi_WP.mp3', { type: 'audio/mp3' });
        const reader = new FileReader();
        reader.onload = () => {
          handleFileSelected(file, reader.result as string);
        };
        reader.readAsDataURL(blob);
        return;
      }
    } catch (e: any) {
      console.warn('Salehi sample fetch error:', e);
      setErrorMessage('خطا در بارگذاری فایل 02_Salehi_WP.mp3: ' + (e.message || ''));
    }
  };

  // Step 1: Extract speech & translate (Opens dedicated Translation Progress Popup Modal, reaches 100%, and closes)
  const handleExtractAndVerify = async () => {
    const hasUserProvidedKeys = apiKeys.some((k) => k.key.trim().length > 10);
    if (!currentUser && !hasUserProvidedKeys && !hasDefaultKey) {
      setErrorMessage('جهت استفاده از استودیو دوبله و بهره‌مندی از اشتراک ۲ روزه رایگان، لطفاً ابتدا وارد حساب کاربری خود شوید یا کلید اختصاصی API جمینای خود را وارد کنید.');
      setIsAuthModalOpen(true);
      return;
    }

    if (!hasUserProvidedKeys && (!hasActiveSubscription || isUserExpired)) {
      setErrorMessage(
        'مهلت اشتراک تست ۲ روزه شما به پایان رسیده است یا اشتراک فعالی ندارید. می‌توانید با وارد کردن کلیدهای اختصاصی API جمینای خود در بخش تنظیمات اسلات‌ها به رایگان دوبله کنید یا نسبت به تمدید اشتراک اقدام فرمایید.'
      );
      setIsSubscriptionDropdownOpen(true);
      return;
    }

    if (!audioBase64 || !selectedFile) {
      setErrorMessage('لطفاً ابتدا فایل صوتی گفتار فارسی (MP3) را بارگذاری نمایید.');
      return;
    }

    const hasAnyKey = apiKeys.some((k) => k.key.trim() !== '') || hasDefaultKey;
    if (!hasAnyKey) {
      setErrorMessage('لطفاً حداقل یک کلید API جمینای (اسلات‌های ۱ تا ۳) وارد کرده و دکمه فراخوانی (Fetch) را بزنید.');
      return;
    }

    setIsExtracting(true);
    setIsTranslationModalOpen(true);
    setErrorMessage(null);
    setTranslationProgressPercent(15);
    setTranslationCurrentStage('در حال ارسال فایل صوتی و استخراج گفتار فارسی با ساختار زمانی...');
    setTranslationActiveApi(1);
    setActiveApi(1);
    setLiveSegments([]);
    setHandovers([]);

    // Pre-expand verification section so user sees it right after popup closes
    setCollapsedSections((prev) => ({
      ...prev,
      'section-verification': false,
    }));

    setLogs([
      {
        timestamp: new Date().toLocaleTimeString('fa-IR'),
        type: 'info',
        message: `بارگذاری فایل "${selectedFile.name}" و آغاز استخراج قطعات زمانی گفتار با قابلیت چرخش خودکار کلیدهای ۱ تا ۳...`,
      },
    ]);

    // Send all configured extraction keys (slots 1, 2, 3) to enable instant automatic quota failover
    const effectiveExtractionConfigs = apiKeys.filter((k) => k.role === 'extract_translate');

    const extractionKeys = effectiveExtractionConfigs.map((k) => k.key);
    const extractionModels = effectiveExtractionConfigs.map(
      (k) => normalizeExtractionModel(k.selectedModel)
    );

    const payload = {
      audioBase64,
      mimeType: selectedFile.type || 'audio/mp3',
      fileName: selectedFile.name,
      inputDurationSeconds: audioDuration || undefined,
      targetLanguage: selectedTargetLanguage,
      extractionKeys,
      extractionModels,
    };

    let streamCompleted = false;
    let lastAuthoritativeError: string | null = null;
    let overallWatchdog: any = null;

    const resetWatchdog = () => {
      if (overallWatchdog) clearTimeout(overallWatchdog);
      overallWatchdog = setTimeout(() => {
        if (!streamCompleted) {
          setIsExtracting(false);
          setErrorMessage('مهلت زمانی استخراج به پایان رسید: ارتباط شبکه یا پاسخ مدل با تاخیر مواجه شد. لطفاً اتصال اینترنت، وضعیت فیلترشکن یا اسلات‌های کلید API را بررسی کرده و دکمه «تلاش دوباره» را بزنید.');
          setTranslationProgressPercent(0);
          setTranslationCurrentStage('خطا: پایان مهلت زمانی پردازش');
        }
      }, 300000);
    };

    try {
      resetWatchdog();

      // Step A: Attempt real-time SSE streaming with connection & read timeouts
      try {
        const streamController = new AbortController();
        const connectTimeout = setTimeout(() => streamController.abort(), 240000);

        const response = await fetch('/api/gemini/extract-and-translate-stream', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(currentUser?.id ? { 'x-user-id': currentUser.id } : {}),
            ...(currentUser?.email ? { 'x-user-email': currentUser.email } : {}),
          },
          body: JSON.stringify(payload),
          signal: streamController.signal,
        });

        clearTimeout(connectTimeout);

        if (response.status === 401 || response.status === 403) {
          const errData = await response.json().catch(() => ({}));
          const errMsg = errData.error || (response.status === 403 ? 'مهلت اشتراک تست ۲ روزه شما به پایان رسیده است.' : 'ورود به حساب کاربری الزامی است.');
          setErrorMessage(errMsg);
          if (response.status === 403) setIsSubscriptionDropdownOpen(true);
          else setIsAuthModalOpen(true);
          setIsExtracting(false);
          setIsTranslationModalOpen(false);
          return;
        }

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          lastAuthoritativeError = errData.error || `خطای ارتباط با سرور (${response.status})`;
        } else if (response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let buffer = '';
          let lastChunkTime = Date.now();

          // Activity watchdog: if no new chunks for 120 seconds, abort stream and fall back
          const chunkInterval = setInterval(() => {
            if (Date.now() - lastChunkTime > 120000) {
              clearInterval(chunkInterval);
              streamController.abort();
            }
          }, 5000);

          try {
            while (true) {
              const { value, done } = await reader.read();
              lastChunkTime = Date.now();
              if (done) break;

              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split('\n\n');
              buffer = lines.pop() || '';

              for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('data: ')) {
                  try {
                    const event = JSON.parse(trimmed.slice(6));
                    resetWatchdog();
                    lastChunkTime = Date.now();

                    if (event.type === 'keepalive') {
                      continue;
                    }

                    if (event.type === 'stage') {
                      setTranslationCurrentStage(event.stage);
                      if (event.progress) {
                        setTranslationProgressPercent(Math.min(92, Math.max(15, event.progress)));
                      }
                      if (event.activeApi) {
                        setTranslationActiveApi(event.activeApi);
                        setActiveApi(event.activeApi);
                      }
                    } else if (event.type === 'log') {
                      setLogs((prev) => [...prev, event.log]);
                    } else if (event.type === 'api_handover') {
                      setHandovers((prev) => [...prev, event.handover]);
                      if (event.activeApi) {
                        setTranslationActiveApi(event.activeApi);
                        setActiveApi(event.activeApi);
                      }
                    } else if (event.type === 'segment_translated') {
                      setLiveSegments((prev) => {
                        const map = new Map<number, TimingSegment>();
                        for (const s of prev) {
                          if (s && typeof s.id === 'number') map.set(s.id, s);
                        }
                        if (event.segment && typeof event.segment.id === 'number') {
                          map.set(event.segment.id, event.segment);
                        }
                        return Array.from(map.values()).sort((a, b) => (a.id - b.id) || (a.start_seconds - b.start_seconds));
                      });
                      if (event.apiSlot) {
                        setTranslationActiveApi(event.apiSlot);
                        setActiveApi(event.apiSlot);
                      }
                      if (event.totalCount && event.completedCount) {
                        const segPercent = 35 + Math.round((event.completedCount / event.totalCount) * 60);
                        setTranslationProgressPercent(Math.min(96, segPercent));
                        setTranslationCurrentStage(
                          `ترجمه زنده قطعات: ${event.completedCount} از ${event.totalCount} قطعه تکمیل شد (API شماره ${event.apiSlot})`
                        );
                      }
                    } else if (event.type === 'done') {
                      setPersianTranscript(event.persianTranscription);
                      setEnglishTranslation(event.englishTranslation);
                      if (event.timingJson) {
                        if (Array.isArray(event.timingJson.segments)) {
                          const strictlyCoupled = event.timingJson.segments.map((seg: any, idx: number) => ({
                            ...seg,
                            id: typeof seg.id === 'number' ? seg.id : (idx + 1),
                          })).sort((a: any, b: any) => (a.id - b.id) || (a.start_seconds - b.start_seconds));
                          event.timingJson.segments = strictlyCoupled;
                          setLiveSegments(strictlyCoupled);
                        }
                        setTimingJson(event.timingJson);
                      }
                      if (event.handovers) setHandovers(event.handovers);
                      if (event.logs && Array.isArray(event.logs)) setLogs(event.logs);
                      setExtractionApiUsed(event.extractionApiUsed);
                      setTranslationActiveApi(event.extractionApiUsed);
                      setActiveApi(event.extractionApiUsed);

                      setTranslationProgressPercent(100);
                      setTranslationCurrentStage('استخراج و ترجمه متن گفتار با موفقیت ۱۰۰٪ تکمیل شد!');
                      streamCompleted = true;

                      if (currentUser && event.persianTranscription && event.englishTranslation) {
                        saveTranslationToD1({
                          title: selectedFile.name || 'ترجمه صوتی',
                          targetLangCode: selectedTargetLanguage.code,
                          targetLangName: selectedTargetLanguage.nameFa,
                          persianText: event.persianTranscription,
                          translatedText: event.englishTranslation,
                          segmentsCount: event.timingJson?.segments?.length,
                          durationSeconds: audioDuration || undefined,
                        }).catch((e) => console.warn('Auto-save to D1 error:', e));
                      }
                    } else if (event.type === 'error') {
                      lastAuthoritativeError = event.error || 'خطا در فرآیند استخراج و ترجمه';
                      throw new Error(lastAuthoritativeError);
                    }
                  } catch (e: any) {
                    if (event?.type === 'error' || e.message?.includes('خطا')) {
                      lastAuthoritativeError = e.message || lastAuthoritativeError;
                      throw e;
                    }
                  }
                }
              }
            }
          } finally {
            clearInterval(chunkInterval);
          }
        }
      } catch (streamErr: any) {
        if (!lastAuthoritativeError && streamErr?.message) {
          lastAuthoritativeError = streamErr.message;
        }
        console.warn('Stream attempt notice:', streamErr?.message || streamErr);
      }

      const isTerminalError = (err: string | null): boolean => {
        if (!err) return false;
        const lower = err.toLowerCase();
        return (
          lower.includes('429') ||
          lower.includes('quota') ||
          lower.includes('سهمیه') ||
          lower.includes('rate_limit') ||
          lower.includes('rate limit') ||
          lower.includes('exhausted') ||
          lower.includes('اشتراک') ||
          lower.includes('subscription') ||
          lower.includes('403') ||
          lower.includes('401') ||
          lower.includes('نامعتبر') ||
          lower.includes('کلید api') ||
          lower.includes('api_key') ||
          lower.includes('حداقل یک کلید')
        );
      };

      // Step B: If streaming did not complete and error was not terminal, fall back to direct JSON endpoint
      if (!streamCompleted && !isTerminalError(lastAuthoritativeError)) {
        setTranslationCurrentStage('در حال استخراج و ترجمه مستقیم از طریق سرور سریع...');
        setTranslationProgressPercent(45);

        try {
          const directController = new AbortController();
          const directTimeout = setTimeout(() => directController.abort(), 60000);

          const directRes = await fetch('/api/gemini/extract-and-translate', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(currentUser?.id ? { 'x-user-id': currentUser.id } : {}),
              ...(currentUser?.email ? { 'x-user-email': currentUser.email } : {}),
            },
            body: JSON.stringify(payload),
            signal: directController.signal,
          });

          clearTimeout(directTimeout);

          if (directRes.ok) {
            const data = await directRes.json();
            if (data && !data.error) {
              setPersianTranscript(data.persianTranscription || '');
              setEnglishTranslation(data.englishTranslation || '');
              if (data.timingJson) {
                if (Array.isArray(data.timingJson.segments)) {
                  const strictlyCoupled = data.timingJson.segments.map((seg: any, idx: number) => ({
                    ...seg,
                    id: typeof seg.id === 'number' ? seg.id : (idx + 1),
                  })).sort((a: any, b: any) => (a.id - b.id) || (a.start_seconds - b.start_seconds));
                  data.timingJson.segments = strictlyCoupled;
                  setLiveSegments(strictlyCoupled);
                }
                setTimingJson(data.timingJson);
              }
              if (data.handovers) setHandovers(data.handovers);
              if (data.logs && Array.isArray(data.logs)) setLogs(data.logs);
              setExtractionApiUsed(data.extractionApiUsed);
              setTranslationActiveApi(data.extractionApiUsed);
              setActiveApi(data.extractionApiUsed);

              setTranslationProgressPercent(100);
              setTranslationCurrentStage('استخراج و ترجمه متن گفتار با موفقیت ۱۰۰٪ تکمیل شد!');
              streamCompleted = true;

              if (currentUser && data.persianTranscription && data.englishTranslation) {
                saveTranslationToD1({
                  title: selectedFile.name || 'ترجمه صوتی',
                  targetLangCode: selectedTargetLanguage.code,
                  targetLangName: selectedTargetLanguage.nameFa,
                  persianText: data.persianTranscription,
                  translatedText: data.englishTranslation,
                  segmentsCount: data.timingJson?.segments?.length,
                  durationSeconds: audioDuration || undefined,
                }).catch((e) => console.warn('Auto-save to D1 error:', e));
              }
            } else if (data?.error) {
              lastAuthoritativeError = data.error;
            }
          } else {
            const errData = await directRes.json().catch(() => ({}));
            lastAuthoritativeError = errData.error || `خطای پاسخ سرور (کد ${directRes.status})`;
          }
        } catch (directErr: any) {
          console.warn('Server direct endpoint notice:', directErr?.message || directErr);
          if (!lastAuthoritativeError) {
            lastAuthoritativeError = directErr?.message || 'عدم دسترسی به سرور هوش مصنوعی';
          }
        }
      }

      // Step C: Resilient Browser-Direct Gemini Extraction (Only if custom keys exist and not terminal quota/auth error)
      const hasCustomExtractionKeys = extractionKeys.some((k) => k && k.trim().length > 10);
      if (!streamCompleted && hasCustomExtractionKeys && !isTerminalError(lastAuthoritativeError)) {
        setTranslationCurrentStage('اتصال مستقیم مرورگر به هوش مصنوعی گوگل جهت استخراج و ترجمه...');
        setTranslationProgressPercent(65);

        try {
          const browserResult = await directBrowserGeminiExtract({
            audioBase64,
            mimeType: selectedFile.type || 'audio/mp3',
            fileName: selectedFile.name,
            inputDurationSeconds: audioDuration || undefined,
            targetLanguage: selectedTargetLanguage,
            apiKeys: extractionKeys,
            preferredModels: extractionModels,
            onProgress: (stageText, percent, apiSlot) => {
              setTranslationCurrentStage(stageText);
              if (percent) setTranslationProgressPercent(percent);
              if (apiSlot) {
                setTranslationActiveApi(apiSlot);
                setActiveApi(apiSlot);
              }
            },
            onLog: (type, msg, apiUsed) => {
              setLogs((prev) => [
                ...prev,
                {
                  timestamp: new Date().toLocaleTimeString('fa-IR'),
                  type,
                  message: msg,
                  apiUsed,
                },
              ]);
            },
          });

          if (browserResult && browserResult.persianTranscription) {
            setPersianTranscript(browserResult.persianTranscription);
            setEnglishTranslation(browserResult.englishTranslation);
            if (browserResult.timingJson) {
              if (Array.isArray(browserResult.timingJson.segments)) {
                const strictlyCoupled = browserResult.timingJson.segments.map((seg: any, idx: number) => ({
                  ...seg,
                  id: typeof seg.id === 'number' ? seg.id : (idx + 1),
                })).sort((a: any, b: any) => (a.id - b.id) || (a.start_seconds - b.start_seconds));
                (browserResult.timingJson as any).segments = strictlyCoupled;
                setLiveSegments(strictlyCoupled);
              }
              setTimingJson(browserResult.timingJson as any);
            }
            if (browserResult.handovers) setHandovers(browserResult.handovers);
            if (browserResult.logs && Array.isArray(browserResult.logs)) setLogs(browserResult.logs);
            setExtractionApiUsed(browserResult.extractionApiUsed);
            setTranslationActiveApi(browserResult.extractionApiUsed);
            setActiveApi(browserResult.extractionApiUsed);

            setTranslationProgressPercent(100);
            setTranslationCurrentStage('استخراج و ترجمه متن گفتار با موفقیت ۱۰۰٪ تکمیل شد!');
            streamCompleted = true;

            if (currentUser && browserResult.persianTranscription && browserResult.englishTranslation) {
              saveTranslationToD1({
                title: selectedFile.name || 'ترجمه صوتی',
                targetLangCode: selectedTargetLanguage.code,
                targetLangName: selectedTargetLanguage.nameFa,
                persianText: browserResult.persianTranscription,
                translatedText: browserResult.englishTranslation,
                segmentsCount: browserResult.timingJson?.segments?.length,
                durationSeconds: audioDuration || undefined,
              }).catch((e) => console.warn('Auto-save to D1 error:', e));
            }
          }
        } catch (bErr: any) {
          console.warn('Browser direct extract failed:', bErr);
          if (!lastAuthoritativeError) {
            lastAuthoritativeError = bErr?.message;
          }
        }
      }

      if (!streamCompleted) {
        throw new Error(lastAuthoritativeError || 'عملیات استخراج و ترجمه متن متوقف شد. لطفاً کلیدها یا اتصال اینترنت را بررسی فرمایید.');
      }
    } catch (err: any) {
      console.error('Extraction/Translation error:', err);
      const msg = err.message || 'خطا در استخراج متن و ترجمه صوتی';
      setErrorMessage(msg);
      setTranslationProgressPercent(0);
      setTranslationCurrentStage(`خطا: ${msg}`);
    } finally {
      if (overallWatchdog) clearTimeout(overallWatchdog);
      setIsExtracting(false);
    }
  };

  // Step 2: Dedicated Audio Dubbing Process (تولید دوبله صوتی مجزا)
  const handleConfirmAndSynthesize = async (
    verifiedFa: string,
    verifiedEn: string,
    verifiedTimingJson?: TemporalAlignmentJson
  ) => {
    if (!selectedFile) return;

    const hasUserProvidedKeys = apiKeys.some((k) => k.key.trim().length > 10);
    if (!hasUserProvidedKeys && !hasActiveSubscription && !hasDefaultKey) {
      setErrorMessage(
        'مهلت اشتراک تست ۲ روزه شما به پایان رسیده است یا اشتراک فعالی ندارید. می‌توانید با وارد کردن کلیدهای اختصاصی API جمینای خود در بخش اسلات‌ها به رایگان دوبله کنید یا اشتراک خود را تمدید فرمایید.'
      );
      setIsSubscriptionDropdownOpen(true);
      return;
    }

    setIsSynthesizing(true);
    setErrorMessage(null);
    setIsVerified(true);
    setPersianTranscript(verifiedFa);
    setEnglishTranslation(verifiedEn);
    if (verifiedTimingJson) {
      setTimingJson(verifiedTimingJson);
    }

    setAudioDubbingProgressPercent(15);
    setAudioDubbingStage(
      `صحت ترجمه تایید شد؛ در حال آغاز پروسه دوبله صوتی به زبان ${selectedTargetLanguage.nameFa} با گوینده "${selectedVoice}"...`
    );
    setAudioDubbingActiveApi(4);
    setActiveApi(4);

    setCollapsedSections((prev) => ({
      ...prev,
      'section-progress': false,
      'section-result': false,
    }));

    setLogs((prev) => [
      ...prev,
      {
        timestamp: new Date().toLocaleTimeString('fa-IR'),
        type: 'info',
        message: `آغاز سنتز صدای دوبله به زبان ${selectedTargetLanguage.nameFa} با گوینده "${selectedVoice}" و کلیدهای صوتی ۴ تا ۶...`,
      },
    ]);

    const ttsKeys = apiKeys
      .filter((k) => k.role === 'tts')
      .map((k) => k.key);
    const ttsModels = apiKeys
      .filter((k) => k.role === 'tts')
      .map((k) => normalizeTtsModel(k.selectedModel));

    // Progression timer for realistic audio synthesis stages
    const timer = setInterval(() => {
      setAudioDubbingProgressPercent((prev) => {
        if (prev < 45) {
          setAudioDubbingStage(`سنتز صدا با هوش مصنوعی جمینای (گوینده ${selectedVoice})...`);
          return prev + 10;
        }
        if (prev < 75) {
          setAudioDubbingStage('انطباق زمانی امواج صوتی با طول فایل اصلی با الگوریتم SOLA...');
          return prev + 10;
        }
        if (prev < 94) {
          setAudioDubbingStage('کدگذاری و تبدیل فشرده‌سازی صوتی به فرمت MP3 با کیفیت بالا...');
          return prev + 4;
        }
        return prev;
      });
    }, 1200);

    try {
      const response = await fetch('/api/gemini/synthesize-voice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(currentUser?.id ? { 'x-user-id': currentUser.id } : {}),
          ...(currentUser?.email ? { 'x-user-email': currentUser.email } : {}),
        },
        body: JSON.stringify({
          englishTranslation: verifiedEn,
          persianTranscription: verifiedFa,
          timingJson: verifiedTimingJson || timingJson,
          targetDurationSeconds: audioDuration || undefined,
          fileName: selectedFile.name,
          voiceName: selectedVoice,
          targetLanguage: selectedTargetLanguage,
          ttsKeys,
          ttsModels,
          extractionApiUsed: extractionApiUsed || 1,
          previousLogs: logs,
        }),
        signal: AbortSignal.timeout(60000),
      });

      clearInterval(timer);
      const data = await response.json();
      if (data.logs && Array.isArray(data.logs)) {
        setLogs(data.logs);
      }

      if (!response.ok) {
        throw new Error(data.error || 'خطا در تولید فایل صوتی دوبله');
      }

      setDubbingResult(data);

      // Trigger high-quality immediate auto-download (since no remote database stores user files)
      if (data.outputAudioBase64) {
        const defaultName = `${selectedFile.name.replace(/\.[^/.]+$/, '')}-${selectedTargetLanguage.code}-dubbed.mp3`;
        const downloadName = data.outputFileName || defaultName;
        triggerAudioAutoDownload(
          data.outputAudioBase64,
          downloadName,
          data.outputMimeType || 'audio/mp3'
        );
        setLogs((prev) => [
          ...prev,
          {
            timestamp: new Date().toLocaleTimeString('fa-IR'),
            type: 'success',
            message: `📥 دانلود خودکار فوری: فایل صوتی "${downloadName}" بلافاصله با بالاترین کیفیت بر روی دستگاه شما ذخیره گردید.`,
          },
        ]);
      }

      setAudioDubbingProgressPercent(100);
      setAudioDubbingStage('دوبله صوتی با موفقیت تولید و دانلود شد. اکنون می‌توانید این صدای بدست آمده را جایگزین صدای اصلی ویدیو کنید یا در یوتیوب بارگذاری نمایید.');
      setAudioDubbingActiveApi(data.ttsApiUsed);
      setActiveApi(data.ttsApiUsed);
    } catch (err: any) {
      clearInterval(timer);
      setErrorMessage(err.message || 'خطا در تبدیل متن به صدا');
      setAudioDubbingStage('خطا در مرحله تولید صدا');
    } finally {
      setIsSynthesizing(false);
    }
  };

  // 1-Click Direct Dubbing (Extract + Translate + Synthesize automatically with Exact Duration)
  const handleDirectDubbing = async () => {
    if (!audioBase64 || !selectedFile) {
      setErrorMessage('لطفاً ابتدا فایل صوتی گفتار فارسی (MP3) را انتخاب کنید.');
      return;
    }

    const hasUserProvidedKeys = apiKeys.some((k) => k.key.trim().length > 10);
    if (!hasUserProvidedKeys && !hasActiveSubscription && !hasDefaultKey) {
      setErrorMessage(
        'مهلت اشتراک تست ۲ روزه شما به پایان رسیده است یا اشتراک فعالی ندارید. می‌توانید با وارد کردن کلیدهای اختصاصی API جمینای خود در بخش اسلات‌ها به رایگان دوبله کنید یا اشتراک خود را تمدید فرمایید.'
      );
      setIsSubscriptionDropdownOpen(true);
      return;
    }

    const hasAnyKey = apiKeys.some((k) => k.key.trim() !== '') || hasDefaultKey;
    if (!hasAnyKey) {
      setErrorMessage('لطفاً حداقل یک کلید API جمینای وارد کرده و دکمه فراخوانی (Fetch) را بزنید.');
      return;
    }

    setIsDubbing(true);
    setErrorMessage(null);
    setDubbingResult(null);
    setLiveSegments([]);
    setHandovers([]);

    // Open translation progress popup modal for text extraction phase
    setIsTranslationModalOpen(true);
    setTranslationProgressPercent(25);
    setTranslationCurrentStage('آغاز استخراج گفتار فارسی و ترجمه هماهنگ...');
    setTranslationActiveApi(1);
    setActiveApi(1);

    setCollapsedSections((prev) => ({
      ...prev,
      'section-progress': false,
      'section-verification': false,
      'section-result': false,
    }));

    setLogs([
      {
        timestamp: new Date().toLocaleTimeString('fa-IR'),
        type: 'info',
        message: `آغاز پایپ‌لاین دوبله به زبان ${selectedTargetLanguage.nameFa} برای فایل "${selectedFile.name}" با گوینده "${selectedVoice}"...`,
      },
    ]);

    const extractionKeys = apiKeys
      .filter((k) => k.role === 'extract_translate')
      .map((k) => k.key);
    const extractionModels = apiKeys
      .filter((k) => k.role === 'extract_translate')
      .map((k) => normalizeExtractionModel(k.selectedModel));

    const ttsKeys = apiKeys
      .filter((k) => k.role === 'tts')
      .map((k) => k.key);
    const ttsModels = apiKeys
      .filter((k) => k.role === 'tts')
      .map((k) => normalizeTtsModel(k.selectedModel));

    try {
      setTranslationProgressPercent(70);
      setTranslationCurrentStage('استخراج نشانه‌های گفتار و ترجمه هماهنگ قطعات زمانی...');

      const response = await fetch('/api/gemini/dub', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(currentUser?.id ? { 'x-user-id': currentUser.id } : {}),
          ...(currentUser?.email ? { 'x-user-email': currentUser.email } : {}),
        },
        body: JSON.stringify({
          audioBase64,
          mimeType: selectedFile.type || 'audio/mp3',
          fileName: selectedFile.name,
          inputDurationSeconds: audioDuration || undefined,
          targetDurationSeconds: audioDuration || undefined,
          voiceName: selectedVoice,
          targetLanguage: selectedTargetLanguage,
          extractionKeys,
          ttsKeys,
          extractionModels,
          ttsModels,
        }),
        signal: AbortSignal.timeout(75000),
      });

      // Text translation complete -> reaches 100%
      setTranslationProgressPercent(100);
      setTranslationCurrentStage('استخراج و ترجمه قطعات با موفقیت ۱۰۰٪ تکمیل شد!');

      // Close modal smoothly after completion
      setTimeout(() => {
        setIsTranslationModalOpen(false);
      }, 1200);

      // Now active in dedicated audio dubbing process
      setAudioDubbingProgressPercent(85);
      setAudioDubbingStage('در حال کدگذاری صوتی MP3 و انطباق ۱۰۰٪ طول زمان با صوت اول...');
      setAudioDubbingActiveApi(4);

      const data = await response.json();
      if (data.logs && Array.isArray(data.logs)) {
        setLogs(data.logs);
      }

      if (!response.ok) {
        throw new Error(data.error || 'فرآیند دوبله با خطا مواجه شد');
      }

      setPersianTranscript(data.persianTranscription);
      setEnglishTranslation(data.englishTranslation);
      if (data.timingJson) {
        setTimingJson(data.timingJson);
        if (data.timingJson.segments) {
          setLiveSegments(data.timingJson.segments);
        }
      }
      setExtractionApiUsed(data.extractionApiUsed);
      setIsVerified(true);
      setDubbingResult(data);

      // Trigger high-quality immediate auto-download (since no remote database stores user files)
      if (data.outputAudioBase64) {
        const defaultName = `${selectedFile.name.replace(/\.[^/.]+$/, '')}-${selectedTargetLanguage.code}-dubbed.mp3`;
        const downloadName = data.outputFileName || defaultName;
        triggerAudioAutoDownload(
          data.outputAudioBase64,
          downloadName,
          data.outputMimeType || 'audio/mp3'
        );
        setLogs((prev) => [
          ...prev,
          {
            timestamp: new Date().toLocaleTimeString('fa-IR'),
            type: 'success',
            message: `📥 دانلود خودکار فوری: فایل صوتی "${downloadName}" بلافاصله با بالاترین کیفیت بر روی دستگاه شما ذخیره گردید.`,
          },
        ]);
      }

      setAudioDubbingProgressPercent(100);
      setAudioDubbingStage('دوبله صوتی با موفقیت پایان یافت و دانلود شد. اکنون می‌توانید این صدای بدست آمده را جایگزین صدای اصلی ویدیو کنید یا در یوتیوب بارگذاری نمایید.');
      setAudioDubbingActiveApi(data.ttsApiUsed);
      setActiveApi(data.ttsApiUsed);
    } catch (err: any) {
      setErrorMessage(err.message || 'خطای غیرمنتظره در اجرای دوبله');
      setAudioDubbingStage('خطا در فرآیند دوبله صوتی');
      setIsTranslationModalOpen(false);
    } finally {
      setIsDubbing(false);
    }
  };

  const isAnyProcessing = isFetchingModels || isExtracting || isSynthesizing || isDubbing;

  return (
    <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col font-sans text-right" dir="rtl">
      <Header
        hasDefaultKey={hasDefaultKey}
        onBack={onBack}
        onOpenStartupWarning={() => setIsStartupWarningOpen(true)}
        onOpenAuth={() => (onNavigateToAuth ? onNavigateToAuth() : setIsAuthModalOpen(true))}
        onNavigateAdmin={onNavigateToAdmin}
        onNavigateUserDashboard={onNavigateToDashboard}
        onNavigateHistory={onNavigateToHistory}
        onNavigateGuide={onNavigateToGuide}
        onNavigateAuth={onNavigateToAuth}
      />

      {/* User Approval / Subscription Status Banner */}
      {currentUser && currentUser.role !== 'admin' && currentUser.status === 'pending' && (
        <div className="max-w-5xl mx-auto w-full px-4 pt-4">
          <div className="p-3.5 rounded-xl bg-amber-950/60 border border-amber-800/80 text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0"></span>
              <div>
                <span className="font-bold text-amber-100">وضعیت حساب: در انتظار تایید مدیریت</span>
                <p className="text-[11px] text-amber-300/80 mt-0.5">
                  حساب کاربری شما ثبت گردید. پس از تایید توسط مدیر سامانه و تعیین تعداد ماه‌های اشتراک، فعال خواهد شد.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
              <span className="text-[11px] font-bold text-amber-300 bg-amber-900/60 border border-amber-700/60 px-3 py-1 rounded-md">
                در انتظار تایید دوره
              </span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-neutral-700 bg-neutral-900/80 hover:bg-neutral-800 text-neutral-300 hover:text-red-300 text-xs font-semibold cursor-pointer transition-colors"
                title="خروج از حساب کاربری"
              >
                <LogOut className="w-3 h-3 text-red-400" />
                <span>خروج از حساب</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {currentUser && currentUser.role !== 'admin' && (currentUser.isExpired || isUserExpired) && (
        <div className="max-w-5xl mx-auto w-full px-4 pt-4">
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
              <div>
                <span className="font-bold text-rose-100">مهلت اشتراک آزمایشی ۲ روزه شما به پایان رسیده است</span>
                <p className="text-[11px] text-rose-300/80 mt-0.5">
                  مهلت ۲ روزه استفاده آزمایشی از اکانت شما بر اساس تاریخ ثبت نام به پایان رسیده است. جهت رفع محدودیت و استفاده از تمامی امکانات دوبله، لطفاً اشتراک خود را تمدید فرمایید.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
              <span className="text-[11px] font-bold text-rose-300 bg-rose-900/60 border border-rose-700/60 px-3 py-1 rounded-md">
                پایان مهلت ۲ روزه
              </span>
              <button
                type="button"
                onClick={() => setIsSubscriptionDropdownOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer transition-colors shadow-sm"
              >
                تمدید اشتراک
              </button>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-neutral-700 bg-neutral-900/80 hover:bg-neutral-800 text-neutral-300 hover:text-red-300 text-xs font-semibold cursor-pointer transition-colors"
                title="خروج از حساب کاربری"
              >
                <LogOut className="w-3 h-3 text-red-400" />
                <span>خروج از حساب</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* D1 Feedback notification */}
      {d1StatusMessage && (
        <div className="max-w-5xl mx-auto w-full px-4 pt-4">
          <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-800/80 text-emerald-300 text-xs flex items-center justify-between shadow-md">
            <span>{d1StatusMessage}</span>
            <button
              type="button"
              onClick={() => setD1StatusMessage(null)}
              className="text-emerald-400 hover:text-emerald-200 text-xs px-2 py-0.5"
            >
              بستن
            </button>
          </div>
        </div>
      )}

      {isDashboardActive ? (
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-4 pb-28 lg:py-6 sm:px-6">
          <TranslationsDashboard
            onBackToApp={() => setIsDashboardActive(false)}
            onApplyTranslationToDubbing={(persian, translated) => {
              setPersianTranscript(persian);
              setEnglishTranslation(translated);
              setIsVerified(false);
              setIsDashboardActive(false);
              setCollapsedSections((prev) => ({ ...prev, 'section-verification': false }));
            }}
          />
        </main>
      ) : (
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-4 pb-28 lg:py-6 sm:px-6 space-y-5">
          {/* Intro & Global Controls */}
          <div className="bg-[#13151c] border border-neutral-800 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-10 rounded-xl overflow-hidden shadow-md shadow-black/50 ring-1 ring-neutral-700/60 shrink-0 flex items-center justify-center bg-black p-0.5 lg:hidden mt-0.5">
                <img
                  src="/logo.webp"
                  alt="دوبله یوتیوب | youtube-dubb.ir"
                  className="w-full h-full object-contain rounded-lg"
                  width="48"
                  height="40"
                  loading="eager"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-lg font-black text-neutral-100 tracking-tight">
                    سامانه هوشمند دوبله صدای فارسی به زبان‌های بین‌المللی • دوبله یوتیوب
                  </h2>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-950/70 text-red-400 border border-red-800/70 font-bold" dir="ltr">
                    youtube-dubb.ir
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-1 max-w-2xl leading-relaxed">
                  دوبله سریع، باکیفیت و بدون انیمیشن‌های سنگین. پشتیبانی از ۶ کلید گوگل جمینای با انتقال خودکار در صورت محدودیت مصرف (Failover)، امکان انتخاب ۱۹ زبان هدف، تایید صحت ترجمه قبل از تولید صدا و دانلود فایل صوتی MP3.
                </p>
                <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-red-950/50 border border-red-800/60 text-xs font-bold text-red-300">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>دوبله یوتیوب = ترجمه - اصلاح - دوبله</span>
                </div>
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-2">
              <button
                type="button"
                onClick={expandAll}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 cursor-pointer"
              >
                <ChevronDown className="w-3.5 h-3.5" />
                <span>باز کردن همه</span>
              </button>
              <button
                type="button"
                onClick={collapseAll}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span>جمع کردن همه</span>
              </button>
            </div>
          </div>

          {/* Target Language Dropdown Menu (تمایل دارید به چه زبانی دوبله شود) */}
          <TargetLanguageSelector
            selectedLanguage={selectedTargetLanguage}
            onSelectLanguage={handleSelectTargetLanguage}
            disabled={isAnyProcessing}
          />

          {/* Collapsible Section: Voice Selector (زیر زبان مقصد) */}
          <CollapsibleSection
            id="section-voice"
            title="انتخاب صدای گوینده"
            tooltip="لحن و جنس صدای هوش مصنوعی را متناسب با محتوای خود انتخاب کنید."
            icon={<Mic className="w-5 h-5 text-red-500" />}
            isOpen={!collapsedSections['section-voice']}
            onToggle={() => toggleSection('section-voice')}
            badge={
              (() => {
                const activeVoiceObj = VOICES.find((v) => v.id === selectedVoice);
                return !hasActiveSubscription ? (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-amber-950/60 text-amber-300 border border-amber-800/60 flex items-center gap-1.5">
                    {activeVoiceObj?.avatarUrl && (
                      <img
                        src={activeVoiceObj.avatarUrl}
                        alt={selectedVoice}
                        className="w-4 h-4 rounded-full object-cover border border-amber-500/40 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <Lock className="w-3 h-3 text-amber-400" />
                    <span>{selectedVoice} (نیازمند اشتراک)</span>
                  </span>
                ) : (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700 flex items-center gap-1.5">
                    {activeVoiceObj?.avatarUrl && (
                      <img
                        src={activeVoiceObj.avatarUrl}
                        alt={selectedVoice}
                        className="w-4 h-4 rounded-full object-cover border border-neutral-600 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <span>{selectedVoice}</span>
                  </span>
                );
              })()
            }
          >
            <VoiceSelector
              selectedVoice={selectedVoice}
              onSelectVoice={handleSelectVoice}
              targetLanguage={selectedTargetLanguage}
            />
          </CollapsibleSection>

          {/* Subscription & Promo Code Dropdown */}
          <SubscriptionDropdown
            isOpen={isSubscriptionDropdownOpen}
            onToggle={() => setIsSubscriptionDropdownOpen(!isSubscriptionDropdownOpen)}
            onRequestLogin={() => setIsAuthModalOpen(true)}
            onNavigateDashboard={onNavigateToDashboard}
          />

          {/* Collapsible Section: API Keys Configuration */}
          <CollapsibleSection
            id="section-api"
            title="کلیدهای API گوگل جمینای"
            tooltip={`۳ کلید اول برای استخراج و ترجمه به ${selectedTargetLanguage.nameFa}، ۳ کلید دوم برای تبدیل متن به صدا (TTS)`}
            icon={<KeyRound className="w-5 h-5 text-red-500" />}
            isOpen={!collapsedSections['section-api']}
            onToggle={() => toggleSection('section-api')}
            badge={
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-red-950/50 text-red-300 border border-red-800/60">
                ۶ اسلات
              </span>
            }
          >
            <ApiKeysConfig
              apiKeys={apiKeys}
              onChangeKey={handleKeyChange}
              onChangeName={handleKeyNameChange}
              onChangeModel={handleModelChange}
              onFetchModels={handleFetchModels}
              isFetchingModels={isFetchingModels}
              onClearAll={handleClearAllKeys}
              onSaveToD1={handleSaveKeysToD1}
              isLoggedIn={!!currentUser}
              autoSaveStatus={autoSaveStatus}
              hasActiveSubscription={hasActiveSubscription}
              onOpenSubscription={() => setIsSubscriptionDropdownOpen(true)}
            />
          </CollapsibleSection>

        {/* 3. Collapsible Section: Audio File Uploader */}
        <CollapsibleSection
          id="section-audio"
          title="بارگذاری فایل صوتی"
          tooltip="فایل صوتی فارسی را جهت پیاده‌سازی و دوبله انتخاب کنید."
          icon={<UploadCloud className="w-5 h-5 text-red-500" />}
          isOpen={!collapsedSections['section-audio']}
          onToggle={() => toggleSection('section-audio')}
          badge={
            selectedFile ? (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-800/70 font-mono" dir="ltr">
                {selectedFile.name}
              </span>
            ) : undefined
          }
        >
          <AudioUploader
            selectedFile={selectedFile}
            audioBase64={audioBase64}
            audioDuration={audioDuration}
            onFileSelected={handleFileSelected}
            onClearFile={handleClearFile}
            onLoadSample={handleLoadSample}
            onLoadSalehiSample={handleLoadSalehiSample}
          />
        </CollapsibleSection>

        {/* Workflow Action Bar */}
        <div className="relative group bg-[#13151c] border border-neutral-800 rounded-xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden">
          <BorderBeam size="md" colorVariant="colorful" hoverOnly={true} borderRadius={12} />
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-neutral-100">
              عملیات دوبله صوتی
            </h3>
            <InfoTooltip text="استخراج متن و ترجمه با ۱ کلید رایگان است؛ دوبله و تبدیل متن ترجمه شده به ویس نیازمند اشتراک است." />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Action 1: Extract & Translate first for user verification */}
            <button
              type="button"
              id="extract-and-verify-button"
              onClick={handleExtractAndVerify}
              disabled={isAnyProcessing || !selectedFile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              <FileCheck className="w-4 h-4 text-blue-400" />
              <span>
                {isExtracting ? 'در حال استخراج و ترجمه...' : 'استخراج و بررسی ترجمه'}
              </span>
            </button>

            {/* Action 2: Direct Full Dubbing */}
            <button
              type="button"
              id="direct-dubbing-button"
              onClick={handleDirectDubbing}
              disabled={isAnyProcessing || !selectedFile}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md disabled:opacity-50 ${
                !hasActiveSubscription
                  ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-amber-600/50 shadow-amber-950/20'
                  : 'bg-red-600 hover:bg-red-500 text-white shadow-red-950/50'
              }`}
              title={!hasActiveSubscription ? 'دوبله تبدیل متن ترجمه شده به ویس نیازمند اشتراک است' : undefined}
            >
              {isDubbing ? (
                <span>در حال دوبله کامل...</span>
              ) : (
                <>
                  {!hasActiveSubscription ? (
                    <Lock className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-300" />
                  )}
                  <span>دوبله مستقیم</span>
                  {!hasActiveSubscription && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950/80 text-amber-300 border border-amber-700/60 font-medium">
                      نیازمند اشتراک
                    </span>
                  )}
                  <ArrowRight className="w-3.5 h-3.5 mr-1" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Error notification if any */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/80 flex items-start gap-3 text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">پیام سیستم</p>
              <p className="mt-0.5 leading-relaxed">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* 4. Collapsible Section: Transcript & Translation Verification */}
        {(persianTranscript || isExtracting) && (
          <CollapsibleSection
            id="section-verification"
            title="بازبینی متن و ترجمه"
            tooltip="بررسی دقیق متن گفتار استخراج‌شده و ترجمه آن قبل از تبدیل به صدا."
            icon={<FileCheck className="w-5 h-5 text-blue-400" />}
            isOpen={!collapsedSections['section-verification']}
            onToggle={() => toggleSection('section-verification')}
            badge={
              isVerified ? (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-800/70 font-medium">
                  ✓ تایید شده
                </span>
              ) : (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-950/60 text-amber-300 border border-amber-800/70 font-medium">
                  در انتظار تایید
                </span>
              )
            }
          >
            <TranscriptVerification
              persianText={persianTranscript}
              englishText={englishTranslation}
              initialTimingJson={timingJson}
              targetDurationSeconds={audioDuration}
              targetLanguage={selectedTargetLanguage}
              apiKeys={apiKeys}
              onConfirmTranslation={handleConfirmAndSynthesize}
              isSynthesizing={isSynthesizing}
              isConfirmed={isVerified}
              extractionApiUsed={extractionApiUsed}
              hasActiveSubscription={hasActiveSubscription}
              onRequestSubscription={() => {
                setErrorMessage(
                  'دوبله و تبدیل متن ترجمه شده به ویس نیازمند اشتراک است. لطفاً اشتراک تهیه نمایید یا از کد تخفیف اختصاصی استفاده نمایید.'
                );
                setIsSubscriptionDropdownOpen(true);
              }}
            />
          </CollapsibleSection>
        )}

        {/* 5. Collapsible Section: Dedicated Audio Dubbing Progress Bar & Logs */}
        {(audioDubbingProgressPercent > 0 || logs.length > 0 || isSynthesizing || isDubbing) && (
          <CollapsibleSection
            id="section-progress"
            title="روند پردازش دوبله صوتی"
            tooltip={`سنتز صدا به زبان ${selectedTargetLanguage.nameFa} با تطابق زمانی کامل و صدور فایل MP3.`}
            icon={<Activity className="w-5 h-5 text-red-500" />}
            isOpen={!collapsedSections['section-progress']}
            onToggle={() => toggleSection('section-progress')}
            badge={
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-red-600 text-white">
                {audioDubbingProgressPercent}٪
              </span>
            }
          >
            <DubbingProgressBar
              isDubbing={isSynthesizing || (isDubbing && !isTranslationModalOpen)}
              progressPercent={audioDubbingProgressPercent}
              currentStage={audioDubbingStage}
              logs={logs}
              activeApi={audioDubbingActiveApi || activeApi}
              liveSegments={liveSegments}
              handovers={handovers}
            />
          </CollapsibleSection>
        )}

        {/* 6. Collapsible Section: Dubbing Result & MP3 Download */}
        {dubbingResult && (
          <CollapsibleSection
            id="section-result"
            title="نتیجه دوبله صوتی"
            tooltip="پخش صوت، مقایسه زمان و دریافت فایل صوتی دوبله (MP3)."
            icon={<Download className="w-5 h-5 text-emerald-400" />}
            isOpen={!collapsedSections['section-result']}
            onToggle={() => toggleSection('section-result')}
            badge={
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-800/70 font-bold">
                خروجی MP3 آماده است
              </span>
            }
          >
            <DubbingResultView
              result={dubbingResult}
              inputAudioBase64={audioBase64}
              targetLanguage={selectedTargetLanguage}
            />
          </CollapsibleSection>
        )}
      </main>
      )}

      {/* Dedicated Translation Progress Popup Modal (پاپ‌آپ درصد روند ترجمه برای متن تا ۱۰۰٪ و بسته‌شدن خودکار) */}
      <TranslationProgressModal
        isOpen={isTranslationModalOpen}
        onClose={() => {
          setIsTranslationModalOpen(false);
          setCollapsedSections((prev) => ({ ...prev, 'section-verification': false }));
        }}
        progressPercent={translationProgressPercent}
        currentStage={translationCurrentStage}
        activeApi={translationActiveApi}
        liveSegments={liveSegments}
        handovers={handovers}
        logs={logs}
        isExtracting={isExtracting}
        targetLanguage={selectedTargetLanguage}
        errorMessage={errorMessage}
        onRetry={() => handleExtractAndVerify()}
        onOpenApiSettings={() => {
          setCollapsedSections((prev) => ({ ...prev, 'section-api': false }));
          setTimeout(() => {
            const el = document.getElementById('section-api-header') || document.getElementById('api-keys-config-card');
            el?.scrollIntoView({ behavior: 'smooth' });
          }, 150);
        }}
        onOpenSubscription={() => {
          setIsSubscriptionDropdownOpen(true);
        }}
      />

      {/* Startup Warning & Guidelines Modal (اخطار بستن تب‌ها و پیشنهاد فرمت‌های AAC/MP3) */}
      <StartupWarningModal
        isOpen={isStartupWarningOpen}
        onClose={() => setIsStartupWarningOpen(false)}
        onOpenGuide={() => {
          setIsStartupWarningOpen(false);
          if (onNavigateToGuide) {
            onNavigateToGuide();
          } else {
            if (window.history.pushState) {
              window.history.pushState(null, '', '/guide');
            }
            window.dispatchEvent(new PopStateEvent('popstate'));
          }
        }}
      />

      {/* Cloud Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          setD1StatusMessage('با موفقیت وارد حساب ابری شدید.');
          setTimeout(() => {
            setD1StatusMessage(null);
            if (onNavigateToDashboard) {
              onNavigateToDashboard();
            }
          }, 800);
        }}
      />

      {/* Footer */}
      <footer className="border-t border-neutral-800 bg-[#13151c] py-5 pb-24 lg:pb-5 mt-12 text-xs text-neutral-400">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
          <div>
            <p className="font-medium text-neutral-200">
              © {new Date().getFullYear()} <strong>دوبله یوتیوب</strong> (<span dir="ltr">youtube-dubb.ir</span>) — سامانه تخصصی دوبله صدای فارسی به ۱۹ زبان بین‌المللی.
            </p>
            <p className="text-neutral-500 mt-0.5">
              مبتنی بر مدل‌های پیشرفته هوش مصنوعی Gemini 3.8 Flash و Gemini Flash TTS با هماهنگی زمانی دقیق
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 text-neutral-500 text-xs">
            {onBack && (
              <>
                <button
                  type="button"
                  onClick={onBack}
                  className="text-neutral-400 hover:text-red-400 font-medium transition-colors cursor-pointer"
                >
                  راهنمای گام‌به‌گام
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={onBack}
                  className="text-neutral-400 hover:text-red-400 font-medium transition-colors cursor-pointer"
                >
                  سوالات متداول
                </button>
                <span>•</span>
              </>
            )}
            <span>
              طراحی تخصصی از{' '}
              <a
                href="https://sorena-it.ir"
                target="_blank"
                rel="noopener noreferrer"
                className="text-neutral-400 hover:text-red-400 font-semibold transition-colors duration-200 underline decoration-neutral-700 hover:decoration-red-400 underline-offset-4"
              >
                Sorena-IT
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default DubbingView;
