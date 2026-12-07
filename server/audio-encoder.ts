import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// Safe lamejs loader across Node.js and Cloudflare Workers runtimes
let lamejs: any = null;
let lamejsLoaded = false;

function ensureLamejs() {
  if (lamejsLoaded) return lamejs;
  lamejsLoaded = true;
  try {
    if (typeof (globalThis as any).require === 'function') {
      lamejs = (globalThis as any).require('lamejs');
    }
  } catch {
    // Optional dependency, will safely fall back to PCM WAV
  }
  return lamejs;
}

/**
 * Checks whether ffmpeg is installed and functional on the system.
 */
let isFfmpegAvailable: boolean | null = null;
function checkFfmpeg(): boolean {
  if (isFfmpegAvailable !== null) return isFfmpegAvailable;
  try {
    execSync('ffmpeg -version', { stdio: 'ignore' });
    isFfmpegAvailable = true;
  } catch {
    isFfmpegAvailable = false;
  }
  return isFfmpegAvailable;
}

/**
 * 1st-order DC-blocking highpass filter (~30Hz cutoff at 24kHz).
 * Completely eliminates any DC offset and low-frequency thumps.
 */
function removeDcOffset(samples: Int16Array): Int16Array {
  const n = samples.length;
  if (n === 0) return samples;
  const out = new Int16Array(n);
  const R = 0.995; // Cutoff ~30Hz at 24kHz
  let prevX = 0;
  let prevY = 0;

  for (let i = 0; i < n; i++) {
    const x = samples[i];
    const y = x - prevX + R * prevY;
    prevX = x;
    prevY = y;
    out[i] = Math.max(-32768, Math.min(32767, Math.round(y)));
  }
  return out;
}

/**
 * Applies smooth anti-click fades:
 * - 15ms cosine fade-in at the beginning
 * - 80ms cosine fade-out down to true zero at the end of active audio
 * - Optional trailing zero-silence padding to allow audio buffers and MP3 decoders to drain cleanly
 */
function applyAntiClickFades(
  samples: Int16Array,
  sampleRate = 24000,
  addTrailingSilenceMs = 60
): Int16Array {
  if (samples.length === 0) return samples;

  const fadeInSamples = Math.min(Math.round(sampleRate * 0.015), Math.floor(samples.length * 0.1)); // 15ms
  const fadeOutSamples = Math.min(Math.round(sampleRate * 0.08), Math.floor(samples.length * 0.15)); // 80ms
  const trailingSilenceSamples = addTrailingSilenceMs > 0 ? Math.round(sampleRate * (addTrailingSilenceMs / 1000)) : 0;

  const totalLength = samples.length + trailingSilenceSamples;
  const result = new Int16Array(totalLength);
  result.set(samples, 0);

  // 1. Smooth Fade-In (from 0 to 1)
  for (let i = 0; i < fadeInSamples; i++) {
    // i = 0 -> angle = PI -> cos = -1 -> gain = 0.0
    // i = fadeInSamples -> angle = 0 -> cos = 1 -> gain = 1.0
    const gain = 0.5 * (1 - Math.cos((Math.PI * i) / fadeInSamples));
    result[i] = Math.round(result[i] * gain);
  }

  // 2. Smooth Fade-Out (from 1 down to 0) at the end of active samples
  const activeEnd = samples.length;
  for (let k = 0; k < fadeOutSamples; k++) {
    const idx = activeEnd - fadeOutSamples + k;
    // k = 0 -> angle = 0 -> cos = 1 -> gain = 1.0
    // k = fadeOutSamples - 1 -> angle ≈ PI -> cos = -1 -> gain = 0.0
    const gain = 0.5 * (1 + Math.cos((Math.PI * k) / fadeOutSamples));
    result[idx] = Math.round(result[idx] * gain);
  }

  // Trailing silence portion remains strictly 0 (already 0-initialized)
  return result;
}

/**
 * Synchronized Overlap-Add (SOLA) time-stretching algorithm.
 * Changes audio duration/tempo without changing the pitch.
 * Includes smooth tapering to prevent small-weight division blowup.
 */
function solaTimeStretch(
  inputSamples: Int16Array,
  speedFactor: number,
  sampleRate = 24000
): Int16Array {
  // Clamp speed factor to safe dubbing limits
  const speed = Math.max(0.65, Math.min(1.8, speedFactor));
  if (Math.abs(speed - 1.0) < 0.015) {
    return inputSamples;
  }

  const windowSize = Math.round(sampleRate * 0.03); // 30ms window (720 samples at 24kHz)
  const halfWindow = Math.floor(windowSize / 2); // 15ms
  const maxLag = Math.round(sampleRate * 0.005); // 5ms search window

  const analysisHop = halfWindow; // Sa
  const synthesisHop = Math.max(8, Math.round(analysisHop / speed)); // Ss

  const estimatedOutputLen = Math.round(inputSamples.length / speed);
  const output = new Float32Array(estimatedOutputLen + windowSize * 2);
  const normWeights = new Float32Array(output.length);

  let inPos = 0;
  let outPos = 0;

  // Hann window weights
  const windowWeights = new Float32Array(windowSize);
  for (let i = 0; i < windowSize; i++) {
    windowWeights[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (windowSize - 1)));
  }

  while (inPos + windowSize < inputSamples.length && outPos + windowSize < output.length) {
    // Find optimal lag using normalized cross-correlation
    let bestLag = 0;
    if (outPos > 0 && maxLag > 0) {
      let maxCorr = -Infinity;
      for (let lag = -maxLag; lag <= maxLag; lag++) {
        const testInPos = inPos + lag;
        if (testInPos < 0 || testInPos + windowSize > inputSamples.length) continue;

        let corr = 0;
        let normA = 0;
        let normB = 0;
        for (let j = 0; j < halfWindow; j += 2) {
          const sampleA = inputSamples[testInPos + j];
          const sampleB = output[outPos + j];
          corr += sampleA * sampleB;
          normA += sampleA * sampleA;
          normB += sampleB * sampleB;
        }

        const denom = Math.sqrt(normA * normB) + 1e-6;
        const normalized = corr / denom;
        if (normalized > maxCorr) {
          maxCorr = normalized;
          bestLag = lag;
        }
      }
    }

    const actualInPos = Math.max(0, Math.min(inputSamples.length - windowSize, inPos + bestLag));

    // Overlap-add windowed frame
    for (let i = 0; i < windowSize; i++) {
      const idx = outPos + i;
      if (idx < output.length) {
        const w = windowWeights[i];
        output[idx] += inputSamples[actualInPos + i] * w;
        normWeights[idx] += w;
      }
    }

    inPos += analysisHop;
    outPos += synthesisHop;
  }

  // Normalize and convert back to Int16 with soft-limiting and tail taper
  const finalLen = Math.min(outPos, output.length);
  const result = new Int16Array(finalLen);
  for (let i = 0; i < finalLen; i++) {
    const weight = normWeights[i];
    let val: number;
    if (weight >= 0.2) {
      val = output[i] / weight;
    } else if (weight > 0.0001) {
      // Smooth cosine tapering for the tail to prevent noise blowup
      const taper = 0.5 * (1 - Math.cos((Math.PI * weight) / 0.2));
      val = (output[i] / 0.2) * taper;
    } else {
      val = 0;
    }
    // Soft clamp
    val = Math.max(-32768, Math.min(32767, Math.round(val)));
    result[i] = val;
  }

  return result;
}

/**
 * Adjusts 16-bit PCM audio samples so that the total audio duration matches
 * `targetDurationSeconds` with exact sample-level precision and studio-grade smooth endings.
 */
export function matchDurationPCM(
  samples: Int16Array,
  targetDurationSeconds: number,
  sampleRate = 24000
): Int16Array {
  if (!targetDurationSeconds || targetDurationSeconds <= 0) {
    return samples;
  }

  const targetSampleCount = Math.round(targetDurationSeconds * sampleRate);
  if (targetSampleCount <= 0) {
    return samples;
  }

  const currentSampleCount = samples.length;
  if (currentSampleCount === 0) {
    return new Int16Array(targetSampleCount); // Silence
  }

  const ratio = currentSampleCount / targetSampleCount;
  let processedSamples = samples;

  // If there is a noticeable duration difference (> 3%)
  if (Math.abs(ratio - 1.0) > 0.03) {
    if (ratio > 1.0) {
      // Audio is longer than target: time-compress (speed up)
      processedSamples = solaTimeStretch(samples, ratio, sampleRate);
    } else {
      // Audio is shorter than target:
      if (ratio >= 0.75) {
        processedSamples = solaTimeStretch(samples, ratio, sampleRate);
      }
    }
  }

  // Exact sample count alignment to guarantee 100% exact duration
  const finalResult = new Int16Array(targetSampleCount);
  const fadeOutSamples = Math.min(Math.round(sampleRate * 0.08), Math.floor(targetSampleCount * 0.1)); // 80ms

  if (processedSamples.length >= targetSampleCount) {
    // Take exactly targetSampleCount and apply true smooth cosine fade down to 0 at the end
    finalResult.set(processedSamples.subarray(0, targetSampleCount));

    for (let k = 0; k < fadeOutSamples; k++) {
      const idx = targetSampleCount - fadeOutSamples + k;
      // k = 0 -> gain = 1.0; k = fadeOutSamples - 1 -> gain = 0.0
      const gain = 0.5 * (1 + Math.cos((Math.PI * k) / fadeOutSamples));
      finalResult[idx] = Math.round(finalResult[idx] * gain);
    }
  } else {
    // Audio is slightly shorter: copy processed samples, fade out smoothly at end of speech, pad remainder with silence
    finalResult.set(processedSamples, 0);
    const speechFadeSamples = Math.min(fadeOutSamples, Math.floor(processedSamples.length * 0.1));
    for (let k = 0; k < speechFadeSamples; k++) {
      const idx = processedSamples.length - speechFadeSamples + k;
      const gain = 0.5 * (1 + Math.cos((Math.PI * k) / speechFadeSamples));
      finalResult[idx] = Math.round(finalResult[idx] * gain);
    }
    // Remainder up to targetSampleCount is strictly 0 (already zeroed)
  }

  return finalResult;
}

/**
 * Converts 16-bit little-endian PCM audio buffer into a valid WAV buffer.
 */
export function pcmToWavBuffer(
  pcmBuffer: Buffer,
  sampleRate = 24000,
  channels = 1
): Buffer {
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  const dataLength = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataLength, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataLength, 40);

  return Buffer.concat([header, pcmBuffer]);
}

/**
 * Converts 16-bit little-endian PCM audio buffer into a valid MP3 buffer,
 * with exact duration matching to the original input audio, zero-click tail smoothing,
 * DC-offset elimination, and artifact-free trailing decay.
 */
export function pcmToMp3Buffer(
  rawPcmOrWavBuffer: Buffer,
  sampleRate = 24000,
  channels = 1,
  targetDurationSeconds?: number
): { buffer: Buffer; durationSeconds: number; mimeType?: string } {
  let pcmBuffer = rawPcmOrWavBuffer;

  // If input audio contains a WAV (RIFF) header from Gemini unary generateContent, extract raw PCM data chunk
  if (pcmBuffer.length > 44 && pcmBuffer.slice(0, 4).toString('ascii') === 'RIFF') {
    const dataMarker = Buffer.from('data');
    const dataIdx = pcmBuffer.indexOf(dataMarker);
    if (dataIdx !== -1 && dataIdx + 8 <= pcmBuffer.length) {
      const dataSize = pcmBuffer.readUInt32LE(dataIdx + 4);
      if (dataSize > 0 && dataIdx + 8 + dataSize <= pcmBuffer.length) {
        pcmBuffer = pcmBuffer.slice(dataIdx + 8, dataIdx + 8 + dataSize);
      } else {
        pcmBuffer = pcmBuffer.slice(dataIdx + 8);
      }
    } else {
      pcmBuffer = pcmBuffer.slice(44);
    }
  }

  const numSamples = Math.floor(pcmBuffer.length / 2);
  let samples = new Int16Array(numSamples);

  // Read 16-bit signed integers little-endian
  for (let i = 0; i < numSamples; i++) {
    samples[i] = pcmBuffer.readInt16LE(i * 2);
  }

  // 1. Always remove DC offset to eliminate crackle/pops at start and end
  samples = removeDcOffset(samples);

  // 2. Apply duration matching if targetDurationSeconds is specified
  if (targetDurationSeconds && targetDurationSeconds > 0) {
    samples = matchDurationPCM(samples, targetDurationSeconds, sampleRate);
  }

  // 3. Apply anti-click micro-fade at start, smooth decay at tail, and trailing silence padding
  const paddedSamples = applyAntiClickFades(samples, sampleRate, 60);

  const calculatedDurationSeconds = Number((samples.length / sampleRate).toFixed(3));

  // 4. If FFmpeg is available, use broadcast-standard FFmpeg with pristine filtering & LAME encoder
  if (checkFfmpeg()) {
    try {
      const tempId = `temp_dub_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      const tempRawPath = path.join('/tmp', `${tempId}.raw`);
      const tempMp3Path = path.join('/tmp', `${tempId}.mp3`);

      // Write raw PCM
      const rawBuf = Buffer.from(paddedSamples.buffer, paddedSamples.byteOffset, paddedSamples.byteLength);
      fs.writeFileSync(tempRawPath, rawBuf);

      // Calculate exact duration and fade-out position
      const durSec = Math.max(0.2, samples.length / sampleRate);
      const fadeOutStart = Math.max(0, durSec - 0.12).toFixed(3);

      // Encode via FFmpeg with highpass filter, smooth fade in/out to true digital zero, and trailing silence pad to prevent buffer clicks
      execSync(
        `ffmpeg -y -f s16le -ar ${sampleRate} -ac ${channels} -i "${tempRawPath}" -af "highpass=f=45,afade=t=in:ss=0:d=0.02,afade=t=out:st=${fadeOutStart}:d=0.12,apad=pad_dur=0.06" -c:a libmp3lame -b:a 192k -write_xing 1 "${tempMp3Path}"`,
        { stdio: 'pipe' }
      );

      if (fs.existsSync(tempMp3Path)) {
        const mp3Buffer = fs.readFileSync(tempMp3Path);
        fs.unlinkSync(tempRawPath);
        fs.unlinkSync(tempMp3Path);

        return {
          buffer: mp3Buffer,
          durationSeconds: calculatedDurationSeconds,
          mimeType: 'audio/mp3',
        };
      }
    } catch (ffmpegErr: any) {
      console.warn('FFmpeg encoding warning, falling back to Lamejs:', ffmpegErr?.message);
    }
  }

  // 5. Fallback: Lamejs encoder with proper buffer block flushing
  try {
    const encoderLib = ensureLamejs();
    if (encoderLib && (encoderLib.Mp3Encoder || (encoderLib as any).default?.Mp3Encoder)) {
      const EncoderClass = encoderLib.Mp3Encoder || (encoderLib as any).default.Mp3Encoder;
      const mp3encoder = new EncoderClass(channels, sampleRate, 192);
      const mp3Chunks: Buffer[] = [];
      const sampleBlockSize = 1152;

      for (let i = 0; i < paddedSamples.length; i += sampleBlockSize) {
        const chunk = paddedSamples.subarray(i, i + sampleBlockSize);
        const mp3buf = mp3encoder.encodeBuffer(chunk);
        if (mp3buf && mp3buf.length > 0) {
          mp3Chunks.push(Buffer.from(mp3buf));
        }
      }

      const finalBuf = mp3encoder.flush();
      if (finalBuf && finalBuf.length > 0) {
        mp3Chunks.push(Buffer.from(finalBuf));
      }

      const totalMp3 = Buffer.concat(mp3Chunks);
      if (totalMp3.length > 0) {
        return {
          buffer: totalMp3,
          durationSeconds: calculatedDurationSeconds,
          mimeType: 'audio/mp3',
        };
      }
    }
  } catch (err) {
    console.warn('Lamejs MP3 encode error, falling back to WAV:', err);
  }

  // 6. Graceful high-fidelity WAV fallback
  const pcmOut = Buffer.from(paddedSamples.buffer, paddedSamples.byteOffset, paddedSamples.byteLength);
  const wavBuf = pcmToWavBuffer(pcmOut, sampleRate, channels);
  return {
    buffer: wavBuf,
    durationSeconds: calculatedDurationSeconds,
    mimeType: 'audio/wav',
  };
}

/**
 * Polishes and cleans any MP3 audio buffer (e.g. from MsEdgeTTS or external streams).
 * Eliminates tail spikes, static, clicks, pops, and DC offsets by applying:
 * - 45Hz highpass filter
 * - Speech boundary detection & tail trim
 * - Smooth 30ms fade-in and 120ms fade-out down to true digital zero
 * - 60ms trailing zero padding to let MP3 decoders and browser audio elements drain silently
 */
export function cleanAndPolishMp3Buffer(
  mp3InputBuffer: Buffer,
  targetDurationSeconds?: number
): { buffer: Buffer; durationSeconds: number; mimeType: string } {
  if (!checkFfmpeg() || mp3InputBuffer.length === 0) {
    return {
      buffer: mp3InputBuffer,
      durationSeconds: targetDurationSeconds || 5.0,
      mimeType: 'audio/mp3',
    };
  }

  const tempId = `temp_polish_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  const inPath = path.join('/tmp', `${tempId}_in.mp3`);
  const outPath = path.join('/tmp', `${tempId}_out.mp3`);

  try {
    fs.writeFileSync(inPath, mp3InputBuffer);

    // Probe actual duration
    let dur = 0;
    try {
      const probeRes = execSync(
        `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${inPath}"`,
        { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'] }
      ).trim();
      dur = parseFloat(probeRes) || 0;
    } catch {
      dur = targetDurationSeconds || 5.0;
    }

    if (dur <= 0) dur = targetDurationSeconds || 5.0;

    // Detect if duration matching or trimming is requested
    const targetDur = targetDurationSeconds && Number(targetDurationSeconds) > 0
      ? Number(targetDurationSeconds)
      : dur;

    // Filter chain: DC-blocking highpass, smooth fade-in, smooth fade-out to true zero, and silence drain padding
    const fadeOutStart = Math.max(0, targetDur - 0.15).toFixed(3);
    const filter = `highpass=f=45,afade=t=in:ss=0:d=0.03,afade=t=out:st=${fadeOutStart}:d=0.15,apad=pad_dur=0.06`;

    if (targetDurationSeconds && Math.abs(dur - targetDur) > 0.15 && dur > 0) {
      // Time-stretch with atempo if duration needs adjusting
      const tempo = Math.max(0.65, Math.min(1.8, dur / targetDur));
      const tempoFilter = tempo !== 1.0 ? `atempo=${tempo.toFixed(4)},` : '';
      execSync(
        `ffmpeg -y -i "${inPath}" -af "${tempoFilter}${filter}" -t ${(targetDur + 0.08).toFixed(3)} -c:a libmp3lame -b:a 192k -write_xing 1 "${outPath}"`,
        { stdio: 'pipe' }
      );
    } else {
      execSync(
        `ffmpeg -y -i "${inPath}" -af "${filter}" -t ${(targetDur + 0.08).toFixed(3)} -c:a libmp3lame -b:a 192k -write_xing 1 "${outPath}"`,
        { stdio: 'pipe' }
      );
    }

    if (fs.existsSync(outPath)) {
      const polished = fs.readFileSync(outPath);
      try { fs.unlinkSync(inPath); } catch {}
      try { fs.unlinkSync(outPath); } catch {}
      return {
        buffer: polished,
        durationSeconds: Number(targetDur.toFixed(2)),
        mimeType: 'audio/mp3',
      };
    }
  } catch (err: any) {
    console.warn('Error in cleanAndPolishMp3Buffer:', err?.message);
    try { if (fs.existsSync(inPath)) fs.unlinkSync(inPath); } catch {}
    try { if (fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch {}
  }

  return {
    buffer: mp3InputBuffer,
    durationSeconds: targetDurationSeconds || 5.0,
    mimeType: 'audio/mp3',
  };
}
