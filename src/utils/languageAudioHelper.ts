/**
 * Target Language Audio Helper
 * Plays native speech samples for all 19 dubbing target languages.
 * Automatically triggered when user selects or changes target language.
 */

export interface LanguageAudioState {
  isPlaying: boolean;
  activeLanguageCode: string | null;
  error?: string | null;
}

const AUTOPLAY_STORAGE_KEY = 'dubbing_target_lang_autoplay';

type AudioStateListener = (state: LanguageAudioState) => void;
const listeners = new Set<AudioStateListener>();

let activeAudio: HTMLAudioElement | null = null;
let currentState: LanguageAudioState = {
  isPlaying: false,
  activeLanguageCode: null,
};

function notifyListeners() {
  listeners.forEach((listener) => {
    try {
      listener({ ...currentState });
    } catch {
      // ignore
    }
  });
}

export function isAutoPlayLanguageAudioEnabled(): boolean {
  try {
    const val = localStorage.getItem(AUTOPLAY_STORAGE_KEY);
    if (val === null) return true; // Default enabled
    return val === 'true';
  } catch {
    return true;
  }
}

export function setAutoPlayLanguageAudioEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(AUTOPLAY_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function subscribeLanguageAudio(listener: AudioStateListener): () => void {
  listeners.add(listener);
  listener({ ...currentState });
  return () => {
    listeners.delete(listener);
  };
}

export function stopLanguageAudio(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  currentState = {
    isPlaying: false,
    activeLanguageCode: null,
  };
  notifyListeners();
}

/**
 * Plays the native speech audio sample for the target language.
 * @param langCode Language ISO code (e.g. 'en', 'de', 'fr', 'fa')
 * @param forcePlay If true, bypasses autoplay setting (e.g. user manually clicked speaker button)
 */
export async function playLanguageAudio(langCode: string, forcePlay = false): Promise<boolean> {
  if (!forcePlay && !isAutoPlayLanguageAudioEnabled()) {
    return false;
  }

  // Stop previous playback
  stopLanguageAudio();

  const codeLower = langCode.toLowerCase();
  const candidates = [
    `/voices/${codeLower}/kore.mp3`,
    `/voices/${codeLower}/zephyr.mp3`,
    `/api/language-sample/${codeLower}`,
  ];

  currentState = {
    isPlaying: true,
    activeLanguageCode: langCode,
    error: null,
  };
  notifyListeners();

  for (const url of candidates) {
    try {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = url;

      activeAudio = audio;

      audio.onended = () => {
        if (activeAudio === audio) {
          currentState = {
            isPlaying: false,
            activeLanguageCode: null,
          };
          activeAudio = null;
          notifyListeners();
        }
      };

      await audio.play();
      return true;
    } catch (err: any) {
      if (err?.name === 'NotAllowedError') {
        break;
      }
      // Try next candidate
    }
  }

  currentState = {
    isPlaying: false,
    activeLanguageCode: null,
  };
  activeAudio = null;
  notifyListeners();
  return false;
}
