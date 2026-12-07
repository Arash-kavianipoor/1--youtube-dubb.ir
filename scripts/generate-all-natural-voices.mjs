import fs from 'fs';
import path from 'path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

// 19 Target Languages supported by 3Niaz Dubbing
const LANGUAGES = [
  'en', 'de', 'fr', 'es', 'tr', 'ar', 'it', 'ru', 'zh', 'ja',
  'ko', 'hi', 'pt', 'nl', 'sv', 'pl', 'id', 'ur', 'fa'
];

// Voice definitions and mappings to high-quality Microsoft Azure Neural voices
const VOICE_CONFIGS = {
  Kore: {
    gender: 'Female',
    persona: 'Warm, expressive, natural storyteller',
    voices: {
      en: 'en-US-JennyNeural',
      de: 'de-DE-SeraphinaMultilingualNeural',
      fr: 'fr-FR-DeniseNeural',
      es: 'es-ES-ElviraNeural',
      tr: 'tr-TR-EmelNeural',
      ar: 'ar-SA-ZariyahNeural',
      it: 'it-IT-ElsaNeural',
      ru: 'ru-RU-SvetlanaNeural',
      zh: 'zh-CN-XiaoxiaoNeural',
      ja: 'ja-JP-NanamiNeural',
      ko: 'ko-KR-SunHiNeural',
      hi: 'hi-IN-SwaraNeural',
      pt: 'pt-BR-FranciscaNeural',
      nl: 'nl-NL-ColetteNeural',
      sv: 'sv-SE-SofieNeural',
      pl: 'pl-PL-ZofiaNeural',
      id: 'id-ID-GadisNeural',
      ur: 'ur-PK-UzmaNeural',
      fa: 'fa-IR-DilaraNeural',
    },
    prosody: { pitch: '+0Hz', rate: '+0%' },
    phrases: {
      en: "Hello! I am Kore, an expressive narrator with a warm and friendly tone, perfect for your podcasts and storytelling.",
      de: "Hallo! Ich bin Kore. Eine warme, ausdrucksstarke und harmonische Stimme für Ihre Audioaufnahmen.",
      fr: "Bonjour! Je suis Kore. Une voix chaleureuse, expressive et naturelle pour sublimer vos récits.",
      es: "¡Hola! Soy Kore. Una voz cálida, expresiva y cercana, ideal para podcasts y narraciones.",
      tr: "Merhaba! Ben Kore. İçten, sıcak ve etkileyici bir ses tonuyla yanınızdayım.",
      ar: "مرحباً بكم! أنا كوره. صوت دافئ ومعبر يضفي الحيوية والجمال على تسجيلاتكم.",
      it: "Ciao! Sono Kore. Una voce calda, espressiva e coinvolgente per le vostre storie.",
      ru: "Здравствуйте! Я Коре. Тёплый, выразительный и естественный голос для ваших проектов.",
      zh: "你好！我是科尔。以温暖而富有感染力的声音，为您带来生动的视听体验。",
      ja: "こんにちは！コレです。温かく表現力豊かな声で、心地よいナレーションをお届けします。",
      ko: "안녕하세요! 코레입니다. 따뜻하고 감성적인 목소리로 감동적인 이야기를 전해드립니다.",
      hi: "नमस्ते! मैं कोरे हूँ। एक मधुर, आत्मीय और स्वाभाविक आवाज़ आपके पॉडकास्ट और कहानियों के लिए।",
      pt: "Olá! Eu sou a Kore. Uma voz calorosa, expressiva e natural para os seus projetos.",
      nl: "Hallo! Ik ben Kore. Een warme en expressieve stem die uw verhalen tot leven brengt.",
      sv: "Hej! Jag är Kore. En varm, uttrycksfull och behaglig röst för dina berättelser.",
      pl: "Cześć! Jestem Kore. Ciepły, ekspresyjny i naturalny głos do Twoich nagrań.",
      id: "Halo! Saya Kore. Suara yang hangat, ekspresif, dan ramah untuk podcast dan narasi Anda.",
      ur: "سلام! میں کورے ہوں۔ ایک پُرکشش، نرم اور دلنشین آواز آپ کی کہانیوں کے لیے۔",
      fa: "سلام! من کوره هستم؛ صدایی با لحنی گرم، دلنشین و صمیمی، انتخابی عالی برای پادکست‌ها و نریشن‌های شما.",
    }
  },
  Puck: {
    gender: 'Male',
    persona: 'Energetic, dynamic, bright, modern',
    voices: {
      en: 'en-US-GuyNeural',
      de: 'de-DE-FlorianMultilingualNeural',
      fr: 'fr-FR-HenriNeural',
      es: 'es-ES-AlvaroNeural',
      tr: 'tr-TR-AhmetNeural',
      ar: 'ar-SA-HamedNeural',
      it: 'it-IT-DiegoNeural',
      ru: 'ru-RU-DmitryNeural',
      zh: 'zh-CN-YunjianNeural',
      ja: 'ja-JP-KeitaNeural',
      ko: 'ko-KR-InJoonNeural',
      hi: 'hi-IN-MadhurNeural',
      pt: 'pt-BR-AntonioNeural',
      nl: 'nl-NL-MaartenNeural',
      sv: 'sv-SE-MattiasNeural',
      pl: 'pl-PL-MarekNeural',
      id: 'id-ID-ArdiNeural',
      ur: 'ur-PK-AsadNeural',
      fa: 'fa-IR-FaridNeural',
    },
    prosody: { pitch: '+2Hz', rate: '+4%' },
    phrases: {
      en: "Hey there! I am Puck, an energetic and dynamic narrator ready to bring excitement to your videos!",
      de: "Hallo zusammen! Ich bin Puck. Eine energiegeladene und dynamische Stimme für moderne Videos!",
      fr: "Salut à tous! Je suis Puck. Une voix dynamique, pleine d'énergie pour dynamiser vos contenus!",
      es: "¡Hola a todos! Soy Puck. Una voz dinámica y llena de energía para darle vida a tus proyectos.",
      tr: "Selamlar! Ben Puck. Dinamik, enerjik ve genç bir ses tonuyla içeriklerinize heyecan katıyorum!",
      ar: "مرحباً بالجميع! أنا بَك. صوت حيوي ومفعم بالنشاط والحماس ليمنح فيديوهاتكم طاقة متجددة!",
      it: "Ciao a tutti! Sono Puck. Una voce dinamica ed energica, pronta a dare ritmo ai tuoi video!",
      ru: "Всем привет! Я Пак. Динамичный, энергичный и яркий голос для современных видеороликов!",
      zh: "大家好！我是帕克。充满活力与节奏感的声音，随时为您的视频注入无限生机！",
      ja: "やあ！パックです。元気いっぱいでダイナミックな声で、動画を盛り上げます！",
      ko: "반갑습니다! 퍽입니다. 활기차고 역동적인 목소리로 영상에 생기를 불어넣어 드립니다!",
      hi: "नमस्ते दोस्तों! मैं पक हूँ। एक ऊर्जावान और जीवंत आवाज़ आपके वीडियो में उत्साह भरने के लिए!",
      pt: "E aí, pessoal! Eu sou o Puck. Uma voz vibrante e cheia de energia para os seus vídeos!",
      nl: "Hoi allemaal! Ik ben Puck. Een energieke en dynamische stem voor al uw video's!",
      sv: "Hej allihopa! Jag är Puck. En energisk och modern röst som ger liv åt dina videos!",
      pl: "Cześć wszystkim! Jestem Puck. Dynamiczny, energiczny głos gotowy ożywić Twoje materiały wideo!",
      id: "Hai semuanya! Saya Puck. Suara yang energik dan penuh semangat untuk video dinamis Anda!",
      ur: "ہیلو دوستو! میں پک ہوں۔ ایک پُرجوش اور متحرک آواز آپ کی ویڈیوز میں جان ڈالنے کے لیے!",
      fa: "سلام و درود! من پاک هستم؛ پرانرژی، جوان و شفاف، آماده برای جان بخشیدن به ویدیوها و آموزش‌های شما.",
    }
  },
  Charon: {
    gender: 'Male',
    persona: 'Deep, resonant, broadcast, authoritative',
    voices: {
      en: 'en-US-ChristopherNeural',
      de: 'de-DE-ConradNeural',
      fr: 'fr-FR-HenriNeural',
      es: 'es-ES-AlvaroNeural',
      tr: 'tr-TR-AhmetNeural',
      ar: 'ar-SA-HamedNeural',
      it: 'it-IT-GiuseppeMultilingualNeural',
      ru: 'ru-RU-DmitryNeural',
      zh: 'zh-CN-YunxiNeural',
      ja: 'ja-JP-KeitaNeural',
      ko: 'ko-KR-HyunsuMultilingualNeural',
      hi: 'hi-IN-MadhurNeural',
      pt: 'pt-BR-AntonioNeural',
      nl: 'nl-NL-MaartenNeural',
      sv: 'sv-SE-MattiasNeural',
      pl: 'pl-PL-MarekNeural',
      id: 'id-ID-ArdiNeural',
      ur: 'ur-PK-AsadNeural',
      fa: 'fa-IR-FaridNeural',
    },
    prosody: { pitch: '-5Hz', rate: '-4%' },
    phrases: {
      en: "Greetings. I am Charon, a deep and resonant voice crafted for formal broadcasts, news, and cinematic narration.",
      de: "Guten Tag. Ich bin Charon. Eine tiefe, sonore und würdevolle Stimme für anspruchsvolle Dokumentationen.",
      fr: "Bonjour. Je suis Charon. Une voix grave, résonnante et solennelle pour les narrations officielles.",
      es: "Saludos. Soy Charon. Una voz profunda y resonante, diseñada para noticias y narraciones cinematográficas.",
      tr: "Esenlikler dilerim. Ben Charon. Derin ve etkileyici bir sesle resmi anlatımlarınızda yanınızdayım.",
      ar: "تحياتي لكم. أنا شارون. صوت جهوري وعميق مصمم للبث الإخباري والأفلام الوثائقية الفاخرة.",
      it: "Saluti. Sono Charon. Una voce profonda e autorevole per narrazioni cinematografiche e solenni.",
      ru: "Здравствуйте. Я Харон. Глубокий, звучный и солидный голос для документальных и торжественных программ.",
      zh: "问候诸位。我是卡戎。沉稳而富有磁性的播音级声线，适用于庄重的纪录片与新闻旁白。",
      ja: "皆様、こんにちは。カロンです。重厚で響き渡る声で、格式あるナレーションをお届けします。",
      ko: "안녕하십니까. 카론입니다. 깊이 있는 울림과 품격을 지닌 목소리로 정중히 전해드립니다.",
      hi: "नमस्कार। मैं चारोन हूँ। एक गंभीर और गरिमामयी आवाज़ औपचारिक प्रसारण और वृत्तचित्रों के लिए।",
      pt: "Saudações. Eu sou Charon. Uma voz profunda e imponente para narrações cinematográficas e formais.",
      nl: "Goedendag. Ik ben Charon. Een diepe en sonore stem voor formele en indrukwekkende presentaties.",
      sv: "Goddag. Jag är Charon. En djup, resonant och auktoritär röst för dokumentärer och officiella sammanhang.",
      pl: "Dzień dobry. Jestem Charon. Głęboki, dźwięczny i dostojny głos do profesjonalnych narracji.",
      id: "Salam sejahtera. Saya Charon. Suara yang berat dan berwibawa untuk narasi dokumenter dan berita resmi.",
      ur: "آداب۔ میں چارون ہوں۔ ایک گہری، پُروقار اور بااثر آواز باضابطہ بیانات اور نریشن کے لیے۔",
      fa: "با سلام و احترام. من شارون هستم؛ صدایی فاخر، سنگین و عمیق، مناسب برای نریشن‌های رسمی و مستندهای ماندگار.",
    }
  },
  Fenrir: {
    gender: 'Male',
    persona: 'Commanding, confident, executive, clear',
    voices: {
      en: 'en-US-EricNeural',
      de: 'de-DE-KillianNeural',
      fr: 'fr-FR-HenriNeural',
      es: 'es-ES-AlvaroNeural',
      tr: 'tr-TR-AhmetNeural',
      ar: 'ar-SA-HamedNeural',
      it: 'it-IT-DiegoNeural',
      ru: 'ru-RU-DmitryNeural',
      zh: 'zh-CN-YunyangNeural',
      ja: 'ja-JP-KeitaNeural',
      ko: 'ko-KR-InJoonNeural',
      hi: 'hi-IN-MadhurNeural',
      pt: 'pt-BR-AntonioNeural',
      nl: 'nl-NL-MaartenNeural',
      sv: 'sv-SE-MattiasNeural',
      pl: 'pl-PL-MarekNeural',
      id: 'id-ID-ArdiNeural',
      ur: 'ur-PK-AsadNeural',
      fa: 'fa-IR-FaridNeural',
    },
    prosody: { pitch: '-1Hz', rate: '+0%' },
    phrases: {
      en: "Hello. I am Fenrir, a commanding and confident voice built for corporate leadership and executive presentations.",
      de: "Guten Tag. Ich bin Fenrir. Eine selbstbewusste und überzeugende Stimme für geschäftliche Präsentationen.",
      fr: "Bonjour. Je suis Fenrir. Une voix affirmée, claire et déterminée pour vos présentations stratégiques.",
      es: "Hola. Soy Fenrir. Una voz decidida y con autoridad, ideal para presentaciones ejecutivas y corporativas.",
      tr: "Merhaba. Ben Fenrir. Güçlü, kendinden emin ve profesyonel bir ses tonuyla iş dünyasındayım.",
      ar: "مرحباً بكم. أنا فنرير. صوت واثق وحاسم يعكس القوة والاحترافية في العروض التقديمية الرفيعة.",
      it: "Buongiorno. Sono Fenrir. Una voce sicura e determinata, ideale per presentazioni aziendali di alto livello.",
      ru: "Здравствуйте. Я Фенрир. Уверенный и авторитетный голос для деловых отчётов и стратегических презентаций.",
      zh: "您好。我是芬里尔。干练而坚定的声音，专为商业演示与企业高阶汇报打造。",
      ja: "こんにちは。フェンリルです。自信と威厳に満ちた声で、ビジネスプレゼンテーションを支えます。",
      ko: "안녕하십니까. 펜리르입니다. 명확하고 확신에 찬 목소리로 비즈니스 프레젠테이션을 이끌어갑니다.",
      hi: "नमस्ते। मैं फेनरिर हूँ। एक आत्मविश्वासी और आधिकारिक आवाज़ व्यावसायिक प्रस्तुतियों के लिए।",
      pt: "Olá. Eu sou Fenrir. Uma voz confiante e assertiva para liderança e comunicação corporativa.",
      nl: "Hallo. Ik ben Fenrir. Een krachtige en zelfverzekerde stem voor zakelijke en directiepresentaties.",
      sv: "Hej. Jag är Fenrir. En självsäker och övertygande röst för företagsledarskap och presentationer.",
      pl: "Dzień dobry. Jestem Fenrir. Pewny siebie, wyrazisty głos do prezentacji biznesowych i korporacyjnych.",
      id: "Halo. Saya Fenrir. Suara yang tegas, percaya diri, dan berwibawa untuk presentasi bisnis eksekutif.",
      ur: "ہیلو۔ میں فینریر ہوں۔ ایک بااعتماد اور پُراعتماد آواز کاروباری پیشکشوں اور اعلیٰ سطح کے پیغامات کے لیے۔",
      fa: "سلام به شما. من فنریر هستم؛ گوینده‌ای با کلامی مقتدر، قاطع و بااعتمادبه‌نفس برای ارائه‌های مدیریتی و سازمانی.",
    }
  },
  Zephyr: {
    gender: 'Female',
    persona: 'Gentle, soothing, balanced, mindful',
    voices: {
      en: 'en-US-AriaNeural',
      de: 'de-DE-AmalaNeural',
      fr: 'fr-FR-DeniseNeural',
      es: 'es-ES-ElviraNeural',
      tr: 'tr-TR-EmelNeural',
      ar: 'ar-EG-SalmaNeural',
      it: 'it-IT-IsabellaNeural',
      ru: 'ru-RU-SvetlanaNeural',
      zh: 'zh-CN-XiaoyiNeural',
      ja: 'ja-JP-NanamiNeural',
      ko: 'ko-KR-SunHiNeural',
      hi: 'hi-IN-SwaraNeural',
      pt: 'pt-BR-ThalitaMultilingualNeural',
      nl: 'nl-NL-FennaNeural',
      sv: 'sv-SE-SofieNeural',
      pl: 'pl-PL-ZofiaNeural',
      id: 'id-ID-GadisNeural',
      ur: 'ur-PK-UzmaNeural',
      fa: 'fa-IR-DilaraNeural',
    },
    prosody: { pitch: '-2Hz', rate: '-3%' },
    phrases: {
      en: "Welcome. I am Zephyr, a gentle and balanced voice bringing focus, tranquility, and clarity to your videos.",
      de: "Herzlich willkommen. Ich bin Zephyr. Eine sanfte und harmonische Stimme für Entspannung und Klarheit.",
      fr: "Bienvenue. Je suis Zephyr. Une voix douce, apaisante et équilibrée pour un moment de pure clarté.",
      es: "Bienvenidos. Soy Zephyr. Una voz suave y equilibrada que aporta tranquilidad y concentración a tus contenidos.",
      tr: "Hoş geldiniz. Ben Zephyr. Dingin, sakin ve dengeli bir sesle zihninize huzur veriyorum.",
      ar: "أهلاً ومرحباً بكم. أنا زفير. صوت هادئ ومتوازن يبعث على الراحة والوضوح والسكينة.",
      it: "Benvenuti. Sono Zephyr. Una voce dolce e armoniosa, pensata per regalare calma e concentrazione.",
      ru: "Добро пожаловать. Я Зефир. Спокойный, гармоничный и мягкий голос, дарящий ясность и комфорт.",
      zh: "欢迎各位。我是泽菲尔。宁静而舒缓的温润声音，为您的内容带来平和与专注。",
      ja: "ようこそ。ゼファーです。穏やかで心地よい声が、動画に安らぎと透明感をもたらします。",
      ko: "환영합니다. 제피르입니다. 차분하고 편안한 목소리로 마음에 깊은 쉼과 안정을 전합니다.",
      hi: "स्वागत है। मैं जेफ़िर हूँ। एक शांत, मधुर और सुखदायक आवाज़ जो सुनने वालों को सुकून देती है।",
      pt: "Bem-vindo. Eu sou Zephyr. Uma voz suave e serena que proporciona foco e tranquilidade.",
      nl: "Welkom. Ik ben Zephyr. Een rustige, harmonieuze stem voor evenwichtige en ontspannen luisterervaringen.",
      sv: "Välkommen. Jag är Zephyr. En mjuk, balanserad och rogivande röst för dina produktioner.",
      pl: "Witaj. Jestem Zephyr. Spokojny, harmonijny i kojący głos zapewniający przejrzystość i relaks.",
      id: "Selamat datang. Saya Zephyr. Suara yang tenang, lembut, dan menyejukkan untuk pendengar Anda.",
      ur: "خوش آمدید۔ میں زیفیر ہوں۔ ایک پُرسکون، دھیمی اور مدھر آواز جو دل کو راحت بخشتی ہے۔",
      fa: "سلام و روزتون خوش. من زفیر هستم؛ با لحنی نرم، آرامش‌بخش و متوازن برای ایجاد حس تمرکز و آرامش.",
    }
  }
};

// Target Language Preview Announcements
const LANGUAGE_SAMPLE_TEXTS = {
  en: { voice: 'en-US-JennyNeural', text: "English language selected for voice dubbing and translation." },
  de: { voice: 'de-DE-SeraphinaMultilingualNeural', text: "Deutsche Sprache für Synchronisation und Übersetzung ausgewählt." },
  fr: { voice: 'fr-FR-DeniseNeural', text: "Langue française sélectionnée pour le doublage et la traduction." },
  es: { voice: 'es-ES-ElviraNeural', text: "Idioma español seleccionado para el doblaje y la traducción." },
  tr: { voice: 'tr-TR-EmelNeural', text: "Dublaj ve çeviri için Türkçe dili başarıyla seçildi." },
  ar: { voice: 'ar-SA-ZariyahNeural', text: "تم اختيار اللغة العربية للدبلجة الصوتية والترجمة الاحترافية." },
  it: { voice: 'it-IT-ElsaNeural', text: "Lingua italiana selezionata per il doppiaggio e la traduzione." },
  ru: { voice: 'ru-RU-SvetlanaNeural', text: "Русский язык выбран для озвучивания и синхронного перевода." },
  zh: { voice: 'zh-CN-XiaoxiaoNeural', text: "已选择中文作为配音与翻译目标语言。" },
  ja: { voice: 'ja-JP-NanamiNeural', text: "音声吹き替えおよび翻訳の対象言語に日本語が選択されました。" },
  ko: { voice: 'ko-KR-SunHiNeural', text: "음성 더빙 및 번역 대상 언어로 한국어가 선택되었습니다." },
  hi: { voice: 'hi-IN-SwaraNeural', text: "डबिंग और अनुवाद के लिए हिंदी भाषा का सफलतापूर्वक चयन किया गया है।" },
  pt: { voice: 'pt-BR-FranciscaNeural', text: "Idioma português selecionado para dublagem e tradução." },
  nl: { voice: 'nl-NL-ColetteNeural', text: "Nederlandse taal geselecteerd voor nasynchronisatie en vertaling." },
  sv: { voice: 'sv-SE-SofieNeural', text: "Svenska språket har valts för dubbning och översättning." },
  pl: { voice: 'pl-PL-ZofiaNeural', text: "Język polski został wybrany do dubbingu i tłumaczenia." },
  id: { voice: 'id-ID-GadisNeural', text: "Bahasa Indonesia dipilih untuk sulih suara dan penerjemahan." },
  ur: { voice: 'ur-PK-UzmaNeural', text: "صوتی ڈبنگ اور ترجمے کے لیے اردو زبان کا انتخاب کیا گیا ہے۔" },
  fa: { voice: 'fa-IR-DilaraNeural', text: "زبان فارسی برای دوبله و بازتولید صدا با بالاترین کیفیت انتخاب شد." }
};

// Target directories
const targetDirs = [
  path.join(process.cwd(), 'public/voices'),
  path.join(process.cwd(), 'src/assets/audio/voices'),
  path.join(process.cwd(), 'public/languages'),
  path.join(process.cwd(), 'languages'),
  path.join(process.cwd(), 'src/assets/audio/languages'),
  path.join(process.cwd(), 'voices'),
  path.join(process.cwd(), 'src/assets/audio'),
];

for (const dir of targetDirs) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

async function synthesizeToBuffer(voiceName, text, prosody = {}) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, {});
  const { audioStream } = tts.toStream(text, prosody);
  
  return new Promise((resolve, reject) => {
    const chunks = [];
    audioStream.on('data', (c) => chunks.push(c));
    audioStream.on('end', () => {
      tts.close();
      resolve(Buffer.concat(chunks));
    });
    audioStream.on('error', (err) => {
      tts.close();
      reject(err);
    });
  });
}

function copyToPaths(buffer, filePaths) {
  for (const fp of filePaths) {
    fs.writeFileSync(fp, buffer);
  }
}

async function run() {
  console.log('========================================================');
  console.log('REGENERATING ALL 119 AUDIO FILES WITH HIGH-QUALITY NEURAL TTS');
  console.log('========================================================\n');

  // STEP 1: Generate all 19 Language Selection Audio Previews
  console.log('--- Phase 1: Generating 19 Language Selection Previews ---');
  for (const [langCode, info] of Object.entries(LANGUAGE_SAMPLE_TEXTS)) {
    try {
      process.stdout.write(`Synthesizing language preview [${langCode}] (${info.voice})... `);
      const buffer = await synthesizeToBuffer(info.voice, info.text);
      
      const filePaths = [
        path.join(process.cwd(), 'public/languages', `${langCode}.mp3`),
        path.join(process.cwd(), 'languages', `${langCode}.mp3`),
        path.join(process.cwd(), 'src/assets/audio/languages', `${langCode}.mp3`),
      ];
      copyToPaths(buffer, filePaths);
      console.log(`✓ OK (${buffer.length} bytes)`);
    } catch (e) {
      console.error(`\nFAILED for language ${langCode}:`, e.message);
    }
  }

  // STEP 2: Generate all 5 Voices x 19 Languages = 95 combinations
  console.log('\n--- Phase 2: Generating 95 Voice-Language Audio Samples ---');
  for (const [voiceName, config] of Object.entries(VOICE_CONFIGS)) {
    const vLower = voiceName.toLowerCase();
    for (const lang of LANGUAGES) {
      const neuralVoice = config.voices[lang] || config.voices['en'];
      const text = config.phrases[lang] || config.phrases['en'];
      const fileName = `${vLower}_${lang}.mp3`;

      try {
        process.stdout.write(`Synthesizing ${voiceName} in ${lang} (${neuralVoice})... `);
        const buffer = await synthesizeToBuffer(neuralVoice, text, config.prosody);

        const filePaths = [
          path.join(process.cwd(), 'public/voices', fileName),
          path.join(process.cwd(), 'src/assets/audio/voices', fileName),
        ];
        copyToPaths(buffer, filePaths);
        console.log(`✓ OK (${buffer.length} bytes)`);
      } catch (e) {
        console.error(`\nFAILED for ${fileName}:`, e.message);
      }
    }
  }

  // STEP 3: Generate the 5 Root Voice Introduction Samples (Persian default studio greeting)
  console.log('\n--- Phase 3: Generating 5 Root Voice Introductions ---');
  for (const [voiceName, config] of Object.entries(VOICE_CONFIGS)) {
    const vLower = voiceName.toLowerCase();
    const faFile = path.join(process.cwd(), 'public/voices', `${vLower}_fa.mp3`);
    if (fs.existsSync(faFile)) {
      const buffer = fs.readFileSync(faFile);
      const filePaths = [
        path.join(process.cwd(), 'public/voices', `${vLower}.mp3`),
        path.join(process.cwd(), 'voices', `${vLower}.mp3`),
        path.join(process.cwd(), 'src/assets/audio', `${vLower}.mp3`),
      ];
      copyToPaths(buffer, filePaths);
      console.log(`✓ Synchronized root audio for ${voiceName} -> ${vLower}.mp3`);
    }
  }

  console.log('\n========================================================');
  console.log('ALL VOICES SUCCESSFULLY REGENERATED WITH HIGH-QUALITY NEURAL SPEECH!');
  console.log('========================================================');
  process.exit(0);
}

run().catch((err) => {
  console.error('Fatal error during voice regeneration:', err);
  process.exit(1);
});
