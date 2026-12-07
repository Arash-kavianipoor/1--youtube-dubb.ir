export interface TargetLanguage {
  code: string;
  nameFa: string;
  nameEn: string;
  nativeName: string;
  flag: string;
  direction: 'ltr' | 'rtl';
}

export const SUPPORTED_TARGET_LANGUAGES: TargetLanguage[] = [
  { code: 'en', nameFa: 'انگلیسی (پیش‌فرض)', nameEn: 'English', nativeName: 'English', flag: '🇬🇧', direction: 'ltr' },
  { code: 'de', nameFa: 'آلمانی', nameEn: 'German', nativeName: 'Deutsch', flag: '🇩🇪', direction: 'ltr' },
  { code: 'fr', nameFa: 'فرانسوی', nameEn: 'French', nativeName: 'Français', flag: '🇫🇷', direction: 'ltr' },
  { code: 'es', nameFa: 'اسپانیایی', nameEn: 'Spanish', nativeName: 'Español', flag: '🇪🇸', direction: 'ltr' },
  { code: 'tr', nameFa: 'ترکی استانبولی', nameEn: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷', direction: 'ltr' },
  { code: 'ar', nameFa: 'عربی', nameEn: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', direction: 'rtl' },
  { code: 'it', nameFa: 'ایتالیایی', nameEn: 'Italian', nativeName: 'Italiano', flag: '🇮🇹', direction: 'ltr' },
  { code: 'ru', nameFa: 'روسی', nameEn: 'Russian', nativeName: 'Русский', flag: '🇷🇺', direction: 'ltr' },
  { code: 'zh', nameFa: 'چینی ماندارین', nameEn: 'Chinese (Mandarin)', nativeName: '中文', flag: '🇨🇳', direction: 'ltr' },
  { code: 'ja', nameFa: 'ژاپنی', nameEn: 'Japanese', nativeName: '日本語', flag: '🇯🇵', direction: 'ltr' },
  { code: 'ko', nameFa: 'کره‌ای', nameEn: 'Korean', nativeName: '한국어', flag: '🇰🇷', direction: 'ltr' },
  { code: 'hi', nameFa: 'هندی', nameEn: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳', direction: 'ltr' },
  { code: 'pt', nameFa: 'پرتغالی', nameEn: 'Portuguese', nativeName: 'Português', flag: '🇵🇹', direction: 'ltr' },
  { code: 'nl', nameFa: 'هلندی', nameEn: 'Dutch', nativeName: 'Nederlands', flag: '🇳🇱', direction: 'ltr' },
  { code: 'sv', nameFa: 'سوئدی', nameEn: 'Swedish', nativeName: 'Svenska', flag: '🇸🇪', direction: 'ltr' },
  { code: 'pl', nameFa: 'لهستانی', nameEn: 'Polish', nativeName: 'Polski', flag: '🇵🇱', direction: 'ltr' },
  { code: 'id', nameFa: 'اندونزیایی', nameEn: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: '🇮🇩', direction: 'ltr' },
  { code: 'ur', nameFa: 'اردو', nameEn: 'Urdu', nativeName: 'اردو', flag: '🇵🇰', direction: 'rtl' },
  { code: 'fa', nameFa: 'فارسی (بازتولید صدا)', nameEn: 'Persian (Farsi)', nativeName: 'فارسی', flag: '🇮🇷', direction: 'rtl' },
];

export interface GeminiApiKeyConfig {
  key: string;
  role: 'extract_translate' | 'tts';
  slot: number; // 1 to 6
  label: string;
  customName?: string; // Optional custom name assigned by user
  status: 'idle' | 'testing' | 'valid' | 'invalid' | 'rate_limited';
  statusMessage?: string;
  availableModels?: string[];
  selectedModel?: string;
}

export interface DubbingVoice {
  id: string;
  name: string;
  gender: 'Female' | 'Male' | 'Neutral';
  description: string;
  accent: string;
  avatarUrl?: string;
  sampleQuote?: string;
}

export interface TimingSegment {
  id: number;
  start_seconds: number;
  end_seconds: number;
  start_time: string; // e.g. "00:00.00"
  end_time: string;   // e.g. "00:04.25"
  duration_seconds: number;
  persian_text: string;
  english_text: string;
  pace?: 'slow' | 'normal' | 'fast';
  apiUsed?: number;
  isVerified?: boolean;
  verifiedAt?: string;
  refinementExplanation?: string;
}

export interface LiveTranslationSegment {
  id: number;
  start_seconds: number;
  end_seconds: number;
  start_time: string;
  end_time: string;
  duration_seconds: number;
  persian_text: string;
  english_text: string;
  apiUsed: number;
  status: 'translating' | 'completed';
}

export interface ApiHandoverEvent {
  fromApi: number;
  toApi: number;
  atSegmentId: number;
  reason: string;
  completedCount: number;
  remainingCount: number;
  timestamp: string;
}

export interface TemporalAlignmentJson {
  total_duration_seconds: number;
  speech_timing_mode: 'exact_temporal_alignment';
  audio_filename?: string;
  full_persian_transcript: string;
  full_english_translation: string;
  segments: TimingSegment[];
  alignment_status?: 'synchronized' | 'custom_edited';
}

export interface DubbingProcessLog {
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  apiUsed?: number;
  phase?: 'extraction' | 'translation' | 'tts';
}

export interface DubbingResult {
  persianTranscription: string;
  englishTranslation: string;
  timingJson?: TemporalAlignmentJson;
  outputAudioBase64: string;
  outputMimeType: string;
  outputFileName: string;
  inputFileName: string;
  inputDuration?: number;
  outputDuration?: number;
  isExactDurationMatched?: boolean;
  extractionApiUsed: number;
  ttsApiUsed: number;
  logs: DubbingProcessLog[];
}
