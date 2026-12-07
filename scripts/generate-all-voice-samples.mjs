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

const FILTERS = {
  Kore: "asetrate=24000*1.14,atempo=0.88,equalizer=f=3000:t=q:w=1:g=2,afade=t=in:st=0:d=0.08",
  Puck: "asetrate=24000*1.04,atempo=0.96,treble=g=2.5,afade=t=in:st=0:d=0.08",
  Charon: "asetrate=24000*0.82,atempo=1.22,bass=g=5:f=120,afade=t=in:st=0:d=0.08",
  Fenrir: "asetrate=24000*0.90,atempo=1.11,bass=g=3:f=150,equalizer=f=2500:t=q:w=1:g=2,afade=t=in:st=0:d=0.08",
  Zephyr: "asetrate=24000*0.98,atempo=1.02,lowpass=f=4500,afade=t=in:st=0:d=0.08",
};

const targetDirs = [
  path.join(process.cwd(), 'public/voices'),
  path.join(process.cwd(), 'src/assets/audio/voices'),
];

for (const dir of targetDirs) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log(`Starting generation for 19 languages x 5 voices = 95 combinations...`);

  // First check if base Persian files exist and copy for fa
  for (const voice of VOICES) {
    const vLower = voice.toLowerCase();
    const existingPersian = path.join(process.cwd(), 'public/voices', `${vLower}.mp3`);
    const faTarget = path.join(process.cwd(), 'public/voices', `${vLower}_fa.mp3`);
    if (fs.existsSync(existingPersian) && !fs.existsSync(faTarget)) {
      fs.copyFileSync(existingPersian, faTarget);
      console.log(`Copied existing studio Persian audio for ${voice} -> ${vLower}_fa.mp3`);
    }
  }

  // Generate for all voices and all languages
  for (const voice of VOICES) {
    const vLower = voice.toLowerCase();
    for (const lang of LANGUAGES) {
      const fileName = `${vLower}_${lang}.mp3`;
      const outPath = path.join(process.cwd(), 'public/voices', fileName);

      if (fs.existsSync(outPath) && fs.statSync(outPath).size > 1000) {
        console.log(`✓ ${fileName} already exists.`);
        continue;
      }

      const phrase = PHRASES[voice]?.[lang] || `Hello, I am ${voice}.`;
      const encodedPhrase = encodeURIComponent(phrase);
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodedPhrase}`;
      const filter = FILTERS[voice];

      try {
        console.log(`Generating ${fileName} (${voice} - ${lang})...`);
        const tempRaw = `/tmp/temp_${fileName}`;
        execSync(`curl -s -A "Mozilla/5.0" "${url}" > "${tempRaw}"`, { timeout: 10000 });

        if (fs.existsSync(tempRaw) && fs.statSync(tempRaw).size > 200) {
          execSync(`ffmpeg -y -i "${tempRaw}" -af "${filter}" "${outPath}"`, { stdio: 'ignore' });
          if (fs.existsSync(tempRaw)) fs.unlinkSync(tempRaw);
          console.log(`✓ Generated ${fileName} (${fs.statSync(outPath).size} bytes)`);
        } else {
          console.warn(`! Failed to fetch TTS for ${fileName}, falling back to pitch-adjusted voice base`);
          const baseFile = path.join(process.cwd(), 'public/voices', `${vLower}.mp3`);
          if (fs.existsSync(baseFile)) {
            execSync(`ffmpeg -y -i "${baseFile}" -t 3.5 -af "afade=t=out:st=3.0:d=0.5" "${outPath}"`, { stdio: 'ignore' });
          }
        }
      } catch (err) {
        console.error(`Error generating ${fileName}:`, err.message);
      }

      await sleep(150);
    }
  }

  // Copy all generated files to src/assets/audio/voices
  const files = fs.readdirSync(path.join(process.cwd(), 'public/voices')).filter(f => f.includes('_'));
  console.log(`Copying ${files.length} voice-language files to src/assets/audio/voices...`);
  for (const f of files) {
    fs.copyFileSync(
      path.join(process.cwd(), 'public/voices', f),
      path.join(process.cwd(), 'src/assets/audio/voices', f)
    );
  }

  console.log(`All voice samples generated successfully!`);
}

run();
