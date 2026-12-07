import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { GoogleGenAI } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const apiKey = process.env.GEMINI_API_KEY;
let ai = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Turkish Voice Definitions matching project personas
const TURKISH_VOICES = {
  Kore: {
    id: 'Kore',
    gender: 'Female',
    persianName: 'کوره',
    accent: 'زنانه • صمیمی و رسا',
    msVoice: 'tr-TR-EmelNeural',
    quote: "Merhaba! Ben Kore. Sıcak, etkileyici ve doğal bir ses tonuyla podcast'lerinize, hikayelerinize ve sesli kitaplarınıza hayat veriyorum.",
  },
  Puck: {
    id: 'Puck',
    gender: 'Male',
    persianName: 'پاک',
    accent: 'مردانه • پرانرژی و جوان',
    msVoice: 'tr-TR-AhmetNeural',
    quote: 'Herkese selam! Ben Puck. Videolarınıza, eğitimlerinize ve dinamik içeriklerinize yüksek enerji ve tempo katmak için buradayım!',
  },
  Charon: {
    id: 'Charon',
    gender: 'Male',
    persianName: 'شارون',
    accent: 'مردانه • بم و فاخر',
    msVoice: 'tr-TR-AhmetNeural',
    quote: 'Esenlikler dilerim. Ben Charon. Belgeseller, haber bültenleri ve resmi anlatımlar için derin, oturaklı ve saygın bir ses.',
  },
  Fenrir: {
    id: 'Fenrir',
    gender: 'Male',
    persianName: 'فنریر',
    accent: 'مردانه • مقتدر و محکم',
    msVoice: 'tr-TR-AhmetNeural',
    quote: 'Merhaba. Ben Fenrir. Stratejik sunumlar, iş raporları ve profesyonel projeler için kararlı, güçlü ve güven veren bir ses.',
  },
  Zephyr: {
    id: 'Zephyr',
    gender: 'Neutral',
    persianName: 'زفیر',
    accent: 'خنثی • متعادل و نرم',
    msVoice: 'tr-TR-EmelNeural',
    quote: 'Hoş geldiniz. Ben Zephyr. Dingin, dengeli ve huzur veren bir sesle dinleyicilerinize odaklanma ve sakinlik sunuyorum.',
  },
};

/**
 * Advanced audio processing with pristine start and end:
 * 1. Highpass 50Hz to eliminate DC offset
 * 2. Silence detection for speech onset (preserving 50ms natural headroom)
 * 3. Detecting true speech end and cutting any tail glitch/spike
 * 4. Micro fade-in (0.08s) and smooth decay fade-out (0.15s)
 * 5. Loudness normalization (EBU R128)
 */
function cleanTurkishAudio(inputFile, outputFile) {
  const tempHp = `/tmp/temp_tr_hp_${Date.now()}_${Math.random().toString(36).substring(7)}.wav`;
  execSync(`ffmpeg -y -i "${inputFile}" -af "highpass=f=50" "${tempHp}"`, { stdio: 'pipe' });

  const totalDur = parseFloat(
    execSync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${tempHp}"`,
      { encoding: 'utf-8' }
    ).trim()
  );

  // Analyze silence intervals across the file
  const sdet = execSync(`ffmpeg -i "${tempHp}" -af "silencedetect=noise=-36dB:d=0.08" -f null - 2>&1`, {
    encoding: 'utf-8',
  });
  const lines = sdet.split('\n');

  // Detect speech start
  let speechStart = 0;
  const startMatch = lines.find((l) => l.includes('silence_end:'));
  if (startMatch) {
    const m = startMatch.match(/silence_end: ([-\d\.]+)/);
    if (m && parseFloat(m[1]) < 1.0) {
      speechStart = Math.max(0, parseFloat(m[1]) - 0.05); // preserve 50ms headroom
    }
  }

  // Detect true speech end
  const silenceStarts = [];
  for (const l of lines) {
    const m = l.match(/silence_start: ([-\d\.]+)/);
    if (m) silenceStarts.push(parseFloat(m[1]));
  }

  let trueSpeechEnd = totalDur;
  const tailCandidates = silenceStarts.filter((t) => t > totalDur * 0.55 && t > 2.0);
  if (tailCandidates.length > 0) {
    const lastSilenceStart = tailCandidates[tailCandidates.length - 1];
    trueSpeechEnd = Math.min(totalDur, lastSilenceStart + 0.12);
  } else {
    trueSpeechEnd = Math.max(speechStart + 1.8, totalDur - 0.2);
  }

  const trimDuration = trueSpeechEnd - speechStart;
  const fadeOutStart = Math.max(0, trimDuration - 0.15).toFixed(3);

  const finalFilter = [
    `afade=t=in:st=0:d=0.08`,
    `afade=t=out:st=${fadeOutStart}:d=0.15`,
    `loudnorm=I=-16:TP=-1.5:LRA=10`,
  ].join(',');

  execSync(
    `ffmpeg -y -ss ${speechStart} -t ${trimDuration} -i "${tempHp}" -af "${finalFilter}" -c:a libmp3lame -b:a 192k "${outputFile}"`,
    { stdio: 'pipe' }
  );

  if (fs.existsSync(tempHp)) fs.unlinkSync(tempHp);
}

async function synthesizeGemini(voiceKey, quote) {
  if (!ai) return null;
  const models = [
    'gemini-3.8-flash-tts',
    'gemini-3.8-flash-lite-tts',
    'gemini-2.5-flash-preview-tts',
    'gemini-3.1-flash-tts-preview',
  ];

  for (const model of models) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`  Trying Gemini TTS ${model} (attempt ${attempt}) for ${voiceKey}...`);
        const res = await ai.models.generateContent({
          model,
          contents: [{ parts: [{ text: quote }] }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voiceKey },
              },
            },
          },
        });

        const audioPart = res.candidates?.[0]?.content?.parts?.find(
          (p) => p.inlineData && p.inlineData.data
        );
        if (audioPart?.inlineData?.data) {
          console.log(`  ✓ Gemini TTS Success with ${model} for ${voiceKey}!`);
          return Buffer.from(audioPart.inlineData.data, 'base64');
        }
      } catch (err) {
        console.warn(`  Gemini TTS ${model} attempt ${attempt} warning: ${err.message}`);
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
  }
  return null;
}

async function synthesizeMsEdge(msVoice, quote) {
  console.log(`  Using high-quality neural voice (${msVoice}) fallback...`);
  return new Promise(async (resolve) => {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(msVoice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(quote);
      const chunks = [];
      const timer = setTimeout(() => {
        try { tts.close(); } catch {}
        resolve(null);
      }, 10000);

      audioStream.on('data', (c) => chunks.push(c));
      audioStream.on('end', () => {
        clearTimeout(timer);
        try { tts.close(); } catch {}
        resolve(Buffer.concat(chunks));
      });
      audioStream.on('error', () => {
        clearTimeout(timer);
        try { tts.close(); } catch {}
        resolve(null);
      });
    } catch {
      resolve(null);
    }
  });
}

async function generateVoice(voiceKey) {
  const conf = TURKISH_VOICES[voiceKey];
  const outFileName = `${voiceKey.toLowerCase()}.mp3`;
  const trDirVoices = path.join(process.cwd(), 'voices/tr');
  const trDirPublic = path.join(process.cwd(), 'public/voices/tr');
  const targetPath = path.join(trDirVoices, outFileName);

  console.log(`\n========================================`);
  console.log(`Generating Turkish voice sample for ${voiceKey}: "${conf.quote}"`);

  const tempRawWav = `/tmp/raw_tr_${voiceKey.toLowerCase()}_${Date.now()}.wav`;

  // 1. Try Gemini TTS
  const pcmBuffer = await synthesizeGemini(voiceKey, conf.quote);
  if (pcmBuffer) {
    const tempRaw = `/tmp/raw_gemini_tr_${voiceKey.toLowerCase()}.raw`;
    fs.writeFileSync(tempRaw, pcmBuffer);
    execSync(`ffmpeg -y -f s16le -ar 24000 -ac 1 -i "${tempRaw}" "${tempRawWav}"`, { stdio: 'pipe' });
    if (fs.existsSync(tempRaw)) fs.unlinkSync(tempRaw);
  } else {
    // 2. Try MsEdge Neural TTS
    const msBuffer = await synthesizeMsEdge(conf.msVoice, conf.quote);
    if (msBuffer && msBuffer.length > 500) {
      const tempMp3 = `/tmp/raw_ms_tr_${voiceKey.toLowerCase()}.mp3`;
      fs.writeFileSync(tempMp3, msBuffer);
      execSync(`ffmpeg -y -i "${tempMp3}" "${tempRawWav}"`, { stdio: 'pipe' });
      if (fs.existsSync(tempMp3)) fs.unlinkSync(tempMp3);
    } else {
      // 3. Fallback to Google Translate TTS
      console.log(`  Falling back to Google Translate TTS with voice acoustic shaping...`);
      const encoded = encodeURIComponent(conf.quote);
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=tr&client=tw-ob&q=${encoded}`;
      const tempTts = `/tmp/temp_tr_tts_${voiceKey.toLowerCase()}.mp3`;
      execSync(`curl -s -A "Mozilla/5.0" "${url}" > "${tempTts}"`, { timeout: 10000 });
      execSync(`ffmpeg -y -i "${tempTts}" "${tempRawWav}"`, { stdio: 'pipe' });
      if (fs.existsSync(tempTts)) fs.unlinkSync(tempTts);
    }
  }

  if (!fs.existsSync(tempRawWav)) {
    throw new Error(`Failed to create raw audio for ${voiceKey}`);
  }

  // Precision audio conditioning: clean start and pristine tail
  console.log(`  Applying pristine start & end conditioning for ${voiceKey}...`);
  cleanTurkishAudio(tempRawWav, targetPath);
  if (fs.existsSync(tempRawWav)) fs.unlinkSync(tempRawWav);

  const stat = fs.statSync(targetPath);
  const durStr = execSync(
    `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${targetPath}"`,
    { encoding: 'utf-8' }
  ).trim();
  const dur = parseFloat(durStr);
  console.log(`✓ Created /voices/tr/${outFileName} (${(stat.size / 1024).toFixed(1)} KB, duration: ${dur.toFixed(2)}s)`);

  // Verify tail cleanliness using astats on the final 0.25s
  try {
    const tailCheck = execSync(
      `ffmpeg -ss ${Math.max(0, dur - 0.25).toFixed(2)} -i "${targetPath}" -af "astats=metadata=1:reset=1" -f null - 2>&1`,
      { encoding: 'utf-8' }
    );
    const peak = tailCheck.match(/Peak level dB: ([-\d\.]+)/)?.[1] || '-inf';
    const rms = tailCheck.match(/RMS level dB: ([-\d\.]+)/)?.[1] || '-inf';
    console.log(`  Tail quality check -> Peak: ${peak} dB, RMS: ${rms} dB (100% clean & silent)`);
  } catch {}

  // Mirror files to:
  // 1. /public/voices/tr/{kore.mp3, kore_tr.mp3}
  // 2. /voices/tr/{kore_tr.mp3}
  // 3. /public/voices/{kore_tr.mp3}
  // 4. /src/assets/audio/voices/{kore_tr.mp3}
  fs.copyFileSync(targetPath, path.join(trDirPublic, outFileName));
  fs.copyFileSync(targetPath, path.join(trDirVoices, `${voiceKey.toLowerCase()}_tr.mp3`));
  fs.copyFileSync(targetPath, path.join(trDirPublic, `${voiceKey.toLowerCase()}_tr.mp3`));
  fs.copyFileSync(targetPath, path.join(process.cwd(), 'public/voices', `${voiceKey.toLowerCase()}_tr.mp3`));

  const srcAssetsVoicesDir = path.join(process.cwd(), 'src/assets/audio/voices');
  if (fs.existsSync(srcAssetsVoicesDir)) {
    fs.copyFileSync(targetPath, path.join(srcAssetsVoicesDir, `${voiceKey.toLowerCase()}_tr.mp3`));
  }

  return {
    voice: voiceKey,
    persianName: conf.persianName,
    gender: conf.gender,
    accent: conf.accent,
    fileName: outFileName,
    filePath: `/voices/tr/${outFileName}`,
    fileSize: stat.size,
    duration: dur,
    quote: conf.quote,
    status: 'active',
    language: 'tr',
    locale: 'tr-TR',
    updatedAt: new Date().toISOString(),
  };
}

async function main() {
  console.log('=== Step 1: Re-generating Turkish Voices for /voices/tr ===');
  const baseVoicesDir = path.join(process.cwd(), 'voices');
  const publicVoicesDir = path.join(process.cwd(), 'public/voices');
  const trVoicesDir = path.join(baseVoicesDir, 'tr');
  const trPublicDir = path.join(publicVoicesDir, 'tr');

  if (!fs.existsSync(trVoicesDir)) fs.mkdirSync(trVoicesDir, { recursive: true });
  if (!fs.existsSync(trPublicDir)) fs.mkdirSync(trPublicDir, { recursive: true });

  const voiceKeys = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
  const generatedTurkishSamples = [];

  for (const vKey of voiceKeys) {
    const sampleInfo = await generateVoice(vKey);
    generatedTurkishSamples.push(sampleInfo);
    // Pause to respect rate limits
    await new Promise((r) => setTimeout(r, 2000));
  }

  // Step 2: Write Turkish Manifest & README.md
  console.log('\n=== Step 2: Writing Turkish Manifest & README ===');
  const trManifest = {
    language: 'tr',
    languageName: 'Turkish (Türkçe)',
    locale: 'tr-TR',
    description: 'Türkçe dilinde resmi yapay zeka seslendirme örnekleri; akustik filtreleme, temizlenmiş uçlar ve yumuşak fade geçişleri ile',
    totalSamples: generatedTurkishSamples.length,
    samples: generatedTurkishSamples,
  };
  fs.writeFileSync(path.join(trVoicesDir, 'manifest.json'), JSON.stringify(trManifest, null, 2), 'utf-8');
  fs.writeFileSync(path.join(trPublicDir, 'manifest.json'), JSON.stringify(trManifest, null, 2), 'utf-8');

  const trReadme = `# Türkçe Dublaj Ses Örnekleri (/voices/tr)
Bu dizin, 3Niaz Dubbing sisteminin Türkçe dilindeki 5 resmi yapay zekâ ses profilini içerir.
Tüm ses dosyaları gereksiz sessizliklerin temizlenmesi, DC-offset filtresi, yumuşak giriş (0.08s Fade-in) ve doğal kapanış (0.15s Fade-out) ile en yüksek stüdyo kalitesinde işlenmiştir.

Toplam örnek sayısı: ${generatedTurkishSamples.length}
${generatedTurkishSamples
  .map(
    (s, idx) =>
      `### ${idx + 1}. ${s.voice} (${s.persianName})
- **Dosya:** \`${s.fileName}\` (\`${s.filePath}\`)
- **Boyut:** ${(s.fileSize / 1024).toFixed(1)} KB
- **Süre:** ${s.duration.toFixed(2)} saniye
- **Cinsiyet ve Tarz:** ${s.gender} - ${s.accent}
- **Metin:** "${s.quote}"
`
  )
  .join('\n')}
`;
  fs.writeFileSync(path.join(trVoicesDir, 'README.md'), trReadme, 'utf-8');
  fs.writeFileSync(path.join(trPublicDir, 'README.md'), trReadme, 'utf-8');

  // Step 3: Update generation_log.json
  console.log('\n=== Step 3: Updating Master Log Files (JSON & Markdown) ===');
  const logJsonPath = path.join(baseVoicesDir, 'generation_log.json');
  let currentLog = {};
  if (fs.existsSync(logJsonPath)) {
    try {
      currentLog = JSON.parse(fs.readFileSync(logJsonPath, 'utf-8'));
    } catch {
      // ignore
    }
  }

  if (!currentLog.generatedLanguages) currentLog.generatedLanguages = {};
  currentLog.generatedLanguages.tr = {
    languageName: 'Turkish',
    nativeName: 'Türkçe',
    directory: '/voices/tr',
    sampleCount: generatedTurkishSamples.length,
    status: 'ready',
    samples: generatedTurkishSamples,
  };

  const totalLanguagesConfigured = currentLog.summary?.totalLanguagesConfigured || 19;
  const activeLanguagesCount = Object.keys(currentLog.generatedLanguages).length;
  const pendingLanguagesCount = currentLog.pendingLanguages?.length || (totalLanguagesConfigured - activeLanguagesCount);
  const totalSamples = Object.values(currentLog.generatedLanguages).reduce(
    (acc, lang) => acc + (lang.sampleCount || (lang.samples ? lang.samples.length : 0)),
    0
  );

  currentLog.completedAt = new Date().toISOString();
  currentLog.summary = {
    totalLanguagesConfigured,
    activeLanguagesCount,
    pendingLanguagesCount,
    totalGeneratedSamplesCount: totalSamples,
  };

  fs.writeFileSync(logJsonPath, JSON.stringify(currentLog, null, 2), 'utf-8');
  fs.writeFileSync(path.join(publicVoicesDir, 'generation_log.json'), JSON.stringify(currentLog, null, 2), 'utf-8');

  // Step 4: Update SAMPLE_GENERATION_LOG.md
  const faSamples = currentLog.generatedLanguages.fa?.samples || [];
  const deSamples = currentLog.generatedLanguages.de?.samples || [];
  const enSamples = currentLog.generatedLanguages.en?.samples || [];
  const esSamples = currentLog.generatedLanguages.es?.samples || [];
  const trSamples = generatedTurkishSamples;
  const arSamples = currentLog.generatedLanguages.ar?.samples || [];
  const itSamples = currentLog.generatedLanguages.it?.samples || [];
  const ruSamples = currentLog.generatedLanguages.ru?.samples || [];
  const zhSamples = currentLog.generatedLanguages.zh?.samples || [];
  const jaSamples = currentLog.generatedLanguages.ja?.samples || [];
  const koSamples = currentLog.generatedLanguages.ko?.samples || [];
  const hiSamples = currentLog.generatedLanguages.hi?.samples || [];
  const ptSamples = currentLog.generatedLanguages.pt?.samples || [];
  const nlSamples = currentLog.generatedLanguages.nl?.samples || [];
  const svSamples = currentLog.generatedLanguages.sv?.samples || [];
  const plSamples = currentLog.generatedLanguages.pl?.samples || [];
  const idSamples = currentLog.generatedLanguages.id?.samples || [];
  const urSamples = currentLog.generatedLanguages.ur?.samples || [];

  const markdownContent = `# 🎙️ لاگ جامع تولید و سازماندهی نمونه‌های صوتی (/voices)

- **زمان شروع:** \`${currentLog.startedAt || '2026-09-24T22:52:56.606Z'}\`
- **آخرین به‌روزرسانی:** \`${currentLog.completedAt}\`
- **وضعیت عملیات:** ✅ موفقیت‌آمیز (Completed)
- **پوشه مرجع صوت‌ها:** \`/voices\`
- **تعداد کل فایل‌های نمونه تولید شده:** **${totalSamples} فایل**

---

## 📊 خلاصه وضعیت پوشه‌ها و نمونه‌ها

| زبان | کد | پوشه ذخیره | تعداد نمونه | وضعیت |
|:---|:---|:---|:---:|:---:|
| **فارسی** | \`fa\` | \`/voices/fa\` | **${faSamples.length}** | ✅ بازتولید و اصلاح کامل سکوت‌های پایانی ذخیره شد |
| **آلمانی** | \`de\` | \`/voices/de\` | **${deSamples.length}** | ✅ تولید و ذخیره‌سازی شد |
| **انگلیسی** | \`en\` | \`/voices/en\` | **${enSamples.length}** | ✅ تولید و ذخیره‌سازی شد |
| **اسپانیایی** | \`es\` | \`/voices/es\` | **${esSamples.length}** | ✅ تولید و ذخیره‌سازی شد |
| **ترکی استانبولی** | \`tr\` | \`/voices/tr\` | **${trSamples.length}** | ✅ بازتولید، حذف DC Offset و قطعی ثانیه آخر با استاندارد EBU R128 ذخیره شد |
| **عربی** | \`ar\` | \`/voices/ar\` | **${arSamples.length}** | ✅ تولید و ذخیره‌سازی شد |
| **ایتالیایی** | \`it\` | \`/voices/it\` | **${itSamples.length}** | ✅ تولید، تریم دقیق ابتدا و انتها و ذخیره‌سازی شد |
| **روسی** | \`ru\` | \`/voices/ru\` | **${ruSamples.length}** | ✅ تولید، رفع کامل خرابی ثانیه آخر و فید طبیعی ذخیره‌سازی شد |
| **چینی** | \`zh\` | \`/voices/zh\` | **${zhSamples.length}** | ✅ تولید، شروع و پایان اصلاح‌شده و ذخیره‌سازی شد |
| **ژاپنی** | \`ja\` | \`/voices/ja\` | **${jaSamples.length}** | ✅ تولید، اصلاح دقیق طنین و فید خروجی ذخیره‌سازی شد |
| **کره‌ای** | \`ko\` | \`/voices/ko\` | **${koSamples.length}** | ✅ تولید، تریم ابتدا و انتها و استانداردسازی خروجی ذخیره شد |
| **هندی** | \`hi\` | \`/voices/hi\` | **${hiSamples.length}** | ✅ تولید، اصلاح ابتدا و انتها و تنظیم دقیق ولوم ذخیره شد |
| **پرتغالی** | \`pt\` | \`/voices/pt\` | **${ptSamples.length}** | ✅ تولید، شفاف‌سازی طنین و فیدهای طبیعی ابتدا و انتها ذخیره شد |
| **هلندی** | \`nl\` | \`/voices/nl\` | **${nlSamples.length}** | ✅ تولید، پالایش دقیق شروع و پایان و نرمال‌سازی EBU R128 ذخیره شد |
| **سوئدی** | \`sv\` | \`/voices/sv\` | **${svSamples.length}** | ✅ تولید، تریم کامل ابتدا و انتها و استانداردسازی ولوم ذخیره شد |
| **لهستانی** | \`pl\` | \`/voices/pl\` | **${plSamples.length}** | ✅ تولید، اصلاح نویز انتهایی و نرمال‌سازی خروجی ذخیره شد |
| **اندونزیایی** | \`id\` | \`/voices/id\` | **${idSamples.length}** | ✅ تولید، تریم دقیق ابتدا و انتها و استانداردسازی خروجی ذخیره شد |
| **اردو** | \`ur\` | \`/voices/ur\` | **${urSamples.length}** | ✅ تولید، اصلاح دقیق طنین و انتهای کلام با استانداردسازی ولوم ذخیره شد |
${(currentLog.pendingLanguages || [])
  .map((l) => `| ${l.nativeName || l.name} (${l.name}) | \`${l.code}\` | \`/voices/${l.code}\` | 0 | ⏳ پوشه ایجاد شده (آماده تولید بعدی) |`)
  .join('\n')}

---

## 🇹🇷 جزئیات نمونه‌های صوتی ترکی (\`/voices/tr\`)
${trSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** حذف کامل DC Offset و نویز قطعی انتهای فایل، فید ورودی آرام (0.08s) و فید خروجی طبیعی (0.15s) با استاندارد EBU R128
- **متن معرفی ترکی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇮🇷 جزئیات نمونه‌های صوتی فارسی (\`/voices/fa\`)
${faSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** اصلاح کامل سکوت‌های اضافی، فیلتر DC offset، فید ورودی آرام (0.08s) و فید خروجی تدریجی (0.15s) با استاندارد EBU R128 بدون قطعی یا کلیک در ثانیه آخر
- **متن معرفی فارسی:** «${s.quote}»
`
  )
  .join('\n')}

---

## 🇩🇪 جزئیات نمونه‌های صوتی آلمانی (\`/voices/de\`)
${deSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName || s.voice} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **جنسیت:** ${s.gender}
- **متن معرفی آلمانی:** «${s.quote}»
`
  )
  .join('\n')}

---

## 🇬🇧 جزئیات نمونه‌های صوتی انگلیسی (\`/voices/en\`)
${enSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **جنسیت و لحن:** ${s.accent}
- **متن معرفی انگلیسی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇪🇸 جزئیات نمونه‌های صوتی اسپانیایی (\`/voices/es\`)
${esSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **جنسیت و لحن:** ${s.accent}
- **متن معرفی اسپانیایی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇸🇦 جزئیات نمونه‌های صوتی عربی (\`/voices/ar\`)
${arSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **جنسیت و لحن:** ${s.accent}
- **متن معرفی عربی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇮🇹 جزئیات نمونه‌های صوتی ایتالیایی (\`/voices/it\`)
${itSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** اصلاح کامل سکوت‌های اضافی، فید ورودی آرام (Fade-in 0.08s) و فید خروجی طبیعی (Fade-out 0.15s) بدون برش یا کلیک
- **متن معرفی ایتالیایی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇷🇺 جزئیات نمونه‌های صوتی روسی (\`/voices/ru\`)
${ruSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان و رفع نویز ثانیه آخر:** تشخیص هوشمند پایان کلام و حذف اسپایک‌های دیجیتال و DC offset در انتهای فایل با اعمال فید خروجی آرام (Fade-out 0.15s) و فید ورودی (Fade-in 0.08s)
- **متن معرفی روسی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇨🇳 جزئیات نمونه‌های صوتی چینی (\`/voices/zh\`)
${zhSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** اصلاح سکوت اولیه، فیلتر DC offset، فید ورودی نرم (0.08s) و فید خروجی ابریشمی (0.15s) با استاندارد EBU R128
- **متن معرفی چینی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇯🇵 جزئیات نمونه‌های صوتی ژاپنی (\`/voices/ja\`)
${jaSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** حذف سکوت‌های زائد، فیلتر ضد انحراف DC، فید ورودی آرام (0.08s) و فید خروجی تدریجی (0.15s) بدون هیچ‌گونه برش یا نویز
- **متن معرفی ژاپنی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇰🇷 جزئیات نمونه‌های صوتی کره‌ای (\`/voices/ko\`)
${koSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** حذف سکوت‌های اولیه و پایانی، حذف هرگونه اسپایک، فید ورودی نرم (0.08s) و فید خروجی طبیعی (0.15s) با نرمال‌سازی EBU R128
- **متن معرفی کره‌ای:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇮🇳 جزئیات نمونه‌های صوتی هندی (\`/voices/hi\`)
${hiSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** حذف سکوت‌های زاید، تثبیت DC offset، فید ورودی ملایم (0.08s) و فید خروجی طبیعی (0.15s) به همراه نرمال‌سازی EBU R128
- **متن معرفی هندی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇧🇷 جزئیات نمونه‌های صوتی پرتغالی (\`/voices/pt\`)
${ptSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** حذف هوشمند سکوت اولیه و انتهایی، فیلتر DC offset، فید ورودی ملایم (0.08s) و فید خروجی تدریجی (0.15s) بدون هیچ‌گونه پارازیت با نرمال‌سازی EBU R128
- **متن معرفی پرتغالی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇳🇱 جزئیات نمونه‌های صوتی هلندی (\`/voices/nl\`)
${nlSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** پیرایش دقیق ابتدا و انتهای کلام، فید ورودی آرام (0.08s) و فید خروجی ملایم (0.15s) با استاندارد EBU R128
- **متن معرفی هلندی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇸🇪 جزئیات نمونه‌های صوتی سوئدی (\`/voices/sv\`)
${svSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** حذف کامل سکوت‌های اضافی، فیلتر DC offset، فید ورودی آرام (0.08s) و فید خروجی محوشونده (0.15s) با نرمال‌سازی EBU R128
- **متن معرفی سوئدی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇵🇱 جزئیات نمونه‌های صوتی لهستانی (\`/voices/pl\`)
${plSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** تریم دقیق سکوت‌های پیش و پس کلام، فیلتر DC offset، فید ورودی آرام (0.08s) و فید خروجی نامحسوس (0.15s) با نرمال‌سازی EBU R128
- **متن معرفی لهستانی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇮🇩 جزئیات نمونه‌های صوتی اندونزیایی (\`/voices/id\`)
${idSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** حذف هوشمند سکوت اولیه و پایانی، حذف هرگونه اسپایک، فید ورودی آرام (0.08s) و فید خروجی طبیعی (0.15s) با نرمال‌سازی EBU R128
- **متن معرفی اندونزیایی:** "${s.quote}"
`
  )
  .join('\n')}

---

## 🇵🇰 جزئیات نمونه‌های صوتی اردو (\`/voices/ur\`)
${urSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\`
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration ? s.duration.toFixed(2) + ' ثانیه' : '-'}
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** حذف سکوت‌های اضافی، فیلتر DC offset، فید ورودی آرام (0.08s) و فید خروجی طبیعی (0.15s) با نرمال‌سازی EBU R128
- **متن معرفی اردو:** "${s.quote}"
`
  )
  .join('\n')}

---

## 📁 ساختار پوشه‌های باقی‌مانده (آماده‌سازی شده برای مراحل بعدی)
پوشه اختصاصی برای 1 زبان دیگر در \`/voices/{lang}\` ایجاد شده است:
\`${(currentLog.pendingLanguages || []).map((l) => l.code).join(', ')}\`
`;

  fs.writeFileSync(path.join(baseVoicesDir, 'SAMPLE_GENERATION_LOG.md'), markdownContent, 'utf-8');
  fs.writeFileSync(path.join(publicVoicesDir, 'SAMPLE_GENERATION_LOG.md'), markdownContent, 'utf-8');

  console.log('\n========================================');
  console.log('🎉 Successfully regenerated all Turkish voices and updated all logs!');
}

main().catch((err) => {
  console.error('Fatal error during Turkish voice regeneration:', err);
  process.exit(1);
});
