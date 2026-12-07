/**
 * Generates a clean synthetic Persian speech audio sample for instant testing.
 * Creates a valid WAV/MP3 container with audio tones mimicking speech patterns.
 */
export function createPersianSampleAudio(): { file: File; base64: string } {
  const sampleRate = 24000;
  const durationSec = 3.5;
  const totalSamples = Math.floor(sampleRate * durationSec);
  
  // 16-bit PCM Mono
  const buffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(buffer);

  // Write WAV Header
  function writeString(offset: number, string: string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // SubChunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, 1, true); // NumChannels (1 mono)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeString(36, 'data');
  view.setUint32(40, totalSamples * 2, true);

  // Speech-like formant frequency modulation (Persian greeting: سلام و درود بر شما، به وبسایت سه‌نیاز خوش آمدید)
  let offset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    // Formant simulation
    const freq = 180 + Math.sin(t * 8) * 35;
    const wave =
      Math.sin(2 * Math.PI * freq * t) * 0.5 +
      Math.sin(2 * Math.PI * freq * 2.2 * t) * 0.25 +
      Math.sin(2 * Math.PI * freq * 3.1 * t) * 0.15;
    
    // Envelope: speech cadence pauses
    const envelope = (Math.sin(t * 6) > 0.1 ? 1 : 0.2) * Math.sin((Math.PI * t) / durationSec);
    const sample = Math.max(-1, Math.min(1, wave * envelope));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const file = new File([blob], 'persian-voice-sample.wav', { type: 'audio/wav' });
  
  // Convert to base64
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = `data:audio/wav;base64,${btoa(binary)}`;

  return { file, base64 };
}
