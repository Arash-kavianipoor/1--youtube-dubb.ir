import React, { useRef, useState } from 'react';
import { UploadCloud, Music, X, Play, Volume2, Sparkles, FileAudio } from 'lucide-react';
import { InfoTooltip } from './Tooltip.tsx';

interface AudioUploaderProps {
  selectedFile: File | null;
  audioBase64: string | null;
  audioDuration: number | null;
  onFileSelected: (file: File, base64: string) => void;
  onClearFile: () => void;
  onLoadSample: () => void;
  onLoadSalehiSample?: () => void;
}

export const AudioUploader: React.FC<AudioUploaderProps> = ({
  selectedFile,
  audioBase64,
  audioDuration,
  onFileSelected,
  onClearFile,
  onLoadSample,
  onLoadSalehiSample,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = (file: File) => {
    const isAudio = file.type.startsWith('audio/') || 
      file.name.endsWith('.mp3') || 
      file.name.endsWith('.aac') || 
      file.name.endsWith('.m4a') || 
      file.name.endsWith('.wav');

    if (!isAudio) {
      alert('لطفاً یک فایل صوتی معتبر ترجیحاً با فرمت MP3 یا AAC انتخاب کنید.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      onFileSelected(file, base64);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 بایت';
    const k = 1024;
    const sizes = ['بایت', 'کیلوبایت', 'مگابایت'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatDuration = (sec: number | null) => {
    if (!sec) return '--:--';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="space-y-3">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleInputChange}
        accept="audio/mp3,audio/mpeg,audio/aac,audio/x-aac,audio/m4a,audio/wav,audio/*"
        className="hidden"
      />

      {!selectedFile ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${
            isDragging
              ? 'border-red-500 bg-red-950/20'
              : 'border-neutral-700/80 bg-[#14161f]/70 hover:bg-[#181a25] hover:border-neutral-600'
          }`}
        >
          <div className="max-w-md mx-auto flex flex-col items-center">
            <div className="w-12 h-12 rounded-xl bg-neutral-800/90 border border-neutral-700 text-red-400 flex items-center justify-center mb-3 shadow-md shadow-black/30">
              <UploadCloud className="w-6 h-6" />
            </div>

            <h3 className="text-sm font-bold text-neutral-100 flex items-center gap-1.5 justify-center">
              <span>رها کردن فایل صوتی یا انتخاب از سیستم</span>
              <InfoTooltip text="فرمت‌های بهینه: MP3 و AAC با فشرده‌سازی استاندارد و حجم کمتر از ۲۵ مگابایت." />
            </h3>
            <p className="text-xs text-neutral-300 mt-1 mb-3.5 leading-relaxed text-center max-w-sm">
              بهتر است با استفاده از نرم‌افزارهای ادیت ویدیو (Premiere, CapCut و...) ابتدا صدا را از ویدیو جدا کرده و فایل صوتی را در اینجا بارگذاری نمایید.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                id="select-audio-file-button"
                onClick={() => fileInputRef.current?.click()}
                className="px-5 py-2.5 rounded-lg bg-red-600 text-white hover:bg-red-500 text-xs font-bold transition-colors cursor-pointer shadow-md shadow-red-950/50"
              >
                انتخاب فایل صوتی
              </button>

              <button
                type="button"
                id="load-sample-audio-button"
                onClick={onLoadSample}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-neutral-700 bg-neutral-800/80 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-neutral-400" />
                <span>نمونه صوتی کوتاه</span>
              </button>

              {onLoadSalehiSample && (
                <button
                  type="button"
                  id="load-salehi-sample-button"
                  onClick={onLoadSalehiSample}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-red-700/60 bg-red-950/40 hover:bg-red-900/50 text-red-200 text-xs font-semibold transition-colors cursor-pointer shadow-sm shadow-red-950/40"
                  title="بارگذاری مستقیم فایل صوتی 02_Salehi_WP.mp3 جهت تست استخراج گفتار"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>فایل تست صالحی (02_Salehi_WP.mp3)</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-neutral-400 mt-3.5 flex items-center justify-center gap-1.5 flex-wrap">
              <span className="text-emerald-400 font-semibold">فرمت‌های بهینه: MP3, AAC</span>
              <span>•</span>
              <span className="text-neutral-400 font-medium">پشتیبانی از فایل‌های طولانی و حجیم تا ۵۰ مگابایت</span>
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl border border-neutral-800 bg-[#161822] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-950/60 border border-red-800/60 text-red-400 flex items-center justify-center shrink-0">
                <FileAudio className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-neutral-100 font-mono" dir="ltr">
                    {selectedFile.name}
                  </h4>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 border border-neutral-700 font-medium">
                    ورودی اصلی
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-neutral-400 mt-0.5">
                  <span>حجم: {formatFileSize(selectedFile.size)}</span>
                  <span>•</span>
                  <span>مدت زمان: {formatDuration(audioDuration)}</span>
                  <span>•</span>
                  <span>فرمت: MP3</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs px-3 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 text-neutral-200 hover:bg-neutral-700 cursor-pointer"
              >
                تعویض فایل
              </button>
              <button
                type="button"
                onClick={onClearFile}
                className="p-1.5 rounded-lg border border-neutral-700 bg-neutral-800/70 hover:bg-rose-950/70 hover:text-rose-400 text-neutral-400 cursor-pointer"
                title="حذف فایل انتخابی"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Audio Player for Input Voice */}
          {audioBase64 && (
            <div className="pt-1">
              <div className="flex items-center justify-between mb-1.5 text-xs text-neutral-400">
                <span className="flex items-center gap-1.5 font-medium">
                  <Volume2 className="w-3.5 h-3.5 text-red-400" />
                  <span>پیش‌شنوایی صدای فارسی ورودی:</span>
                </span>
                <span className="text-[11px] text-neutral-500">
                  آماده جهت استخراج متن و دوبله
                </span>
              </div>
              <audio
                controls
                src={audioBase64}
                className="w-full h-10 rounded-lg accent-red-500"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
