import { TimingSegment } from '../types.ts';

/**
 * Formats a duration in seconds into standard SubRip (SRT) timestamp format:
 * HH:MM:SS,mmm (e.g. 00:01:23,450)
 * Note: SRT standard strictly mandates a comma ',' between seconds and milliseconds.
 */
export function formatSecondsToSrtTime(totalSeconds: number): string {
  const safeSeconds = Math.max(0, isNaN(totalSeconds) ? 0 : totalSeconds);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = Math.floor(safeSeconds % 60);
  const milliseconds = Math.floor((safeSeconds % 1) * 1000);

  const hh = hours.toString().padStart(2, '0');
  const mm = minutes.toString().padStart(2, '0');
  const ss = seconds.toString().padStart(2, '0');
  const mmm = milliseconds.toString().padStart(3, '0');

  return `${hh}:${mm}:${ss},${mmm}`;
}

/**
 * Parses timestamp string (MM:SS.ms, HH:MM:SS,mmm or numeric) to floating-point seconds.
 */
export function parseTimeStringToSeconds(timeVal: string | number | undefined, fallback: number = 0): number {
  if (typeof timeVal === 'number') {
    return isNaN(timeVal) ? fallback : Math.max(0, timeVal);
  }
  if (!timeVal || typeof timeVal !== 'string') {
    return fallback;
  }

  const clean = timeVal.trim().replace(',', '.');
  const parts = clean.split(':');

  if (parts.length === 3) {
    // HH:MM:SS.mmm
    const h = parseFloat(parts[0]) || 0;
    const m = parseFloat(parts[1]) || 0;
    const s = parseFloat(parts[2]) || 0;
    return h * 3600 + m * 60 + s;
  } else if (parts.length === 2) {
    // MM:SS.mmm
    const m = parseFloat(parts[0]) || 0;
    const s = parseFloat(parts[1]) || 0;
    return m * 60 + s;
  }

  const num = parseFloat(clean);
  return isNaN(num) ? fallback : Math.max(0, num);
}

/**
 * Generates video-ready SRT subtitle file content from timing segments.
 * Perfectly compliant with Adobe Premiere Pro, DaVinci Resolve, CapCut, VLC, Aegisub, YouTube, etc.
 */
export function generateDubbedSrtContent(
  segments: TimingSegment[],
  contentMode: 'dubbed' | 'original' | 'bilingual' = 'dubbed'
): string {
  if (!segments || segments.length === 0) {
    return '';
  }

  const srtBlocks: string[] = [];

  segments.forEach((seg, index) => {
    // Determine accurate start and end times in seconds
    let startSec = typeof seg.start_seconds === 'number' && !isNaN(seg.start_seconds)
      ? seg.start_seconds
      : parseTimeStringToSeconds(seg.start_time, index * 3);

    let endSec = typeof seg.end_seconds === 'number' && !isNaN(seg.end_seconds)
      ? seg.end_seconds
      : parseTimeStringToSeconds(seg.end_time, startSec + (seg.duration_seconds || 3));

    // Guard against negative duration or overlapping start/end
    if (endSec <= startSec) {
      endSec = startSec + (seg.duration_seconds > 0 ? seg.duration_seconds : 1.5);
    }

    const timeString = `${formatSecondsToSrtTime(startSec)} --> ${formatSecondsToSrtTime(endSec)}`;

    // Select text based on requested mode
    let subtitleText = '';
    if (contentMode === 'dubbed') {
      subtitleText = (seg.english_text || seg.persian_text || '').trim();
    } else if (contentMode === 'original') {
      subtitleText = (seg.persian_text || '').trim();
    } else {
      // Bilingual (Dubbed line on top, original line beneath)
      const dubbed = (seg.english_text || '').trim();
      const orig = (seg.persian_text || '').trim();
      subtitleText = [dubbed, orig].filter(Boolean).join('\r\n');
    }

    if (!subtitleText) {
      subtitleText = '...';
    }

    // Index is 1-based in SubRip format
    const blockIndex = index + 1;
    srtBlocks.push(`${blockIndex}\r\n${timeString}\r\n${subtitleText}`);
  });

  // SRT standard blocks separated by double CRLF
  return srtBlocks.join('\r\n\r\n') + '\r\n';
}

/**
 * Triggers instant browser download of the generated .srt file with UTF-8 BOM
 * to ensure non-English/Persian characters display cleanly in Windows/Mac video editors.
 */
export function downloadSrtFile(
  srtContent: string,
  fileName: string
): { success: boolean; error?: string } {
  try {
    if (!srtContent) {
      return { success: false, error: 'محتوای زیرنویس خالی است.' };
    }

    // Prepend UTF-8 BOM (\uFEFF) to guarantee universal UTF-8 detection in Premiere/DaVinci/Notepad
    const blob = new Blob(['\uFEFF' + srtContent], {
      type: 'text/plain;charset=utf-8',
    });

    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.style.display = 'none';
    anchor.href = url;
    
    // Ensure .srt extension
    const cleanFileName = fileName.endsWith('.srt') ? fileName : `${fileName}.srt`;
    anchor.download = cleanFileName;

    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    setTimeout(() => {
      try {
        window.URL.revokeObjectURL(url);
      } catch (e) {
        // ignore
      }
    }, 15000);

    return { success: true };
  } catch (err: any) {
    console.error('Error downloading SRT file:', err);
    return { success: false, error: err.message || 'خطا در ایجاد و دانلود فایل SRT' };
  }
}
