import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { GoogleGenAI } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
let ai = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// French Voice Definitions matching project personas
const FRENCH_VOICES = {
  Kore: {
    id: 'Kore',
    gender: 'Female',
    persianName: 'کوره',
    accent: 'زنانه • صمیمی و رسا',
    msVoice: 'fr-FR-DeniseNeural',
    prosody: { pitch: '+0Hz', rate: '+0%' },
    quote: 'Bonjour! Je suis Kore. Une voix chaleureuse, expressive et naturelle, idéale pour donner vie à vos podcasts, récits et documentaires.',
    ffmpegFilter: 'equalizer=f=3200:t=q:w=1:g=1.5',
  },
  Puck: {
    id: 'Puck',
    gender: 'Male',
    persianName: 'پاک',
    accent: 'مردانه • پرانرژی و جوان',
    msVoice: 'fr-FR-RemyMultilingualNeural',
    prosody: { pitch: '+2Hz', rate: '+4%' },
    quote: "Salut à tous! Je suis Puck. Une voix dynamique, jeune et pleine d'énergie, prête à booster le rythme de vos vidéos et tutoriels!",
    ffmpegFilter: 'treble=g=2.2:f=4000',
  },
  Charon: {
    id: 'Charon',
    gender: 'Male',
    persianName: 'شارون',
    accent: 'مردانه • بم و فاخر',
    msVoice: 'fr-FR-HenriNeural',
    prosody: { pitch: '-5Hz', rate: '-3%' },
    quote: 'Salutations. Je suis Charon. Une voix grave, profonde et solennelle, conçue pour les narrations officielles, actualités et documentaires de prestige.',
    ffmpegFilter: 'bass=g=4:f=120,equalizer=f=250:t=q:w=1.2:g=2',
  },
  Fenrir: {
    id: 'Fenrir',
    gender: 'Male',
    persianName: 'فنریر',
    accent: 'مردانه • مقتدر و محکم',
    msVoice: 'fr-FR-HenriNeural',
    prosody: { pitch: '-1Hz', rate: '+1%' },
    quote: "Bonjour. Je suis Fenrir. Une voix affirmée, claire et déterminée, pensée pour les présentations d'entreprise et le leadership stratégique.",
    ffmpegFilter: 'equalizer=f=2600:t=q:w=1:g=2,bass=g=1.5:f=150',
  },
  Zephyr: {
    id: 'Zephyr',
    gender: 'Neutral',
    persianName: 'زفیر',
    accent: 'خنثی • متعادل و نرم',
    msVoice: 'fr-FR-EloiseNeural',
    prosody: { pitch: '-1Hz', rate: '-3%' },
    quote: "Bienvenue. Je suis Zephyr. Une voix douce, harmonieuse et apaisante, offrant une expérience d'écoute équilibrée et sereine.",
    ffmpegFilter: 'lowpass=f=6000,equalizer=f=1200:t=q:w=1:g=-1',
  },
};

const FRENCH_LANGUAGE_ANNOUNCEMENT = {
  voice: 'fr-FR-DeniseNeural',
  text: 'Langue française sélectionnée pour le doublage et la traduction.',
};

/**
 * Advanced audio processing with pristine start and end:
 * 1. Highpass 50Hz to eliminate DC offset
 * 2. Silence detection for speech onset (preserving natural headroom)
 * 3. Detecting true speech end and cutting any tail glitch/spike
 * 4. Micro fade-in (0.08s) and smooth decay fade-out (0.15s)
 * 5. Loudness normalization (EBU R128)
 */
function cleanAndNormalizeAudio(inputFile, outputFile, additionalFilter = '') {
  const tempHp = `/tmp/temp_fr_hp_${Date.now()}_${Math.random().toString(36).substring(7)}.wav`;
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
    trueSpeechEnd = Math.max(speechStart + 1.8, totalDur - 0.15);
  }

  const trimDuration = trueSpeechEnd - speechStart;
  const fadeOutStart = Math.max(0, trimDuration - 0.15).toFixed(3);

  const filterParts = [
    additionalFilter,
    `afade=t=in:st=0:d=0.08`,
    `afade=t=out:st=${fadeOutStart}:d=0.15`,
    `loudnorm=I=-16:TP=-1.5:LRA=10`,
  ].filter(Boolean);

  const finalFilter = filterParts.join(',');

  execSync(
    `ffmpeg -y -ss ${speechStart} -t ${trimDuration} -i "${tempHp}" -af "${finalFilter}" -c:a libmp3lame -b:a 192k "${outputFile}"`,
    { stdio: 'pipe' }
  );

  if (fs.existsSync(tempHp)) fs.unlinkSync(tempHp);
}

async function synthesizeMsEdge(msVoice, quote, prosody = {}) {
  return new Promise(async (resolve, reject) => {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(msVoice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(quote, prosody);
      const chunks = [];
      const timer = setTimeout(() => {
        try { tts.close(); } catch {}
        reject(new Error(`Timeout synthesizing with ${msVoice}`));
      }, 15000);

      audioStream.on('data', (c) => chunks.push(c));
      audioStream.on('end', () => {
        clearTimeout(timer);
        try { tts.close(); } catch {}
        resolve(Buffer.concat(chunks));
      });
      audioStream.on('error', (err) => {
        clearTimeout(timer);
        try { tts.close(); } catch {}
        reject(err);
      });
    } catch (e) {
      reject(e);
    }
  });
}

function copyToAllPaths(sourceFile, targetFilePaths) {
  for (const targetPath of targetFilePaths) {
    const parent = path.dirname(targetPath);
    if (!fs.existsSync(parent)) {
      fs.mkdirSync(parent, { recursive: true });
    }
    fs.copyFileSync(sourceFile, targetPath);
  }
}

async function main() {
  console.log('========================================================');
  console.log('🇫🇷 REGENERATING FRENCH LANGUAGE SAMPLES & ALL 5 VOICES');
  console.log('========================================================\n');

  const voicesFrDir = path.join(process.cwd(), 'voices/fr');
  const publicVoicesFrDir = path.join(process.cwd(), 'public/voices/fr');
  const publicVoicesDir = path.join(process.cwd(), 'public/voices');
  const rootVoicesDir = path.join(process.cwd(), 'voices');
  const srcVoicesDir = path.join(process.cwd(), 'src/assets/audio/voices');
  const publicLanguagesDir = path.join(process.cwd(), 'public/languages');
  const languagesDir = path.join(process.cwd(), 'languages');
  const srcLanguagesDir = path.join(process.cwd(), 'src/assets/audio/languages');

  const dirsToEnsure = [
    voicesFrDir,
    publicVoicesFrDir,
    publicVoicesDir,
    rootVoicesDir,
    srcVoicesDir,
    publicLanguagesDir,
    languagesDir,
    srcLanguagesDir,
  ];

  for (const d of dirsToEnsure) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }

  // Step 1: Synthesize all 5 French Voices
  const generatedSamples = [];

  for (const [voiceKey, conf] of Object.entries(FRENCH_VOICES)) {
    const vLower = voiceKey.toLowerCase();
    console.log(`\nSynthesizing ${voiceKey} in French (${conf.msVoice})...`);
    console.log(`  Quote: "${conf.quote}"`);

    const rawBuffer = await synthesizeMsEdge(conf.msVoice, conf.quote, conf.prosody);
    const tempRaw = `/tmp/temp_fr_raw_${vLower}_${Date.now()}.mp3`;
    const tempClean = `/tmp/temp_fr_clean_${vLower}_${Date.now()}.mp3`;

    fs.writeFileSync(tempRaw, rawBuffer);
    cleanAndNormalizeAudio(tempRaw, tempClean, conf.ffmpegFilter);

    if (fs.existsSync(tempRaw)) fs.unlinkSync(tempRaw);

    const stat = fs.statSync(tempClean);
    const durationSec = parseFloat(
      execSync(
        `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${tempClean}"`,
        { encoding: 'utf-8' }
      ).trim()
    );

    console.log(`  ✓ Cleaned & Normalized (${stat.size} bytes, ${durationSec.toFixed(2)}s)`);

    // Target paths for this voice
    const destPaths = [
      path.join(voicesFrDir, `${vLower}.mp3`),
      path.join(publicVoicesFrDir, `${vLower}.mp3`),
      path.join(voicesFrDir, `${vLower}_fr.mp3`),
      path.join(publicVoicesFrDir, `${vLower}_fr.mp3`),
      path.join(rootVoicesDir, `${vLower}_fr.mp3`),
      path.join(publicVoicesDir, `${vLower}_fr.mp3`),
      path.join(srcVoicesDir, `${vLower}_fr.mp3`),
    ];

    copyToAllPaths(tempClean, destPaths);
    if (fs.existsSync(tempClean)) fs.unlinkSync(tempClean);

    generatedSamples.push({
      voice: voiceKey,
      persianName: conf.persianName,
      gender: conf.gender,
      accent: conf.accent,
      fileName: `${vLower}.mp3`,
      filePath: `/voices/fr/${vLower}.mp3`,
      fileSize: stat.size,
      duration: parseFloat(durationSec.toFixed(3)),
      quote: conf.quote,
      status: 'active',
      language: 'fr',
      locale: 'fr-FR',
      updatedAt: new Date().toISOString(),
    });
  }

  // Step 2: Synthesize French Target Language Announcement Preview (fr.mp3)
  console.log('\nSynthesizing French Language Preview Announcement (fr.mp3)...');
  const rawLangBuf = await synthesizeMsEdge(
    FRENCH_LANGUAGE_ANNOUNCEMENT.voice,
    FRENCH_LANGUAGE_ANNOUNCEMENT.text
  );
  const tempLangRaw = `/tmp/temp_fr_lang_raw_${Date.now()}.mp3`;
  const tempLangClean = `/tmp/temp_fr_lang_clean_${Date.now()}.mp3`;

  fs.writeFileSync(tempLangRaw, rawLangBuf);
  cleanAndNormalizeAudio(tempLangRaw, tempLangClean);
  if (fs.existsSync(tempLangRaw)) fs.unlinkSync(tempLangRaw);

  const langStat = fs.statSync(tempLangClean);
  console.log(`  ✓ French announcement ready (${langStat.size} bytes)`);

  const langDestPaths = [
    path.join(publicLanguagesDir, 'fr.mp3'),
    path.join(languagesDir, 'fr.mp3'),
    path.join(srcLanguagesDir, 'fr.mp3'),
    path.join(publicVoicesDir, 'fr.mp3'),
    path.join(rootVoicesDir, 'fr.mp3'),
    path.join(publicVoicesFrDir, 'fr.mp3'),
    path.join(voicesFrDir, 'fr.mp3'),
  ];
  copyToAllPaths(tempLangClean, langDestPaths);
  if (fs.existsSync(tempLangClean)) fs.unlinkSync(tempLangClean);

  // Step 3: Write French Manifest (/voices/fr/manifest.json & /public/voices/fr/manifest.json)
  const manifest = {
    language: 'fr',
    languageName: 'French (Français)',
    locale: 'fr-FR',
    description: "Échantillons d'introduction officiels des voix d'IA en français",
    totalSamples: generatedSamples.length,
    samples: generatedSamples,
  };

  const manifestStr = JSON.stringify(manifest, null, 2);
  fs.writeFileSync(path.join(voicesFrDir, 'manifest.json'), manifestStr, 'utf-8');
  fs.writeFileSync(path.join(publicVoicesFrDir, 'manifest.json'), manifestStr, 'utf-8');

  // Step 4: Write French README (/voices/fr/README.md & /public/voices/fr/README.md)
  const readmeContent = `# Échantillons de voix françaises (/voices/fr)

Ce répertoire contient les échantillons de présentation audio officiels pour les 5 narrateurs d'intelligence artificielle en français (Français standard, France).

- **Total des voix :** ${generatedSamples.length}
- **Norme audio :** EBU R128 (-16 LUFS, True Peak -1.5 dBTP)
- **Format :** MP3 192 kbps, 24 kHz

## Liste des voix

${generatedSamples
  .map(
    (s, idx) => `### ${idx + 1}. ${s.voice} (${s.persianName})
- **Fichier :** \`/voices/fr/${s.fileName}\` (alias: \`/voices/fr/${s.voice.toLowerCase()}_fr.mp3\`)
- **Taille :** ${(s.fileSize / 1024).toFixed(1)} KB
- **Durée :** ${s.duration} s
- **Genre & Style :** ${s.gender} • ${s.accent}
- **Citation :** "${s.quote}"
`
  )
  .join('\n')}
`;

  fs.writeFileSync(path.join(voicesFrDir, 'README.md'), readmeContent, 'utf-8');
  fs.writeFileSync(path.join(publicVoicesFrDir, 'README.md'), readmeContent, 'utf-8');

  // Remove obsolete info.json files if present
  if (fs.existsSync(path.join(voicesFrDir, 'info.json'))) {
    fs.unlinkSync(path.join(voicesFrDir, 'info.json'));
  }
  if (fs.existsSync(path.join(publicVoicesFrDir, 'info.json'))) {
    fs.unlinkSync(path.join(publicVoicesFrDir, 'info.json'));
  }

  // Step 5: Update generation_log.json
  console.log('\nUpdating generation logs...');
  const logPaths = [
    path.join(publicVoicesDir, 'generation_log.json'),
    path.join(rootVoicesDir, 'generation_log.json'),
  ];

  for (const lp of logPaths) {
    if (fs.existsSync(lp)) {
      try {
        const logData = JSON.parse(fs.readFileSync(lp, 'utf-8'));
        logData.completedAt = new Date().toISOString();
        logData.summary = logData.summary || {};
        logData.summary.activeLanguagesCount = 19;
        logData.summary.pendingLanguagesCount = 0;
        logData.summary.totalGeneratedSamplesCount = 95;

        logData.generatedLanguages = logData.generatedLanguages || {};
        logData.generatedLanguages.fr = {
          languageName: 'French',
          nativeName: 'Français',
          directory: '/voices/fr',
          sampleCount: generatedSamples.length,
          status: 'ready',
          samples: generatedSamples,
        };

        logData.pendingLanguages = [];

        fs.writeFileSync(lp, JSON.stringify(logData, null, 2), 'utf-8');
        console.log(`  ✓ Updated ${lp}`);
      } catch (e) {
        console.warn(`  Failed updating ${lp}: ${e.message}`);
      }
    }
  }

  // Step 6: Update SAMPLE_GENERATION_LOG.md
  const sampleLogPaths = [
    path.join(publicVoicesDir, 'SAMPLE_GENERATION_LOG.md'),
    path.join(rootVoicesDir, 'SAMPLE_GENERATION_LOG.md'),
  ];

  for (const slp of sampleLogPaths) {
    if (fs.existsSync(slp)) {
      try {
        let content = fs.readFileSync(slp, 'utf-8');

        // Replace French row in table
        content = content.replace(
          /\| Français \(French\) \| `fr` \| `\/voices\/fr` \| 0 \| ⏳ پوشه ایجاد شده \(آماده تولید بعدی\) \|/,
          '| **فرانسوی** | `fr` | `/voices/fr` | **5** | ✅ بازسازی کامل، حذف نویز، تنظیم دقیق طنین و فید خروجی با EBU R128 ذخیره شد |'
        );

        // Update total generated samples count
        content = content.replace(
          /\*\*تعداد کل فایل‌های نمونه تولید شده:\*\* \*\*90 فایل\*\*/,
          '**تعداد کل فایل‌های نمونه تولید شده:** **95 فایل**'
        );

        // Append French section if not present
        if (!content.includes('## 🇫🇷 جزئیات نمونه‌های صوتی فرانسوی')) {
          const frenchSection = `

---

## 🇫🇷 جزئیات نمونه‌های صوتی فرانسوی (\`/voices/fr\`)
${generatedSamples
  .map(
    (s, idx) => `### ${idx + 1}. گوینده ${s.persianName} (${s.voice})
- **مسیر فایل:** \`${s.filePath}\` (همچنین در دسترسی عمومی: \`/voices/${s.voice.toLowerCase()}_fr.mp3\`)
- **حجم فایل:** ${(s.fileSize / 1024).toFixed(1)} KB
- **مدت زمان:** ${s.duration} ثانیه
- **جنسیت و لحن:** ${s.accent}
- **تنظیمات شروع و پایان:** حذف کامل DC Offset و نویز قطعی انتهای فایل، فید ورودی آرام (0.08s) و فید خروجی طبیعی (0.15s) با استاندارد EBU R128
- **متن معرفی فرانسوی:** "${s.quote}"
`
  )
  .join('\n')}
`;
          content += frenchSection;
        }

        fs.writeFileSync(slp, content, 'utf-8');
        console.log(`  ✓ Updated ${slp}`);
      } catch (e) {
        console.warn(`  Failed updating ${slp}: ${e.message}`);
      }
    }
  }

  console.log('\n========================================================');
  console.log('✅ ALL FRENCH AUDIO SAMPLES REGENERATED SUCCESSFULLY!');
  console.log('========================================================');
}

main().catch((err) => {
  console.error('Fatal error during French voice generation:', err);
  process.exit(1);
});
