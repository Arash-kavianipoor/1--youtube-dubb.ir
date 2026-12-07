/**
 * Voice Preview Audio Helper
 * Provides permanent, studio-grade real Gemini AI voice introduction audio samples
 * for every supported voice across all 19 supported target languages.
 */

import koreAudio from '../assets/audio/kore.mp3';
import puckAudio from '../assets/audio/puck.mp3';
import charonAudio from '../assets/audio/charon.mp3';
import fenrirAudio from '../assets/audio/fenrir.mp3';
import zephyrAudio from '../assets/audio/zephyr.mp3';

export interface VoiceSampleInfo {
  id: string;
  persianQuote: string;
  englishQuote: string;
  audioUrl: string;
  fallbackPublicUrl: string;
}

export const VOICE_SAMPLE_SCRIPTS: Record<string, VoiceSampleInfo> = {
  Kore: {
    id: 'Kore',
    persianQuote:
      'سلام! من کوره هستم؛ صدایی با لحنی گرم، دلنشین و صمیمی. انتخابی عالی برای روایت پادکست‌ها، مستندها و کتاب‌های صوتی شنیداری شما.',
    englishQuote:
      'Hello! I am Kore, an expressive voice with a warm and friendly tone, ideal for your podcasts and storytelling.',
    audioUrl: koreAudio,
    fallbackPublicUrl: '/voices/kore.mp3',
  },
  Puck: {
    id: 'Puck',
    persianQuote:
      'سلام و درود! من پاک هستم؛ پرانرژی، جوان و شفاف! برای ویدیوهای یوتیوب، تیزرهای تبلیغاتی و آموزش‌های آنلاین همراه شمام.',
    englishQuote:
      'Hey there! I am Puck, an energetic and enthusiastic narrator ready to make your videos and tutorials dynamic!',
    audioUrl: puckAudio,
    fallbackPublicUrl: '/voices/puck.mp3',
  },
  Charon: {
    id: 'Charon',
    persianQuote:
      'با سلام و احترام. من شارون هستم؛ صدایی فاخر، سنگین و عمیق. طراحی‌شده برای گویندگی اخبار، مستندهای تاریخی و نریشن‌های رسمی.',
    englishQuote:
      'Greetings. I am Charon, a deep and resonant voice crafted for formal broadcasts, news, and cinematic narration.',
    audioUrl: charonAudio,
    fallbackPublicUrl: '/voices/charon.mp3',
  },
  Fenrir: {
    id: 'Fenrir',
    persianQuote:
      'سلام به شما. من فنریر هستم؛ گوینده‌ای با کلامی مقتدر، قاطع و بااعتمادبه‌نفس. انتخابی دقیق برای جلسات مدیریتی و ارائه‌های حرفه‌ای.',
    englishQuote:
      'Hello. I am Fenrir, a commanding and authoritative voice engineered for executive presentations and corporate videos.',
    audioUrl: fenrirAudio,
    fallbackPublicUrl: '/voices/fenrir.mp3',
  },
  Zephyr: {
    id: 'Zephyr',
    persianQuote:
      'سلام و روزتون خوش. من زفیر هستم؛ با لحنی نرم، آرامش‌بخش و متوازن. شنیدن این صدا در هر محتوایی، حس تمرکز و آرامش ایجاد می‌کند.',
    englishQuote:
      'Hello and welcome. I am Zephyr, a gentle and balanced voice bringing focus, tranquility, and clarity to your videos.',
    audioUrl: zephyrAudio,
    fallbackPublicUrl: '/voices/zephyr.mp3',
  },
};

export const VOICE_LANGUAGE_QUOTES: Record<string, Record<string, string>> = {
  Kore: {
    en: "Hello! I am Kore. Warm and expressive narration.",
    de: "Hallo! Ich bin Kore. Eine warme und ausdrucksstarke Stimme.",
    fr: "Bonjour! Je suis Kore. Une voix chaleureuse, expressive et naturelle, idéale pour donner vie à vos podcasts, récits et documentaires.",
    es: "¡Hola! Soy Kore. Una voz cálida y expresiva.",
    tr: "Merhaba! Ben Kore. Sıcak ve etkileyici bir ses.",
    ar: "مرحباً بكم! أنا كوره. صوت دافئ ومعبر يضفي الحيوية والجمال على تسجيلاتكم.",
    it: "Ciao! Sono Kore. Una voce calda ed espressiva.",
    ru: "Привет! Я Коре. Тёплый и выразительный голос.",
    zh: "你好！我是科尔。温暖而富有表现力的声音。",
    ja: "こんにちは！コレです。温かく表現力豊かな声です。",
    ko: "안녕하세요! 저는 코레입니다. 따뜻하고 표현력 있는 목소리입니다.",
    hi: "नमस्ते! मैं कोरे हूँ। एक मधुर और प्रभावशाली आवाज़।",
    pt: "Olá! Eu sou a Kore. Uma voz calorosa e expressiva.",
    nl: "Hallo! Ik ben Kore. Een warme en expressieve stem.",
    sv: "Hej! Jag är Kore. En varm och uttrycksfull röst.",
    pl: "Cześć! Jestem Kore. Ciepły i ekspresyjny głos.",
    id: "Halo! Saya Kore. Suara yang hangat dan ekspresif.",
    ur: "ہیلو! میں کورے ہوں۔ گرم اور پرکشش آواز۔",
    fa: "سلام! من کوره هستم؛ صدایی با لحنی گرم، دلنشین و صمیمی.",
  },
  Puck: {
    en: "Hey there! I am Puck. Energetic and dynamic voice.",
    de: "Hallo! Ich bin Puck. Eine dynamische und energiegeladene Stimme.",
    fr: "Salut à tous! Je suis Puck. Une voix dynamique, jeune et pleine d'énergie, prête à booster le rythme de vos vidéos et tutoriels!",
    es: "¡Hola! Soy Puck. Una voz dinámica y con mucha energía.",
    tr: "Selam! Ben Puck. Dinamik ve enerjik bir ses.",
    ar: "مرحباً بالجميع! أنا بَك. صوت حيوي ومفعم بالنشاط والحماس ليمنح فيديوهاتكم طاقة متجددة!",
    it: "Ciao! Sono Puck. Una voce dinamica ed energica.",
    ru: "Привет! Я Пак. Динамичный и энергичный голос.",
    zh: "嗨！我是帕克。充满活力与朝气的配音。",
    ja: "やあ！パックです。元気でダイナミックな声です。",
    ko: "안녕하세요! 퍽입니다. 활기차고 역동적인 목소리입니다.",
    hi: "नमस्ते! मैं पक हूँ। ऊर्जावान और गतिशील आवाज़।",
    pt: "Olá! Eu sou o Puck. Uma voz dinâmica e cheia de energia.",
    nl: "Hoi! Ik ben Puck. Een dynamische en energieke stem.",
    sv: "Hej! Jag är Puck. En dynamisk och energisk röst.",
    pl: "Cześć! Jestem Puck. Dynamiczny i energiczny głos.",
    id: "Halo! Saya Puck. Suara energik dan dinamis.",
    ur: "ہیلو! میں پک ہوں۔ پرجوش اور متحرک آواز۔",
    fa: "سلام و درود! من پاک هستم؛ پرانرژی، جوان و شفاف.",
  },
  Charon: {
    en: "Greetings. I am Charon. A deep, resonant broadcast voice.",
    de: "Guten Tag. Ich bin Charon. Eine tiefe und sonische Stimme.",
    fr: "Salutations. Je suis Charon. Une voix grave, profonde et solennelle, conçue pour les narrations officielles, actualités et documentaires de prestige.",
    es: "Saludos. Soy Charon. Una voz profunda y resonante.",
    tr: "Esenlikler. Ben Charon. Derin ve etkileyici bir ses.",
    ar: "تحياتي لكم. أنا شارون. صوت جهوري وعميق مصمم للبث الإخباري والأفلام الوثائقية الفاخرة.",
    it: "Saluti. Sono Charon. Una voce profonda e risonante.",
    ru: "Здравствуйте. Я Харон. Глубокий и звучный голос.",
    zh: "问候。我是卡戎。深沉而富有磁性的声音。",
    ja: "こんにちは。カロンです。深みのある響き渡る声です。",
    ko: "안녕하십니까. 카론입니다. 깊고 울림 있는 목소리입니다.",
    hi: "नमस्कार। मैं चारोन हूँ। एक गहरी और गूंजती आवाज़।",
    pt: "Saudações. Eu sou Charon. Uma voz profunda e ressonante.",
    nl: "Goedendag. Ik ben Charon. Een diepe en sonore stem.",
    sv: "Goddag. Jag är Charon. En djup och resonant röst.",
    pl: "Dzień dobry. Jestem Charon. Głęboki i dźwięczny głos.",
    id: "Salam. Saya Charon. Suara berat dan berwibawa.",
    ur: "آداب۔ میں چارون ہوں۔ گہری اور باوقار آواز۔",
    fa: "با سلام و احترام. من شارون هستم؛ صدایی فاخر، سنگین و عمیق.",
  },
  Fenrir: {
    en: "Hello. I am Fenrir. An authoritative and confident voice.",
    de: "Guten Tag. Ich bin Fenrir. Eine autoritäre und souveräne Stimme.",
    fr: "Bonjour. Je suis Fenrir. Une voix affirmée, claire et déterminée, pensée pour les présentations d'entreprise et le leadership stratégique.",
    es: "Hola. Soy Fenrir. Una voz autoritaria y con confianza.",
    tr: "Merhaba. Ben Fenrir. Otoriter ve güven veren bir ses.",
    ar: "مرحباً بكم. أنا فنرير. صوت واثق وحاسم يعكس القوة والاحترافية في العروض التقديمية الرفيعة.",
    it: "Buongiorno. Sono Fenrir. Una voce autorevole e sicura.",
    ru: "Здравствуйте. Я Фенрир. Уверенный и авторитетный голос.",
    zh: "你好。我是芬里尔。威严而自信的声音。",
    ja: "こんにちは。フェンリルです。威严と自信に満ちた声です。",
    ko: "안녕하십니까. 펜리르입니다. 당당하고 신뢰감 있는 목소리입니다.",
    hi: "नमस्ते। मैं फेनरिर हूँ। एक आधिकारिक और आत्मविश्वासी आवाज़।",
    pt: "Olá. Eu sou Fenrir. Uma voz confiante e autoritária.",
    nl: "Hallo. Ik ben Fenrir. Een zelfverzekerde en gezaghebbende stem.",
    sv: "Hej. Jag är Fenrir. En självsäker och auktoritär röst.",
    pl: "Dzień dobry. Jestem Fenrir. Autorytatywny i pewny głos.",
    id: "Halo. Saya Fenrir. Suara tegas dan penuh percaya diri.",
    ur: "ہیلو۔ میں فینریر ہوں۔ بااعتماد اور پُراثر آواز۔",
    fa: "سلام به شما. من فنریر هستم؛ گوینده‌ای با کلامی مقتدر، قاطع و بااعتمادبه‌نفس.",
  },
  Zephyr: {
    en: "Welcome. I am Zephyr. A calm and soothing balanced voice.",
    de: "Willkommen. Ich bin Zephyr. Eine ruhige und harmonische Stimme.",
    fr: "Bienvenue. Je suis Zephyr. Une voix douce, harmonieuse et apaisante, offrant une expérience d'écoute équilibrée et sereine.",
    es: "Bienvenido. Soy Zephyr. Una voz tranquila y equilibrada.",
    tr: "Hoş geldiniz. Ben Zephyr. Sakin ve dengeli bir ses.",
    ar: "أهلاً ومرحباً بكم. أنا زفير. صوت هادئ ومتوازن يبعث على الراحة والوضوح والسكينة.",
    it: "Benvenuti. Sono Zephyr. Una voce calma e rilassante.",
    ru: "Добро пожаловать. Я Зефир. Спокойный и гармоничный голос.",
    zh: "欢迎。我是泽菲尔。宁静而舒缓的平和声音。",
    ja: "ようこそ。ゼファーです。穏やかで心地よい声です。",
    ko: "환영합니다. 제피르입니다. 차분하고 편안한 목소리입니다.",
    hi: "स्वागत है। मैं जेफ़िर हूँ। یک शांत और सुखदायक आवाज़।",
    pt: "Bem-vindo. Eu sou Zephyr. Uma voz suave e equilibrada.",
    nl: "Welkom. Ik ben Zephyr. Een rustige en harmonieuze stem.",
    sv: "Välkommen. Jag är Zephyr. En lugn och behaglig röst.",
    pl: "Witaj. Jestem Zephyr. Spokojny i kojący głos.",
    id: "Selamat datang. Saya Zephyr. Suara tenang dan menyejukkan.",
    ur: "خوش آمدید۔ میں زیفیر ہوں۔ پرسکون اور مدھر آواز۔",
    fa: "سلام و روزتون خوش. من زفیر هستم؛ با لحنی نرم، آرامش‌بخش و متوازن.",
  },
};

/**
 * Returns the permanent, instant audio URL for the given voice in the requested target language
 */
export function get10sVoiceSample(voiceId: string, langCode: string = 'fa'): string {
  const normVoice = (voiceId || 'Zephyr').toLowerCase();
  const normLang = (langCode || 'fa').toLowerCase();

  // Primary URL path to specific voice inside the dedicated language directory (/voices/{lang}/{voice}.mp3)
  return `/voices/${normLang}/${normVoice}.mp3`;
}

/**
 * Returns the intro quote for the given voice in the requested target language
 */
export function getVoiceQuoteForLanguage(voiceId: string, langCode: string = 'fa'): string {
  const voiceQuotes = VOICE_LANGUAGE_QUOTES[voiceId];
  if (voiceQuotes && voiceQuotes[langCode]) {
    return voiceQuotes[langCode];
  }
  const defaultInfo = VOICE_SAMPLE_SCRIPTS[voiceId] || VOICE_SAMPLE_SCRIPTS['Zephyr'];
  return langCode === 'fa' ? defaultInfo.persianQuote : defaultInfo.englishQuote;
}
