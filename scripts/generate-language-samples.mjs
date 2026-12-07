import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('No GEMINI_API_KEY available!');
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const LANGUAGES = [
  { code: 'en', voice: 'Puck', text: 'English language selected for dubbing.' },
  { code: 'de', voice: 'Kore', text: 'Deutsche Sprache für die Synchronisation ausgewählt.' },
  { code: 'fr', voice: 'Kore', text: 'Langue française sélectionnée pour le doublage.' },
  { code: 'es', voice: 'Puck', text: 'Idioma español seleccionado para el doblaje.' },
  { code: 'tr', voice: 'Puck', text: 'Dublaj için Türkçe dili seçildi.' },
  { code: 'ar', voice: 'Charon', text: 'تم اختيار اللغة العربية للدبلجة الصوتية.' },
  { code: 'it', voice: 'Zephyr', text: 'Lingua italiana selezionata per il doppiaggio.' },
  { code: 'ru', voice: 'Fenrir', text: 'Русский язык выбран для дубляжа.' },
  { code: 'zh', voice: 'Kore', text: '已选择中文作为配音目标语言。' },
  { code: 'ja', voice: 'Kore', text: '吹き替え対象言語に日本語が選択されました。' },
  { code: 'ko', voice: 'Kore', text: '더빙 대상 언어로 한국어가 انتخاب되었습니다.' },
  { code: 'hi', voice: 'Puck', text: 'डबिंग के लिए हिंदी भाषा का चयन किया गया।' },
  { code: 'pt', voice: 'Puck', text: 'Língua portuguesa selecionada para a dublagem.' },
  { code: 'nl', voice: 'Zephyr', text: 'Nederlandse taal geselecteerd voor de nasynchronisatie.' },
  { code: 'sv', voice: 'Zephyr', text: 'Svenska språket har valts för dubbning.' },
  { code: 'pl', voice: 'Fenrir', text: 'Język polski został wybrany do dubbingu.' },
  { code: 'id', voice: 'Puck', text: 'Bahasa Indonesia dipilih untuk sulih suara.' },
  { code: 'ur', voice: 'Charon', text: 'ڈبنگ کے لیے اردو زبان کا انتخاب کیا گیا ہے۔' },
  { code: 'fa', voice: 'Kore', text: 'زبان فارسی برای بازتولید صدا انتخاب شد.' },
];

const publicDir = path.join(process.cwd(), 'public/languages');
const rootDir = path.join(process.cwd(), 'languages');
const srcDir = path.join(process.cwd(), 'src/assets/audio/languages');

for (const dir of [publicDir, rootDir, srcDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

async function synthesize(item) {
  const fileName = `${item.code}.mp3`;
  const targetPublic = path.join(publicDir, fileName);
  const targetRoot = path.join(rootDir, fileName);
  const targetSrc = path.join(srcDir, fileName);

  if (
    fs.existsSync(targetPublic) &&
    fs.statSync(targetPublic).size > 5000 &&
    fs.existsSync(targetRoot) &&
    fs.statSync(targetRoot).size > 5000
  ) {
    console.log(`✓ Skipping ${item.code}, already exists.`);
    return;
  }

  // Check if temp raw exists
  const tempRaw = path.join(publicDir, `temp_${item.code}.raw`);
  if (fs.existsSync(tempRaw) && fs.statSync(tempRaw).size > 10000) {
    console.log(`Found existing temp raw for ${item.code}, encoding to mp3...`);
    execSync(
      `ffmpeg -y -f s16le -ar 24000 -ac 1 -i "${tempRaw}" -c:a libmp3lame -b:a 128k "${targetPublic}"`
    );
    fs.unlinkSync(tempRaw);
    fs.copyFileSync(targetPublic, targetRoot);
    fs.copyFileSync(targetPublic, targetSrc);
    console.log(`Saved ${item.code}.mp3 from temp raw!`);
    return;
  }

  console.log(`Generating audio for ${item.code} (${item.voice}): "${item.text}"...`);

  const models = ['gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview'];
  let pcmBase64 = null;

  for (let attempt = 1; attempt <= 10; attempt++) {
    for (const model of models) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: [{ parts: [{ text: item.text }] }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: item.voice },
              },
            },
          },
        });

        const part = res.candidates?.[0]?.content?.parts?.find(
          (p) => p.inlineData && p.inlineData.data
        );
        if (part?.inlineData?.data) {
          pcmBase64 = part.inlineData.data;
          console.log(`  ✓ Success with ${model} for ${item.code}`);
          break;
        }
      } catch (err) {
        const msg = err.message || '';
        let waitSec = 22;
        const match = msg.match(/retry in ([0-9.]+)s/i) || msg.match(/retryDelay":"([0-9]+)s/i);
        if (match && match[1]) {
          waitSec = Math.ceil(parseFloat(match[1])) + 2;
        }
        console.warn(`  Attempt ${attempt} for ${item.code} (${model}): rate limited/error. Waiting ${waitSec}s...`);
        await new Promise((r) => setTimeout(r, waitSec * 1000));
      }
    }
    if (pcmBase64) break;
  }

  if (!pcmBase64) {
    throw new Error(`Failed to synthesize audio for ${item.code} after 10 attempts`);
  }

  const pcmBuf = Buffer.from(pcmBase64, 'base64');
  fs.writeFileSync(tempRaw, pcmBuf);

  execSync(
    `ffmpeg -y -f s16le -ar 24000 -ac 1 -i "${tempRaw}" -c:a libmp3lame -b:a 128k "${targetPublic}"`
  );
  fs.unlinkSync(tempRaw);

  fs.copyFileSync(targetPublic, targetRoot);
  fs.copyFileSync(targetPublic, targetSrc);

  const sz = fs.statSync(targetPublic).size;
  console.log(`✓ Saved ${item.code}.mp3 (${sz} bytes) successfully!`);
  // Delay 21 seconds between calls to stay completely under 3 requests/minute free quota
  console.log('Sleeping 21s to adhere safely to 3 RPM quota...');
  await new Promise((r) => setTimeout(r, 21000));
}

async function run() {
  console.log(`Starting generation for remaining languages...`);
  for (const item of LANGUAGES) {
    await synthesize(item);
  }
  console.log('All 19 target language audio files successfully generated and saved!');
}

run().catch((e) => {
  console.error('Fatal error:', e);
  process.exit(1);
});
