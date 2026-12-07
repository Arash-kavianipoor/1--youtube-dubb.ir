import React, { useState } from 'react';
import {
  UploadCloud,
  Languages,
  FileCheck2,
  Cpu,
  DownloadCloud,
  Youtube,
  Sparkles,
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  PlayCircle,
  SlidersHorizontal,
} from 'lucide-react';

interface Step {
  id: number;
  title: string;
  badge: string;
  shortDesc: string;
  icon: React.ElementType;
  details: {
    heading: string;
    description: string;
    proTips: string[];
    actionLabel?: string;
  };
}

const STEPS: Step[] = [
  {
    id: 1,
    title: 'جداسازی صدا از ویدیو و بارگذاری',
    badge: 'گام نخست',
    shortDesc: 'با نرم‌افزار ادیت، صدا را از ویدیو جدا کرده و فایل صوتی را آپلود نمایید.',
    icon: UploadCloud,
    details: {
      heading: 'جداسازی صدای گفتاری با نرم‌افزارهای ادیت ویدیو و آپلود فایل',
      description:
        'برای دستیابی به بالاترین کیفیت، ابتدا با استفاده از نرم‌افزارهای ادیت ویدیو (Premiere Pro, DaVinci Resolve, CapCut, InShot و...) تِرَک صدای گفتاری را از ویدیو جدا (Extract Audio) کرده و به عنوان فایل صوتی (MP3, WAV, M4A) آپلود نمایید. البته امکان بارگذاری مستقیم فایل‌های ویدیویی (MP4, MKV, MOV) نیز وجود دارد.',
      proTips: [
        'جداسازی ترک صوتی با نرم‌افزار تدوین، نویز موزیک زمینه را حذف کرده و دقت هوش مصنوعی را به حداکثر می‌رساند.',
        'سامانه از تفکیک خودکار گفتار و فیلتر آکوستیک فرکانسی پشتیبانی می‌کند.',
        'امکان تست سریع با فایل نمونه صوتی پیش‌فرض سامانه نیز فراهم است.',
      ],
    },
  },
  {
    id: 2,
    title: 'انتخاب زبان مقصد و گوینده',
    badge: 'انتخاب پرسونا',
    shortDesc: 'از بین ۱۹ زبان بین‌المللی و ۵ صدای استودیویی انتخاب کنید.',
    icon: Languages,
    details: {
      heading: 'تطبیق شخصیت صدای گوینده با ژانر ویدیوی یوتیوب شما',
      description:
        'از بین ۵ گوینده تخصصی هوش مصنوعی (کوره: زنانه و صمیمی، پاک: جوان و پرانرژی، شارون: بم و فاخر، فنریر: مقتدر و رسمی، زفیر: آرامش‌بخش) انتخاب کنید. تمامی صداها دارای پخش زنده نمونه صوتی (Audio Preview) با کیفیت ۱۰۰٪ شفاف هستند.',
      proTips: [
        'برای ویدیوهای ولاگ و سرگرمی: صدای پاک (Puck) بیشترین انرژی را منتقل می‌کند.',
        'برای پادکست، آموزش و داستان‌سرایی: صدای کوره (Kore) احساسی عمیق و لحنی گیرا ایجاد می‌کند.',
        'برای مستند و اخبار رسمی: صدای شارون (Charon) بیشترین وقار و نفوذ کلام را دارد.',
      ],
    },
  },
  {
    id: 3,
    title: 'استخراج متن و تأیید ترجمه',
    badge: 'کنترل انسانی',
    shortDesc: 'متن استخراج‌شده و ترجمه را بازبینی و در صورت نیاز ویرایش کنید.',
    icon: FileCheck2,
    details: {
      heading: 'ویرایشگر هوشمند جملات قبل از آغاز گویندگی هوش مصنوعی',
      description:
        'هوش مصنوعی ابتدا متن فارسی گفتار شما را با دقت بالا پیاده‌سازی نموده و آن را به زبان مقصد ترجمه می‌کند. شما می‌توانید در این مرحله اصطلاحات اختصاصی، اسامی خاص و ترجمه‌ها را بازبینی یا ویرایش کنید تا نتیجه نهایی کاملاً منطبق بر سلیقه شما باشد.',
      proTips: [
        'می‌توانید کلمات تخصصی کانال خود (مثل نام برند یا بازی) را بازبینی کنید.',
        'سیستم طول زمانی جملات ترجمه‌شده را متناسب با زمان گفتار اصلی تنظیم می‌کند.',
      ],
    },
  },
  {
    id: 4,
    title: 'سنتز صوتی و سینک میلی‌ثانیه‌ای',
    badge: 'موتور جمینای',
    shortDesc: 'تبدیل متن به گفتار با رعایت لحن و همگام‌سازی زمانی دقیق.',
    icon: Cpu,
    details: {
      heading: 'همگام‌سازی ریتم کلام و انطباق کامل با فریم‌های ویدیو',
      description:
        'موتور چندوجهی Gemini با اتصال همزمان به اسلات‌های ۶ گانه API، جملات را با همان سرعت، لحن و ریتم ویدیوی اصلی شما گویندگی می‌کند تا تماشاگر بین‌المللی احساس کند ویدیو از ابتدا به همان زبان ضبط شده است.',
      proTips: [
        'سیستم دارای مکانیزم جابجایی خودکار اسلات‌های API است؛ حتی در صورت قطعی اینترنت، فرایند متوقف نمی‌شود.',
        'فیلترهای آکوستیک، DC Offset و تریم ملایم ابتدا و انتها به‌صورت لحظه‌ای اعمال می‌گردند.',
      ],
    },
  },
  {
    id: 5,
    title: 'جایگزینی صدای دوبله با صدای اصلی و انتشار',
    badge: 'گام پایانی',
    shortDesc: 'صدای بدست آمده را جایگزین صدای اصلی ویدیو کنید یا در یوتیوب اضافه نمایید.',
    icon: DownloadCloud,
    details: {
      heading: 'جایگزینی صدای دوبله در نرم‌افزار ادیت یا افزودن به عنوان ترک چندزبانه در یوتیوب',
      description:
        'فایل صوتی دوبله آماده دانلود است. شما می‌توانید این صدا را در نرم‌افزار ادیت ویدیو (پریمیر، کپ‌کات، داوینچی و...) وارد کرده و آن را جایگزین صدای اصلی ویدیو نمایید، یا مستقیماً در YouTube Studio به عنوان تِرَک چندزبانه (Multi-Language Audio) بارگذاری کنید تا ویدیو با زبان دلخواه مخاطب در سراسر جهان پخش شود.',
      proTips: [
        'روش ۱ (ادیت ویدیو): صدای اصلی ویدیو را در تایم‌لاین Mute کنید و صدای دوبله را دقیقاً سر جای آن قرار دهید.',
        'روش ۲ (YouTube Studio): در بخش Subtitles > Add Language گزینه Audio Track را انتخاب و فایل صوتی را بارگذاری کنید.',
      ],
      actionLabel: 'شروع دوبله اولین ویدیو',
    },
  },
];

interface HowToGuideSectionProps {
  onStartDubbing: () => void;
  onOpenGuidePage?: () => void;
}

export function HowToGuideSection({ onStartDubbing, onOpenGuidePage }: HowToGuideSectionProps) {
  const [activeStepId, setActiveStepId] = useState<number>(1);
  const activeStep = STEPS.find((s) => s.id === activeStepId) || STEPS[0];

  return (
    <section id="how-to-guide" className="w-full py-12 scroll-mt-20">
      {/* Section Header */}
      <div className="text-center space-y-3 mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/60 border border-red-800/60 text-red-300 text-xs font-semibold">
          <PlayCircle className="w-3.5 h-3.5 text-red-400" />
          <span>مسیر صفر تا صد برای تولیدکنندگان محتوا</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          راهنمای گام‌به‌گام: <span className="text-red-500">چگونه ویدیوهای خود را دوبله کنیم؟</span>
        </h2>
        <p className="text-xs sm:text-sm text-neutral-400 max-w-2xl mx-auto leading-relaxed">
          فرآیند دوبله در سامانه دوبله یوتیوب به گونه‌ای طراحی شده که بدون نیاز به دانش تدوین صوتی پیچیده، در ۵ مرحله ساده و سریع، صدای بین‌المللی ویدیوهای خود را تحویل بگیرید.
        </p>
        {onOpenGuidePage && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenGuidePage}
              className="inline-flex items-center gap-2 text-xs font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer underline underline-offset-4 decoration-red-700/60 hover:decoration-red-400"
            >
              <span>مشاهده و اشتراک‌گذاری صفحه اختصاصی راهنما (/guide)</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Step Navigation Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        {STEPS.map((step) => {
          const Icon = step.icon;
          const isActive = step.id === activeStepId;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setActiveStepId(step.id)}
              className={`p-3.5 sm:p-4 rounded-xl border text-right transition-all flex flex-col justify-between cursor-pointer relative overflow-hidden group ${
                isActive
                  ? 'bg-gradient-to-b from-[#1f1b24] to-[#16131c] border-red-500/80 shadow-lg shadow-red-950/40 ring-1 ring-red-500/40'
                  : 'bg-[#12141a] border-neutral-800 hover:border-neutral-700 hover:bg-[#151720]'
              }`}
            >
              {isActive && (
                <div className="absolute top-0 right-0 left-0 h-1 bg-gradient-to-r from-red-500 to-amber-500" />
              )}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? 'bg-red-600 text-white shadow-md shadow-red-900/50'
                        : 'bg-neutral-800 text-neutral-400 group-hover:text-neutral-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      isActive
                        ? 'bg-red-950/80 text-red-300 border border-red-800/80'
                        : 'bg-neutral-900 text-neutral-400'
                    }`}
                  >
                    {step.badge}
                  </span>
                </div>
                <h4
                  className={`text-xs sm:text-sm font-bold leading-snug ${
                    isActive ? 'text-white' : 'text-neutral-300 group-hover:text-white'
                  }`}
                >
                  {step.title}
                </h4>
              </div>
              <p className="text-[11px] text-neutral-400 mt-2 line-clamp-2 leading-relaxed">
                {step.shortDesc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Step Detailed Card */}
      <div className="bg-[#12141c] border border-neutral-800 rounded-2xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col lg:flex-row gap-6 lg:items-start justify-between">
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-red-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-red-950/50 shrink-0">
                {activeStep.id}
              </span>
              <h3 className="text-lg sm:text-xl font-bold text-white">
                {activeStep.details.heading}
              </h3>
            </div>

            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed pr-11">
              {activeStep.details.description}
            </p>

            {/* Pro Tips Box */}
            <div className="mr-0 sm:mr-11 bg-neutral-900/90 border border-neutral-800 rounded-xl p-4 space-y-2 mt-4">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>نکات طلایی برای یوتیوبرها:</span>
              </div>
              <ul className="space-y-1.5 text-[11px] sm:text-xs text-neutral-400">
                {activeStep.details.proTips.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Quick Action Side Panel */}
          <div className="lg:w-72 shrink-0 bg-[#161822] border border-neutral-800 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <SlidersHorizontal className="w-4 h-4 text-red-400" />
                <span>وضعیت مرحله در استودیو</span>
              </div>
              <p className="text-[11px] text-neutral-400 leading-relaxed">
                سامانه هوشمند به‌صورت لحظه‌ای در هر مرحله راهنمای تصویری و نوتیفیکیشن وضعیت اسلات‌های API را در اختیارتان می‌گذارد.
              </p>
            </div>

            <button
              type="button"
              onClick={onStartDubbing}
              className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-red-950/40 transition-all cursor-pointer hover:scale-[1.02]"
            >
              <span>{activeStep.details.actionLabel || 'ورود به محیط دوبله'}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Step Navigation Dots / Indicators */}
        <div className="flex items-center justify-between border-t border-neutral-800/80 pt-4 mt-6 text-xs text-neutral-400">
          <div className="flex items-center gap-1.5">
            {STEPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveStepId(s.id)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  s.id === activeStepId ? 'w-6 bg-red-500' : 'w-2 bg-neutral-700 hover:bg-neutral-600'
                }`}
                title={`رفتن به مرحله ${s.id}`}
                aria-label={`رفتن به مرحله ${s.id}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveStepId((prev) => Math.max(1, prev - 1))}
              disabled={activeStepId === 1}
              className="px-3 py-1 rounded-lg border border-neutral-800 text-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-800 transition-colors"
            >
              مرحله قبل
            </button>
            <button
              type="button"
              onClick={() => setActiveStepId((prev) => Math.min(STEPS.length, prev + 1))}
              disabled={activeStepId === STEPS.length}
              className="px-3 py-1 rounded-lg border border-neutral-800 text-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-800 transition-colors"
            >
              مرحله بعد
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
