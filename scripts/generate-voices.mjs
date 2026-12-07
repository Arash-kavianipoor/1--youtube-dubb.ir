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

const VOICES = [
  {
    id: 'Kore',
    file: 'kore.mp3',
    quote:
      'سلام! من کوره هستم؛ صدایی با لحنی گرم، دلنشین و صمیمی. انتخابی عالی برای روایت پادکست‌ها، مستندها و کتاب‌های صوتی شنیداری شما.',
  },
  {
    id: 'Puck',
    file: 'puck.mp3',
    quote:
      'سلام و درود! من پاک هستم؛ پرانرژی، جوان و شفاف! برای ویدیوهای یوتیوب، تیزرهای تبلیغاتی و آموزش‌های آنلاین همراه شمام.',
  },
  {
    id: 'Charon',
    file: 'charon.mp3',
    quote:
      'با سلام و احترام. من شارون هستم؛ صدایی فاخر، سنگین و عمیق. طراحی‌شده برای گویندگی اخبار، مستندهای تاریخی و نریشن‌های رسمی.',
  },
  {
    id: 'Fenrir',
    file: 'fenrir.mp3',
    quote:
      'سلام به شما. من فنریر هستم؛ گوینده‌ای با کلامی مقتدر، قاطع و بااعتمادبه‌نفس. انتخابی دقیق برای جلسات مدیریتی و ارائه‌های حرفه‌ای.',
  },
  {
    id: 'Zephyr',
    file: 'zephyr.mp3',
    quote:
      'سلام و روزتون خوش. من زفیر هستم؛ با لحنی نرم، آرامش‌بخش و متوازن. شنیدن این صدا در هر محتوایی، حس تمرکز و آرامش ایجاد می‌کند.',
  },
];

const publicVoicesDir = path.join(process.cwd(), 'public/voices');
if (!fs.existsSync(publicVoicesDir)) {
  fs.mkdirSync(publicVoicesDir, { recursive: true });
}

async function generateVoice(voice) {
  const outMp3Path = path.join(publicVoicesDir, voice.file);
  if (fs.existsSync(outMp3Path) && fs.statSync(outMp3Path).size > 10000) {
    console.log(`Skipping ${voice.id}, already exists: ${outMp3Path}`);
    return;
  }

  console.log(`Generating real audio for ${voice.id}...`);
  const modelsToTry = [
    'gemini-2.5-flash-preview-tts',
    'gemini-3.1-flash-tts-preview',
    'gemini-2.5-flash',
  ];

  let pcmBase64 = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    for (const model of modelsToTry) {
      try {
        console.log(`  Trying model ${model} for ${voice.id} (attempt ${attempt + 1})...`);
        const res = await ai.models.generateContent({
          model,
          contents: [{ parts: [{ text: voice.quote }] }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voice.id },
              },
            },
          },
        });

        const audioPart = res.candidates?.[0]?.content?.parts?.find(
          (p) => p.inlineData && p.inlineData.data
        );
        if (audioPart?.inlineData?.data) {
          pcmBase64 = audioPart.inlineData.data;
          console.log(`  Success with ${model} for ${voice.id}!`);
          break;
        }
      } catch (err) {
        console.warn(`  Attempt failed with ${model} for ${voice.id}:`, err.message);
      }
    }
    if (pcmBase64) break;
    console.log(`Waiting 15 seconds before retry due to rate limit...`);
    await new Promise((r) => setTimeout(r, 15000));
  }

  if (!pcmBase64) {
    throw new Error(`Failed to synthesize voice for ${voice.id}`);
  }

  const pcmBuffer = Buffer.from(pcmBase64, 'base64');
  const tempPcmPath = path.join(publicVoicesDir, `temp_${voice.file}.raw`);
  fs.writeFileSync(tempPcmPath, pcmBuffer);

  // Convert 24000Hz 16-bit mono raw PCM to MP3 using ffmpeg
  execSync(
    `ffmpeg -y -f s16le -ar 24000 -ac 1 -i "${tempPcmPath}" -c:a libmp3lame -b:a 128k "${outMp3Path}"`
  );
  fs.unlinkSync(tempPcmPath);

  const stats = fs.statSync(outMp3Path);
  console.log(`Successfully generated ${outMp3Path} (${stats.size} bytes)`);
}

async function run() {
  for (const voice of VOICES) {
    await generateVoice(voice);
  }
  console.log('All voice samples successfully generated!');
}

run().catch((e) => {
  console.error('Fatal error:', e);
  process.exit(1);
});
