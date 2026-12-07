import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  UserCheck,
  Volume2,
  Pause,
  Check,
  Quote,
  Loader2,
} from 'lucide-react';
import { DubbingVoice, TargetLanguage } from '../types.ts';
import { InfoTooltip } from './Tooltip.tsx';
import {
  get10sVoiceSample,
  getVoiceQuoteForLanguage,
  VOICE_SAMPLE_SCRIPTS,
} from '../utils/voicePreviewHelper.ts';

import koreAvatar from '../assets/images/voice_kore_female.webp';
import puckAvatar from '../assets/images/voice_puck_male.webp';
import charonAvatar from '../assets/images/voice_charon_male.webp';
import fenrirAvatar from '../assets/images/voice_fenrir_male.webp';
import zephyrAvatar from '../assets/images/voice_zephyr_artist.webp';

interface VoiceSelectorProps {
  selectedVoice: string;
  onSelectVoice: (voiceId: string) => void;
  targetLanguage?: TargetLanguage;
}

export const VOICES: DubbingVoice[] = [
  {
    id: 'Kore',
    name: 'کوره (Kore)',
    gender: 'Female',
    description: 'لحن گرم و صمیمی مناسب مستند و پادکست',
    accent: 'زنانه • صمیمی و رسا',
    avatarUrl: koreAvatar,
    sampleQuote: VOICE_SAMPLE_SCRIPTS.Kore.persianQuote,
  },
  {
    id: 'Puck',
    name: 'پاک (Puck)',
    gender: 'Male',
    description: 'لحن شفاف و پرانرژی مناسب آموزش و ویدیو',
    accent: 'مردانه • پرانرژی و جوان',
    avatarUrl: puckAvatar,
    sampleQuote: VOICE_SAMPLE_SCRIPTS.Puck.persianQuote,
  },
  {
    id: 'Charon',
    name: 'شارون (Charon)',
    gender: 'Male',
    description: 'لحن عمیق و بم مناسب اخبار و بیانیه‌های رسمی',
    accent: 'مردانه • بم و فاخر',
    avatarUrl: charonAvatar,
    sampleQuote: VOICE_SAMPLE_SCRIPTS.Charon.persianQuote,
  },
  {
    id: 'Fenrir',
    name: 'فنریر (Fenrir)',
    gender: 'Male',
    description: 'لحن مقتدر و قاطع برای پرزنتیشن‌های تخصصی',
    accent: 'مردانه • مقتدر و محکم',
    avatarUrl: fenrirAvatar,
    sampleQuote: VOICE_SAMPLE_SCRIPTS.Fenrir.persianQuote,
  },
  {
    id: 'Zephyr',
    name: 'زفیر (Zephyr)',
    gender: 'Neutral',
    description: 'لحن ملایم و متعادل سازگار با هر نوع محتوا',
    accent: 'خنثی • متعادل و نرم',
    avatarUrl: zephyrAvatar,
    sampleQuote: VOICE_SAMPLE_SCRIPTS.Zephyr.persianQuote,
  },
];

export const VoiceSelector: React.FC<VoiceSelectorProps> = ({
  selectedVoice,
  onSelectVoice,
  targetLanguage,
}) => {
  // Voice sample playback states
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const [playbackProgress, setPlaybackProgress] = useState<number>(0);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(10);
  const [showQuoteVoiceId, setShowQuoteVoiceId] = useState<string | null>(null);

  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const activeCtxRef = useRef<AudioContext | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopAllAudio = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
      } catch {
        // ignore
      }
      activeSourceRef.current = null;
    }
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    setPlayingVoiceId(null);
    setLoadingVoiceId(null);
    setPlaybackProgress(0);
    setSecondsRemaining(10);
  };

  // Clean up audio playback on unmount
  useEffect(() => {
    return () => {
      stopAllAudio();
      if (activeCtxRef.current && activeCtxRef.current.state !== 'closed') {
        try {
          activeCtxRef.current.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const playVoiceSample = async (voiceId: string) => {
    // If already playing this voice, stop it
    if (playingVoiceId === voiceId) {
      stopAllAudio();
      return;
    }

    // Stop any previously playing audio
    stopAllAudio();

    setLoadingVoiceId(voiceId);
    setPlayingVoiceId(voiceId);
    setPlaybackProgress(0);
    setSecondsRemaining(10);
    setShowQuoteVoiceId(voiceId);

    const normVoice = (voiceId || 'Zephyr').toLowerCase();
    const currentLangCode = (targetLanguage?.code || 'fa').toLowerCase();

    // Prepare robust list of candidate URLs
    const bundledAsset = VOICE_SAMPLE_SCRIPTS[voiceId]?.audioUrl;
    const candidates: string[] = [
      `/voices/${currentLangCode}/${normVoice}.mp3`,
      `/voices/${normVoice}_${currentLangCode}.mp3`,
      `/api/voice-sample/${normVoice}/${currentLangCode}`,
      `/voices/${normVoice}.mp3`,
      `/api/voice-sample/${normVoice}`,
    ];
    if (bundledAsset && !candidates.includes(bundledAsset)) {
      candidates.push(bundledAsset);
    }

    let playbackStarted = false;

    // Strategy 1: Try HTML5 Audio with fallback candidates
    for (const url of candidates) {
      try {
        const audio = new Audio();
        audio.preload = 'auto';
        activeAudioRef.current = audio;

        audio.ontimeupdate = () => {
          const total = audio.duration || 10;
          const current = audio.currentTime;
          const pct = Math.min(100, Math.max(0, (current / total) * 100));
          const rem = Math.max(0, Math.ceil(total - current));
          setPlaybackProgress(pct);
          setSecondsRemaining(rem);
        };

        audio.onended = () => {
          setPlayingVoiceId(null);
          setPlaybackProgress(0);
          setSecondsRemaining(10);
        };

        audio.src = url;
        await audio.play();
        playbackStarted = true;
        setLoadingVoiceId(null);
        break;
      } catch (playErr: any) {
        if (playErr?.name === 'NotAllowedError') {
          // User interaction required by browser
          setLoadingVoiceId(null);
          return;
        }
        // Try next candidate
      }
    }

    // Strategy 2: If HTML5 Audio failed all candidates, use Web Audio API (in-memory buffer decoding)
    if (!playbackStarted) {
      for (const url of candidates) {
        try {
          const resp = await fetch(url);
          if (!resp.ok) continue;
          const arrayBuffer = await resp.arrayBuffer();

          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (!AudioContextClass) break;

          if (!activeCtxRef.current || activeCtxRef.current.state === 'closed') {
            activeCtxRef.current = new AudioContextClass();
          }
          const ctx = activeCtxRef.current;
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }

          const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(ctx.destination);

          const duration = audioBuffer.duration || 10;
          const startTime = ctx.currentTime;
          activeSourceRef.current = source;

          source.onended = () => {
            if (activeSourceRef.current === source) {
              stopAllAudio();
            }
          };

          source.start(0);
          playbackStarted = true;
          setLoadingVoiceId(null);

          // Update progress via timer for Web Audio API
          if (progressTimerRef.current) clearInterval(progressTimerRef.current);
          progressTimerRef.current = setInterval(() => {
            if (!activeCtxRef.current) return;
            const elapsed = activeCtxRef.current.currentTime - startTime;
            const pct = Math.min(100, Math.max(0, (elapsed / duration) * 100));
            const rem = Math.max(0, Math.ceil(duration - elapsed));
            setPlaybackProgress(pct);
            setSecondsRemaining(rem);
            if (elapsed >= duration) {
              stopAllAudio();
            }
          }, 100);

          break;
        } catch {
          // Continue to next candidate
        }
      }
    }

    if (!playbackStarted) {
      stopAllAudio();
    }
  };

  const handleTogglePlaySample = async (e: React.MouseEvent, voiceId: string) => {
    e.stopPropagation();
    await playVoiceSample(voiceId);
  };

  const handleCardClick = (voiceId: string) => {
    onSelectVoice(voiceId);
    playVoiceSample(voiceId);
  };

  return (
    <div className="space-y-4" dir="rtl">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-neutral-800/80">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-red-950/60 border border-red-800/50 flex items-center justify-center text-red-400 shrink-0">
            <Mic className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-neutral-200">
                گویندگان هوش مصنوعی جمینای (Gemini Studio TTS)
              </span>
              {targetLanguage && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-950/80 text-blue-300 border border-blue-800/50 font-medium">
                  برای دوبله به {targetLanguage.nameFa}
                </span>
              )}
              <InfoTooltip text="روی هر کارت یا آیکون بلندگو کلیک کنید تا معرفی صوتی ۱۰ ثانیه‌ای هر گوینده را قبل از دوبله بشنوید." />
            </div>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              با کلیک روی کارت هر گوینده، نمونه صدای او بلافاصله در مرورگر پخش و انتخاب می‌شود
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-neutral-300 px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center gap-1.5">
            <span className="text-neutral-400">گوینده فعال:</span>
            <span className="text-red-400 font-bold">{selectedVoice}</span>
          </span>
        </div>
      </div>

      {/* Voice cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {VOICES.map((voice) => {
          const isSelected = selectedVoice === voice.id;
          const isPlaying = playingVoiceId === voice.id;
          const isLoading = loadingVoiceId === voice.id;
          const isQuoteOpen = showQuoteVoiceId === voice.id;

          return (
            <div
              id={`voice-card-${voice.id.toLowerCase()}`}
              key={voice.id}
              onClick={() => handleCardClick(voice.id)}
              className={`group text-right p-3 rounded-2xl border transition-all duration-200 cursor-pointer relative flex flex-col justify-between overflow-hidden ${
                isSelected
                  ? 'border-red-500/90 bg-gradient-to-b from-red-950/40 via-[#181926] to-[#12141d] ring-2 ring-red-500/50 shadow-xl shadow-red-950/40 scale-[1.01]'
                  : 'border-neutral-800/90 bg-[#141622] hover:border-neutral-700 hover:bg-[#191c2b] hover:shadow-lg hover:shadow-black/50'
              }`}
            >
              <div>
                {/* Photo Portrait Container with Interactive Preview Button */}
                <div
                  className={`relative w-full aspect-square rounded-xl overflow-hidden mb-3 bg-neutral-950 border transition-all duration-300 shadow-inner ${
                    isPlaying
                      ? 'border-red-500/80 ring-2 ring-red-500/40 shadow-red-950/50'
                      : isSelected
                      ? 'border-red-500/60 shadow-black/80'
                      : 'border-neutral-800/80 hover:border-neutral-700'
                  }`}
                >
                  {voice.avatarUrl && (
                    <img
                      src={voice.avatarUrl}
                      alt={voice.name}
                      width={512}
                      height={512}
                      decoding="async"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className={`w-full h-full object-cover object-center transition-all duration-500 ease-out group-hover:scale-105 ${
                        isPlaying
                          ? 'brightness-110 contrast-105 scale-102'
                          : isSelected
                          ? 'brightness-105 contrast-105'
                          : 'brightness-95 contrast-100 group-hover:brightness-100'
                      }`}
                    />
                  )}

                  {/* Gradient bottom shade */}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />

                  {/* Top Gender & Tone Pill */}
                  <div className="absolute top-2 right-2 z-10">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold backdrop-blur-md shadow-md ${
                        voice.gender === 'Female'
                          ? 'bg-rose-950/85 text-rose-200 border border-rose-600/70'
                          : voice.gender === 'Male'
                          ? 'bg-blue-950/85 text-blue-200 border border-blue-600/70'
                          : 'bg-emerald-950/85 text-emerald-200 border border-emerald-600/70'
                      }`}
                    >
                      {voice.accent}
                    </span>
                  </div>

                  {/* Selection Indicator Badge */}
                  {isSelected && (
                    <div className="absolute top-2 left-2 z-10 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-950 ring-2 ring-white/30 animate-in zoom-in-75 duration-200">
                      <UserCheck className="w-3.5 h-3.5" />
                    </div>
                  )}

                  {/* Voice Sample Speaker Icon Button on Avatar */}
                  <div className="absolute bottom-2.5 left-2.5 z-20 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => handleTogglePlaySample(e, voice.id)}
                      title={isPlaying ? `توقف صدای ${voice.name}` : `پخش نمونه صدای ${voice.name}`}
                      aria-label={`پخش نمونه صدای ${voice.name}`}
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 shadow-lg backdrop-blur-md cursor-pointer ${
                        isPlaying
                          ? 'bg-red-600 hover:bg-red-500 text-white ring-2 ring-red-400/50 shadow-red-950/60 scale-105'
                          : 'bg-black/75 hover:bg-neutral-900 text-neutral-200 hover:text-red-400 border border-neutral-700/80 hover:border-red-500/60'
                      }`}
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                      ) : isPlaying ? (
                        <Pause className="w-4 h-4 fill-current text-white" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>

                    {/* Compact timer badge when playing */}
                    {isPlaying && (
                      <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/80 backdrop-blur-md border border-red-500/40 text-[10px] font-mono text-white animate-in fade-in duration-150">
                        <span>{secondsRemaining > 0 ? `۰۰:۰${secondsRemaining}` : 'پایان'}</span>
                        <div className="flex items-center gap-0.5 h-2.5">
                          <span className="w-0.5 h-2 bg-red-400 rounded-full animate-bounce [animation-delay:0.1s]" />
                          <span className="w-0.5 h-2.5 bg-red-400 rounded-full animate-bounce [animation-delay:0.25s]" />
                          <span className="w-0.5 h-1.5 bg-red-400 rounded-full animate-bounce [animation-delay:0.15s]" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Progress bar for 10-second sample */}
                {isPlaying && (
                  <div className="w-full bg-neutral-900 rounded-full h-1.5 mb-2.5 overflow-hidden border border-neutral-800">
                    <div
                      className="bg-gradient-to-r from-red-600 to-amber-500 h-full rounded-full transition-all duration-200"
                      style={{ width: `${playbackProgress}%` }}
                    />
                  </div>
                )}

                {/* Speaker Name */}
                <div className="flex items-center justify-between gap-1 mb-1">
                  <h4 className="font-bold text-sm text-neutral-100 group-hover:text-white transition-colors">
                    {voice.name}
                  </h4>
                  {isSelected && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-red-900/60 text-red-300 font-bold border border-red-700/60">
                      فعال
                    </span>
                  )}
                </div>

                {/* Description */}
                <p className="text-xs text-neutral-400 leading-relaxed mb-2">
                  {voice.description}
                </p>

                {/* Transcript Quote Box (Expandable / Visible when playing) */}
                <div className="mt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowQuoteVoiceId(isQuoteOpen ? null : voice.id);
                    }}
                    className="inline-flex items-center gap-1 text-[10px] text-neutral-400 hover:text-red-300 transition-colors py-0.5"
                  >
                    <Quote className="w-2.5 h-2.5 text-neutral-500" />
                    <span>
                      {isQuoteOpen
                        ? 'بستن متن معرفی'
                        : `متن نمونه (${targetLanguage?.nameFa.split(' ')[0] || 'فارسی'})`}
                    </span>
                  </button>

                  {isQuoteOpen && (
                    <div className="mt-1.5 p-2 rounded-lg bg-neutral-900/90 border border-neutral-800 text-[11px] text-neutral-300 leading-relaxed animate-in fade-in duration-200">
                      <p className="italic text-neutral-300 text-[10.5px]">
                        «{getVoiceQuoteForLanguage(voice.id, targetLanguage?.code || 'fa')}»
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer Button Action */}
              <div
                className={`mt-3 pt-2.5 border-t flex items-center justify-between text-xs transition-colors ${
                  isSelected ? 'border-red-800/50' : 'border-neutral-800/80'
                }`}
              >
                <span className="text-[11px] text-neutral-500 flex items-center gap-1 font-mono">
                  {voice.gender === 'Female' ? 'زنانه' : voice.gender === 'Male' ? 'مردانه' : 'خنثی'}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectVoice(voice.id);
                  }}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                    isSelected
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'bg-neutral-800/80 text-neutral-400 hover:bg-neutral-700 hover:text-neutral-200'
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Check className="w-3 h-3" />
                      <span>انتخاب شده</span>
                    </>
                  ) : (
                    <span>انتخاب صدا</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
