/**
 * High-performance, memory-safe audio file downloader for Web Audio/Blobs
 * Converts base64 to binary Blob and triggers immediate browser download
 * without relying on a server-side database.
 */

export interface DownloadResult {
  success: boolean;
  fileName: string;
  sizeBytes: number;
  error?: string;
}

export function triggerAudioAutoDownload(
  base64Data: string,
  fileName: string,
  mimeType: string = 'audio/mp3'
): DownloadResult {
  if (!base64Data) {
    return { success: false, fileName, sizeBytes: 0, error: 'داده صوتی خالی است' };
  }

  try {
    // Strip any potential data URI prefix
    const cleanBase64 = base64Data.replace(/^data:[a-zA-Z0-9/+-]+;base64,/, '').trim();
    
    // Convert base64 to binary byte array
    const binaryString = window.atob(cleanBase64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Construct high-quality audio Blob
    const blob = new Blob([bytes], { type: mimeType || 'audio/mp3' });
    const blobUrl = window.URL.createObjectURL(blob);

    // Create anchor element and trigger instant download
    const anchor = document.createElement('a');
    anchor.style.display = 'none';
    anchor.href = blobUrl;
    anchor.download = fileName || 'dubbed-audio.mp3';
    
    // Required for Firefox / standard DOM click dispatch
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    // Revoke object URL after delay to avoid memory leaks
    setTimeout(() => {
      try {
        window.URL.revokeObjectURL(blobUrl);
      } catch (e) {
        // ignore
      }
    }, 20000);

    return {
      success: true,
      fileName: fileName || 'dubbed-audio.mp3',
      sizeBytes: len,
    };
  } catch (err: any) {
    console.warn('Blob auto-download failed, attempting data-uri fallback:', err);
    try {
      const anchor = document.createElement('a');
      anchor.style.display = 'none';
      anchor.href = `data:${mimeType || 'audio/mp3'};base64,${base64Data}`;
      anchor.download = fileName || 'dubbed-audio.mp3';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      return {
        success: true,
        fileName: fileName || 'dubbed-audio.mp3',
        sizeBytes: base64Data.length,
      };
    } catch (fallbackErr: any) {
      console.error('Critical error triggering automatic audio download:', fallbackErr);
      return {
        success: false,
        fileName,
        sizeBytes: 0,
        error: fallbackErr.message || 'خطا در بارگیری فایل صوتی',
      };
    }
  }
}
