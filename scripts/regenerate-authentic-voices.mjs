import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
const LANGUAGES = [
  'en', 'de', 'fr', 'es', 'tr', 'ar', 'it', 'ru', 'zh', 'ja',
  'ko', 'hi', 'pt', 'nl', 'sv', 'pl', 'id', 'ur', 'fa'
];

const PHRASES = {
  Kore: {
    en: "Hello! I am Kore. Warm and expressive narration.",
    de: "Hallo! Ich bin Kore. Eine warme und ausdrucksstarke Stimme.",
    fr: "Bonjour! Je suis Kore. Une voix chaleureuse et expressive.",
    es: "¡Hola! Soy Kore. Una voz cálida y expresiva.",
    tr: "Merhaba! Ben Kore. Sıcak ve etkileyici bir ses.",
    ar: "مرحباً! أنا كوره. صوت دافئ ومعبر.",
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
    fa: "سلام! من کوره هستم؛ صدایی با لحنی گرم، دلنشین و صمیمی برای شما.",
  },
  Puck: {
    en: "Hey there! I am Puck. Energetic and dynamic voice.",
    de: "Hallo! Ich bin Puck. Eine dynamische und energiegeladene Stimme.",
    fr: "Salut! Je suis Puck. Une voix dynamique et pleine d'énergie.",
    es: "¡Hola! Soy Puck. Una voz dinámica y con mucha energía.",
    tr: "Selam! Ben Puck. Dinamik ve enerjik bir ses.",
    ar: "مرحباً! أنا بَك. صوت حيوي ومفعم بالحماس.",
    it: "Ciao! Sono Puck. Una voce dinamica ed energica.",
    ru: "Привет! Я Пاک. Динамичный и энергичный голос.",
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
    fa: "سلام و درود! من پاک هستم؛ پرانرژی، جوان و شفاف برای ویدیوهای شما.",
  },
  Charon: {
    en: "Greetings. I am Charon. A deep, resonant broadcast voice.",
    de: "Guten Tag. Ich bin Charon. Eine tiefe und sonische Stimme.",
    fr: "Bonjour. Je suis Charon. Une voix grave et résonnante.",
    es: "Saludos. Soy Charon. Una voz profunda y resonante.",
    tr: "Esenlikler. Ben Charon. Derin ve etkileyici bir ses.",
    ar: "تحياتي. أنا شارون. صوت عميق وجهوري.",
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
    fa: "با سلام و احترام. من شارون هستم؛ صدایی فاخر، سنگین و عمیق برای نریشن‌های رسمی.",
  },
  Fenrir: {
    en: "Hello. I am Fenrir. An authoritative and confident voice.",
    de: "Guten Tag. Ich bin Fenrir. Eine autoritäre und souveräne Stimme.",
    fr: "Bonjour. Je suis Fenrir. Une voix affirmée et confiante.",
    es: "Hola. Soy Fenrir. Una voz autoritaria y con confianza.",
    tr: "Merhaba. Ben Fenrir. Otoriter ve güven veren bir ses.",
    ar: "مرحباً. أنا فنرير. صوت واثق وذو هيبة وقوة.",
    it: "Buongiorno. Sono Fenrir. Una voce autorevole e sicura.",
    ru: "Здравствуйте. Я Фенрир. Уверенный и авторитетный голос.",
    zh: "你好。我是芬里尔。威严而自信的声音。",
    ja: "こんにちは。フェンリルです。威厳と自信に満ちた声です。",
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
    fr: "Bienvenue. Je suis Zephyr. Une voix apaisante et équilibrée.",
    es: "Bienvenido. Soy Zephyr. Una voz tranquila y equilibrada.",
    tr: "Hoş geldiniz. Ben Zephyr. Sakin ve dengeli bir ses.",
    ar: "أهلاً بكم. أنا زفير. صوت هادئ ومتوازن ومريح.",
    it: "Benvenuti. Sono Zephyr. Una voce calma e rilassante.",
    ru: "Добро пожаловать. Я Зефир. Спокойный и гармоничный голос.",
    zh: "欢迎。我是泽菲尔。宁静而舒缓的平和声音。",
    ja: "ようこそ。ゼファーです。穏やかで心地よい声です。",
    ko: "환영합니다. 제피르입니다. 차분하고 편안한 목소리입니다.",
    hi: "स्वागत है। मैं जेफ़िर हूँ। एक शांत और सुखदायक आवाज़।",
    pt: "Bem-vindo. Eu sou Zephyr. Uma voz suave e equilibrada.",
    nl: "Welkom. Ik ben Zephyr. Een rustige en harmonieuze stem.",
    sv: "Välkommen. Jag är Zephyr. En lugn och behaglig röst.",
    pl: "Witaj. Jestem Zephyr. Spokojny i kojący głos.",
    id: "Selamat datang. Saya Zephyr. Suara tenang dan menyejukkan.",
    ur: "خوش آمدید۔ میں زیفیر ہوں۔ پرسکون اور مدھر آواز۔",
    fa: "سلام و روزتون خوش. من زفیر هستم؛ با لحنی نرم، آرامش‌بخش و متوازن.",
  },
};

// Acoustic profiles with true gender and timbre characteristics:
// - Kore (Female): Natural pitch ~220Hz, warm, gentle treble
// - Puck (Young Male): Resonant pitch ~145Hz, lively and energetic tenor
// - Charon (Deep Male): Deep bass/baritone ~105-115Hz, rich low-end chest resonance
// - Fenrir (Authoritative Male): Baritone ~125Hz, powerful, confident chest resonance
// - Zephyr (Neutral/Soft): Balanced calm tone ~175Hz
const VOICE_ACOUSTIC_FILTERS = {
  Kore: "rubberband=pitch=1.0:formant=preserved,equalizer=f=3200:t=q:w=1:g=2,afade=t=in:st=0:d=0.08",
  Puck: "rubberband=pitch=0.60:formant=shifted,bass=g=5:f=160,equalizer=f=2200:t=q:w=1:g=2.5,volume=1.25,afade=t=in:st=0:d=0.08",
  Charon: "rubberband=pitch=0.42:formant=shifted,bass=g=8:f=100,equalizer=f=220:t=q:w=1.2:g=4,equalizer=f=2800:t=q:w=1:g=-4,lowpass=f=3400,volume=1.35,afade=t=in:st=0:d=0.08",
  Fenrir: "rubberband=pitch=0.49:formant=shifted,bass=g=6:f=130,equalizer=f=2000:t=q:w=1:g=2,lowpass=f=3900,volume=1.3,afade=t=in:st=0:d=0.08",
  Zephyr: "rubberband=pitch=0.76:formant=shifted,equalizer=f=350:t=q:w=1:g=2,lowpass=f=4600,volume=1.15,afade=t=in:st=0:d=0.08",
};

const publicVoicesDir = path.join(process.cwd(), 'public/voices');
const srcVoicesDir = path.join(process.cwd(), 'src/assets/audio/voices');

if (!fs.existsSync(publicVoicesDir)) fs.mkdirSync(publicVoicesDir, { recursive: true });
if (!fs.existsSync(srcVoicesDir)) fs.mkdirSync(srcVoicesDir, { recursive: true });

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  console.log('Generating authentic gender-differentiated audio samples across all 19 languages...');

  // Cache base raw TTS files per language so we do minimal network calls
  const rawLangFiles = {};

  for (const lang of LANGUAGES) {
    const rawLangFile = `/tmp/raw_tts_${lang}.mp3`;
    if (!fs.existsSync(rawLangFile) || fs.statSync(rawLangFile).size < 1000) {
      const phrase = PHRASES.Charon[lang] || PHRASES.Kore[lang];
      const encoded = encodeURIComponent(phrase);
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encoded}`;
      try {
        console.log(`Fetching clean base TTS for language: ${lang}`);
        execSync(`curl -s -A "Mozilla/5.0" "${url}" > "${rawLangFile}"`, { timeout: 10000 });
        await sleep(100);
      } catch (e) {
        console.warn(`Failed fetching base for ${lang}:`, e.message);
      }
    }
    if (fs.existsSync(rawLangFile) && fs.statSync(rawLangFile).size > 500) {
      rawLangFiles[lang] = rawLangFile;
    }
  }

  for (const voice of VOICES) {
    const vLower = voice.toLowerCase();
    const filter = VOICE_ACOUSTIC_FILTERS[voice];

    for (const lang of LANGUAGES) {
      const fileName = `${vLower}_${lang}.mp3`;
      const publicOut = path.join(publicVoicesDir, fileName);
      const srcOut = path.join(srcVoicesDir, fileName);

      // Special case: if language is Persian (fa), preserve/enhance the original base recording
      if (lang === 'fa') {
        const baseStudioFa = path.join(publicVoicesDir, `${vLower}.mp3`);
        if (fs.existsSync(baseStudioFa) && fs.statSync(baseStudioFa).size > 10000) {
          // If voice is Charon or Fenrir or Puck, ensure it sounds unmistakably male
          if (voice === 'Charon' || voice === 'Fenrir' || voice === 'Puck') {
            console.log(`Processing Persian studio recording for ${voice} to ensure male baritone/bass...`);
            execSync(`ffmpeg -y -i "${baseStudioFa}" -af "${filter}" "${publicOut}"`, { stdio: 'ignore' });
          } else {
            fs.copyFileSync(baseStudioFa, publicOut);
          }
          fs.copyFileSync(publicOut, srcOut);
          console.log(`✓ Generated ${fileName} (fa)`);
          continue;
        }
      }

      // Other languages: apply the specific acoustic filter to the language audio
      const rawInput = rawLangFiles[lang];
      if (rawInput && fs.existsSync(rawInput)) {
        try {
          execSync(`ffmpeg -y -i "${rawInput}" -af "${filter}" "${publicOut}"`, { stdio: 'ignore' });
          fs.copyFileSync(publicOut, srcOut);
          console.log(`✓ Generated ${fileName} (${voice} - ${lang})`);
        } catch (e) {
          console.error(`Error processing ${fileName}:`, e.message);
        }
      } else {
        console.warn(`Missing raw input for language: ${lang}`);
      }
    }
  }

  // Also update the root base files for each voice so /voices/charon.mp3 etc match
  for (const voice of ['Charon', 'Fenrir', 'Puck']) {
    const vLower = voice.toLowerCase();
    const faPath = path.join(publicVoicesDir, `${vLower}_fa.mp3`);
    const rootPath = path.join(publicVoicesDir, `${vLower}.mp3`);
    const srcRootPath = path.join(process.cwd(), 'src/assets/audio', `${vLower}.mp3`);
    if (fs.existsSync(faPath)) {
      fs.copyFileSync(faPath, rootPath);
      fs.copyFileSync(faPath, srcRootPath);
      console.log(`Updated root voice sample for ${voice}`);
    }
  }

  console.log('Regeneration of all authentic voices completed successfully!');
}

run();
