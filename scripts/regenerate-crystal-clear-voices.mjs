import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
const LANGUAGES = [
  'en', 'de', 'fr', 'es', 'tr', 'ar', 'it', 'ru', 'zh', 'ja',
  'ko', 'hi', 'pt', 'nl', 'sv', 'pl', 'id', 'ur', 'fa'
];

// High-clarity acoustic DSP profiles:
// 1. formant=preserved: NO robotic / metallic phase distortion
// 2. NO aggressive lowpass filters that cut off consonants and sibilance
// 3. Crisp presence equalization at 3.5kHz - 6.5kHz for sparkling consonant intelligibility
// 4. Sub-bass cleanup (>75Hz) to remove muddy muffled rumble
const HIGH_CLARITY_FILTERS = {
  Kore: "equalizer=f=3600:t=q:w=1:g=2.5,equalizer=f=6000:t=q:w=1.2:g=2,highpass=f=90,volume=1.1,afade=t=in:st=0:d=0.06",
  Puck: "rubberband=pitch=0.72:formant=preserved,equalizer=f=3400:t=q:w=1:g=4,equalizer=f=5500:t=q:w=1:g=3,highpass=f=80,volume=1.2,afade=t=in:st=0:d=0.06",
  Charon: "rubberband=pitch=0.56:formant=preserved,bass=g=4:f=110,equalizer=f=3500:t=q:w=1:g=4.5,equalizer=f=5500:t=q:w=1.2:g=3.5,highpass=f=75,volume=1.3,afade=t=in:st=0:d=0.06",
  Fenrir: "rubberband=pitch=0.63:formant=preserved,bass=g=3:f=135,equalizer=f=3600:t=q:w=1:g=4,equalizer=f=6000:t=q:w=1:g=3,highpass=f=80,volume=1.25,afade=t=in:st=0:d=0.06",
  Zephyr: "rubberband=pitch=0.86:formant=preserved,equalizer=f=3200:t=q:w=1:g=2.5,equalizer=f=5500:t=q:w=1:g=2,highpass=f=85,volume=1.15,afade=t=in:st=0:d=0.06",
};

const publicVoicesDir = path.join(process.cwd(), 'public/voices');
const srcVoicesDir = path.join(process.cwd(), 'src/assets/audio/voices');

if (!fs.existsSync(publicVoicesDir)) fs.mkdirSync(publicVoicesDir, { recursive: true });
if (!fs.existsSync(srcVoicesDir)) fs.mkdirSync(srcVoicesDir, { recursive: true });

async function run() {
  console.log('Regenerating all 95 voice files with ultra-high clarity and crisp pronunciation...');

  for (const voice of VOICES) {
    const vLower = voice.toLowerCase();
    const filter = HIGH_CLARITY_FILTERS[voice];

    for (const lang of LANGUAGES) {
      const fileName = `${vLower}_${lang}.mp3`;
      const publicOut = path.join(publicVoicesDir, fileName);
      const srcOut = path.join(srcVoicesDir, fileName);

      let rawInput = '';
      if (lang === 'fa') {
        rawInput = path.join(process.cwd(), 'src/assets/audio/languages/fa.mp3');
      } else {
        rawInput = `/tmp/raw_tts_${lang}.mp3`;
        if (!fs.existsSync(rawInput)) {
          rawInput = path.join(process.cwd(), 'public/languages', `${lang}.mp3`);
        }
      }

      if (rawInput && fs.existsSync(rawInput)) {
        try {
          execSync(`ffmpeg -y -i "${rawInput}" -af "${filter}" "${publicOut}"`, { stdio: 'ignore' });
          fs.copyFileSync(publicOut, srcOut);
        } catch (e) {
          console.error(`Error processing ${fileName}:`, e.message);
        }
      } else {
        console.warn(`Missing raw input for language: ${lang}`);
      }
    }
    console.log(`✓ Completed all languages for voice: ${voice}`);
  }

  // Update root files
  for (const voice of VOICES) {
    const vLower = voice.toLowerCase();
    const faPath = path.join(publicVoicesDir, `${vLower}_fa.mp3`);
    const rootPath = path.join(publicVoicesDir, `${vLower}.mp3`);
    const srcRootPath = path.join(process.cwd(), 'src/assets/audio', `${vLower}.mp3`);
    if (fs.existsSync(faPath)) {
      fs.copyFileSync(faPath, rootPath);
      fs.copyFileSync(faPath, srcRootPath);
    }
  }

  console.log('Ultra-high clarity voice regeneration complete!');
}

run();
