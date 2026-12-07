import React, { useState } from 'react';
import { useSeo } from '../seo/useSeo.ts';
import {
  Youtube,
  UploadCloud,
  Languages,
  FileCheck2,
  Cpu,
  DownloadCloud,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  PlayCircle,
  Home,
  Mic,
  Clock,
  BookOpen,
  Share2,
  Copy,
  Check,
  ChevronDown,
  Layers,
  Settings,
  ExternalLink,
  MessageCircle,
  Phone,
  SlidersHorizontal,
} from 'lucide-react';

interface GuidePageProps {
  onBackToHome: () => void;
  onNavigateToDubbing: () => void;
}

export function GuidePage({ onBackToHome, onNavigateToDubbing }: GuidePageProps) {
  useSeo({
    title: 'راهنمای گام‌به‌گام دوبله ویدیوهای یوتیوب با هوش مصنوعی | دوبله یوتیوب (youtube-dubb.ir)',
    description:
      'آموزش گام‌به‌گام و جامع دوبله ویدیوهای یوتیوب از فارسی به ۱۹ زبان بین‌المللی و نحوه بارگذاری تِرَک صوتی چندزبانه در YouTube Studio برای افزایش درآمد ارزی و بازدید.',
    path: '/guide',
    pageType: 'guide',
  });

  const [copiedLink, setCopiedLink] = useState(false);
  const [activeStepTab, setActiveStepTab] = useState<number>(1);

  const handleCopyLink = () => {
    navigator.clipboard.writeText('https://youtube-dubb.ir/guide');
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col font-sans text-right selection:bg-red-900 selection:text-white" dir="rtl">
      {/* Sticky Header */}
      <header className="hidden lg:block w-full border-b border-neutral-800/80 bg-[#12141a]/95 backdrop-blur-md sticky top-0 z-30 shadow-md shadow-black/20">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 max-w-6xl mx-auto">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToHome}
              className="p-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white border border-neutral-700 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              title="بازگشت به صفحه اصلی"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">صفحه اصلی</span>
            </button>

            <div
              className="w-12 h-9 rounded-xl overflow-hidden shadow-lg shadow-black/50 ring-1 ring-neutral-700/50 transition-transform duration-200 hover:scale-105 shrink-0 flex items-center justify-center bg-black p-0.5"
              title="لوگوی رسمی دوبله یوتیوب"
            >
              <img
                src="/logo.webp"
                alt="لوگوی رسمی دوبله یوتیوب | youtube-dubb.ir"
                className="w-full h-full object-contain rounded-lg"
                width="48"
                height="36"
                loading="eager"
              />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-black text-white tracking-tight">دوبله یوتیوب</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-950/70 text-red-400 border border-red-800/70 font-bold hidden sm:inline" dir="ltr">
                  youtube-dubb.ir
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={handleCopyLink}
              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
              title="کپی لینک صفحه راهنما"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-[11px] text-emerald-400 font-bold hidden sm:inline">لینک کپی شد</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-neutral-400" />
                  <span className="text-[11px] hidden sm:inline">اشتراک‌گذاری</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onNavigateToDubbing}
              className="py-2 px-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold transition-all cursor-pointer shadow-md shadow-red-950/40 flex items-center gap-2"
              title="ورود به استودیو دوبله"
            >
              <Mic className="w-4 h-4" />
              <span>ورود به استودیو</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 sm:py-12">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-2 text-xs text-neutral-400">
            <li>
              <button
                type="button"
                onClick={onBackToHome}
                className="hover:text-red-400 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>صفحه اصلی</span>
              </button>
            </li>
            <li>/</li>
            <li className="text-neutral-200 font-medium" aria-current="page">
              راهنمای گام‌به‌گام دوبله یوتیوب با هوش مصنوعی
            </li>
          </ol>
        </nav>

        {/* Hero Section of the Guide */}
        <article className="space-y-6">
          <header className="space-y-4 pb-8 border-b border-neutral-800">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-950/60 border border-red-800/60 text-red-300 text-xs font-semibold">
              <BookOpen className="w-3.5 h-3.5 text-red-400" />
              <span>مستندات و آموزش رسمی دوبله یوتیوب</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              راهنمای گام‌به‌گام دوبله ویدیوهای یوتیوب با هوش مصنوعی
            </h1>

            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed max-w-3xl">
              چگونه ویدیوهای یوتیوب فارسی خود را به ۱۹ زبان زنده دنیا (انگلیسی، آلمانی، ترکی، عربی، فرانسوی و...) دوبله کنیم و بدون نیاز به آپلود مجدد ویدیو یا ساخت کانال دوم، بازدید و درآمد ارزی دلاری خود را چند برابر کنیم؟
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-400 pt-2">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>مدت مطالعه: ۵ دقیقه</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-red-400" />
                <span>به‌روزرسانی: سپتامبر ۲۰۲۶</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <Youtube className="w-4 h-4 text-red-500" />
                <span>سازگار با استانداردهای رسمی YouTube Studio</span>
              </div>
            </div>
          </header>

          {/* Quick Summary Box */}
          <div className="bg-gradient-to-r from-red-950/30 via-[#141620] to-red-950/30 border border-red-900/40 rounded-2xl p-5 sm:p-6 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>چرا دوبله چندزبانه یوتیوب یک فرصت طلایی است؟</span>
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              یوتیوب اخیراً قابلیتی تحت عنوان <strong>Multi-Language Audio</strong> معرفی کرده است. به کمک این قابلیت، شما روی همان ویدیوی وایرال‌شده فارسی خود می‌توانید ترک‌های صوتی انگلیسی، اسپانیایی یا آلمانی قرار دهید. کاربر در هر کشوری ویدیو را باز کند، یوتیوب زبان مادری‌اش را پخش می‌کند. این یعنی تمام لایک‌ها، کامنت‌ها و سابسکرایب‌ها روی یک کانال تجمیع می‌شود و نرخ CPM درآمد دلاری شما به شکل چشمگیری افزایش می‌یابد.
            </p>
          </div>

          {/* Table of Contents */}
          <nav className="bg-[#12141c] border border-neutral-800 rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-neutral-200">فهرست گام‌های آموزشی</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  document.getElementById('step-1')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-neutral-400 hover:text-red-400 transition-colors flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-800/60 cursor-pointer text-right"
              >
                <span className="w-5 h-5 rounded-full bg-neutral-800 text-neutral-300 font-bold flex items-center justify-center text-[10px]">۱</span>
                <span>گام اول: جداسازی صدا از ویدیو با نرم‌افزار ادیت و بارگذاری</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  document.getElementById('step-2')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-neutral-400 hover:text-red-400 transition-colors flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-800/60 cursor-pointer text-right"
              >
                <span className="w-5 h-5 rounded-full bg-neutral-800 text-neutral-300 font-bold flex items-center justify-center text-[10px]">۲</span>
                <span>گام دوم: انتخاب زبان مقصد و گوینده هوش مصنوعی</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  document.getElementById('step-3')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-neutral-400 hover:text-red-400 transition-colors flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-800/60 cursor-pointer text-right"
              >
                <span className="w-5 h-5 rounded-full bg-neutral-800 text-neutral-300 font-bold flex items-center justify-center text-[10px]">۳</span>
                <span>گام سوم: بازبینی و ویرایش هوشمند ترجمه</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  document.getElementById('step-4')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-neutral-400 hover:text-red-400 transition-colors flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-800/60 cursor-pointer text-right"
              >
                <span className="w-5 h-5 rounded-full bg-neutral-800 text-neutral-300 font-bold flex items-center justify-center text-[10px]">۴</span>
                <span>گام چهارم: سنتز صوتی و همگام‌سازی زمانی میلی‌ثانیه‌ای</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  document.getElementById('step-5')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-neutral-400 hover:text-red-400 transition-colors flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-800/60 cursor-pointer text-right"
              >
                <span className="w-5 h-5 rounded-full bg-neutral-800 text-neutral-300 font-bold flex items-center justify-center text-[10px]">۵</span>
                <span>گام پنجم: جایگزینی صدای دوبله با صدای اصلی و انتشار در YouTube</span>
              </button>
            </div>
          </nav>

          {/* STEP 1 */}
          <section id="step-1" className="space-y-4 pt-6 scroll-mt-20">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-red-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-red-950/60">
                ۱
              </span>
              <div>
                <span className="text-[11px] font-bold text-red-400">گام اول</span>
                <h2 className="text-xl font-bold text-white">جداسازی صدا از ویدیو با نرم‌افزارهای ادیت و بارگذاری</h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              <strong>توصیه مهم برای شروع:</strong> در گام نخست بهتر است با استفاده از نرم‌افزارهای ویرایش ویدیو (مانند Premiere Pro، DaVinci Resolve، CapCut، Final Cut یا InShot)، ابتدا تِرَک صوتی گفتار (Audio / Vocal) را از فایل ویدیو جدا (Separate / Extract Audio) کرده و آن را به صورت فایل صوتی (فرمت‌های MP3، WAV، M4A یا AAC) ذخیره و در سامانه بارگذاری نمایید. البته سامانه دوبله یوتیوب از آپلود مستقیم فایل‌های ویدیویی ویرایش‌شده نهایی (MP4, MKV, MOV, WebM) نیز پشتیبانی می‌کند، اما جداسازی مستقیم صدا با نرم‌افزار ادیت، بالاترین سرعت پردازش و دقت هوش مصنوعی را به ارمغان می‌آورد.
            </p>

            <div className="bg-[#12141a] border border-neutral-800 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-bold text-amber-400 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>نکات کلیدی برای بهینه‌سازی ورودی:</span>
              </h3>
              <ul className="text-xs text-neutral-400 space-y-1.5 pr-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>جداسازی صدا در نرم‌افزار ادیت:</strong> با قطع صدای موزیک پس‌زمینه و جدا کردن صدای خالص گوینده در نرم‌افزار تدوین، کیفیت ترجمه و همگام‌سازی لب‌خوانی به بالاترین حد ممکن می‌رسد.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>اگر صدای موسیقی پس‌زمینه بسیار بلند است، حتماً تِرَک صدای گفتاری (Vocal) را به صورت مجزا آپلود کنید.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>سامانه به فیلتر خودکار ضد نویز و همسان‌ساز فرکانسی مجهز است تا تنفس و خش‌های اضافی را حذف کند.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>می‌توانید برای تست اولیه، از دکمه «تست با صوت نمونه فارسی» استفاده نمایید.</span>
                </li>
              </ul>
            </div>
          </section>

          {/* STEP 2 */}
          <section id="step-2" className="space-y-4 pt-8 border-t border-neutral-800/80 scroll-mt-20">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-red-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-red-950/60">
                ۲
              </span>
              <div>
                <span className="text-[11px] font-bold text-red-400">گام دوم</span>
                <h2 className="text-xl font-bold text-white">انتخاب زبان مقصد و گوینده هوش مصنوعی</h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              سامانه دوبله یوتیوب در حال حاضر از ۱۹ زبان برتر بین‌المللی پشتیبانی می‌کند. هر زبان دارای ۵ گوینده با لحن و تمپوی احساسی متفاوت است:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="bg-[#12141c] border border-neutral-800 p-3.5 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white">کوره (Kore)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-pink-950/60 text-pink-300 border border-pink-800/60">زنانه</span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">لحن گرم، صمیمی و رسا؛ ایده‌آل برای پادکست، ولاگ روزمره، کتاب‌های صوتی و داستان‌سرایی.</p>
              </div>

              <div className="bg-[#12141c] border border-neutral-800 p-3.5 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white">پاک (Puck)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-950/60 text-blue-300 border border-blue-800/60">مردانه</span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">پرانرژی، جوان و با ریتم بالا؛ بهترین گزینه برای استریمرهای گیمینگ، چالش‌های یوتیوب و ویدیوهای سرگرمی.</p>
              </div>

              <div className="bg-[#12141c] border border-neutral-800 p-3.5 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white">شارون (Charon)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-950/60 text-amber-300 border border-amber-800/60">مردانه</span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">بم، عمیق و پرابهت؛ فوق‌العاده برای مستندهای علمی، تاریخی، بررسی خودرو و اخبار رسمی فناوری.</p>
              </div>

              <div className="bg-[#12141c] border border-neutral-800 p-3.5 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white">فنریر (Fenrir)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-purple-950/60 text-purple-300 border border-purple-800/60">مردانه</span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">مقتدر، قاطع و تحلیل‌گر؛ ویژه ارائه‌های تجاری، تحلیل بازارهای مالی و آموزش‌های برنامه‌نویسی و مهندسی.</p>
              </div>

              <div className="bg-[#12141c] border border-neutral-800 p-3.5 rounded-xl space-y-1.5 sm:col-span-2 lg:col-span-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-white">زفیر (Zephyr)</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-teal-950/60 text-teal-300 border border-teal-800/60">خنثی</span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">آرامش‌بخش، ملایم و متوازن؛ ایده‌آل برای آموزش‌های مراقبه، سبک زندگی، آشپزی و ویدیوهای آرامش شبانه.</p>
              </div>
            </div>

            <p className="text-xs text-neutral-400 leading-relaxed">
              شما می‌توانید در همان بخش، پیش‌نمایش کیفیت صدای تمام ۵ گوینده را در زبان مقصد انتخابی بشنوید تا از هماهنگی جنس صدا با سبک محتوای خود مطمئن شوید.
            </p>
          </section>

          {/* STEP 3 */}
          <section id="step-3" className="space-y-4 pt-8 border-t border-neutral-800/80 scroll-mt-20">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-red-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-red-950/60">
                ۳
              </span>
              <div>
                <span className="text-[11px] font-bold text-red-400">گام سوم</span>
                <h2 className="text-xl font-bold text-white">استخراج متن و راستی‌آزمایی انسانی ترجمه</h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              برخلاف سیستم‌های بسته که بدون اجازه کاربر صدا را تولید می‌کنند، سامانه دوبله یوتیوب مجهز به مرحله «کنترل و تأیید انسانی» است:
            </p>

            <div className="bg-[#12141a] border border-neutral-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <FileCheck2 className="w-4 h-4 text-emerald-400" />
                <span>امکانات ادیتور هوشمند قبل از شروع دوبله:</span>
              </div>
              <ul className="text-xs text-neutral-300 space-y-2 pr-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>اصلاح اسامی خاص:</strong> نام برند، آیدی کانال یا اسامی دوستان و بازی‌ها را در جدول چک کنید.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>ویرایش ترجمه:</strong> اگر تمایل دارید اصطلاح عامیانه‌ای را به شکل خاصی تغییر دهید، مستقیم روی متن کلیک کرده و ادیت کنید.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>مدیریت تگ‌های زمانی:</strong> زمان‌بندی ورود و خروج هر جمله نمایش داده شده و با تأیید نهایی شما وارد مرحله گویندگی می‌شود.</span>
                </li>
              </ul>
            </div>
          </section>

          {/* STEP 4 */}
          <section id="step-4" className="space-y-4 pt-8 border-t border-neutral-800/80 scroll-mt-20">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-red-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-red-950/60">
                ۴
              </span>
              <div>
                <span className="text-[11px] font-bold text-red-400">گام چهارم</span>
                <h2 className="text-xl font-bold text-white">سنتز صوتی و همگام‌سازی زمانی میلی‌ثانیه‌ای (Temporal Alignment)</h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              یکی از چالش‌های بزرگ یوتیوبرها در دوبله، به هم ریختن ریتم تصویر و کلام است. اگر گوینده زبان مقصد سریع‌تر یا کندتر حرف بزند، لب‌خوانی و حرکات ویدیو ناهماهنگ می‌شود.
            </p>

            <div className="bg-[#12141a] border border-neutral-800 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-red-400 flex items-center gap-2">
                <Cpu className="w-4 h-4" />
                <span>معماری پیشرفته زمانی دوبله یوتیوب:</span>
              </h3>
              <p className="text-xs text-neutral-300 leading-relaxed">
                موتور جمینای با تحلیل مدت کلام اصلی فارسی، تمپوی گفتار زبان مقصد را طوری شکل می‌دهد که شروع و پایان هر جمله با فریم‌های متناظر در ویدیو چفت شود. همچنین اتصال به ۶ اسلات همزمان کلیدهای Gemini API تضمین می‌کند که به هیچ عنوان با خطای Rate Limit گوگل مواجه نشوید.
              </p>
            </div>
          </section>

          {/* STEP 5 */}
          <section id="step-5" className="space-y-4 pt-8 border-t border-neutral-800/80 scroll-mt-20">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-red-600 text-white font-black text-sm flex items-center justify-center shadow-md shadow-red-950/60">
                ۵
              </span>
              <div>
                <span className="text-[11px] font-bold text-red-400">گام پنجم (نهایی)</span>
                <h2 className="text-xl font-bold text-white">جایگزینی صدای بدست‌آمده با صدای اصلی و انتشار در YouTube</h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              پس از اتمام فرایند، فایل صوتی دوبله با بیت‌ریت استودیویی ۱۹۲kbps و استاندارد پخش یوتیوب (EBU R128) آماده دانلود است. حالا باید این صدای دوبله را جایگزین صدای اصلی ویدیو کنید. شما دو روش حرفه‌ای در اختیار دارید:
            </p>

            {/* Two Replacement Workflows */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="bg-[#12141c] border border-amber-500/30 p-4 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <SlidersHorizontal className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>روش اول: جایگزینی در نرم‌افزار ادیت ویدیو</span>
                </div>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  فایل صوتی دوبله بدست آمده را وارد پروژه نرم‌افزار تدوین خود (مانند Premiere، DaVinci، CapCut یا InShot) کنید. در تایم‌لاین، صدای اصلی ویدیوی فارسی را قطع (Mute) یا حذف کرده و تِرَک صدای دوبله جدید را دقیقاً در جای آن قرار دهید و فایل ویدیویی زبان مقصد را خروجی (Export) بگیرید.
                </p>
              </div>

              <div className="bg-[#12141c] border border-red-500/30 p-4 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-red-400">
                  <Youtube className="w-4 h-4 text-red-400 shrink-0" />
                  <span>روش دوم: ترک صوتی چندزبانه در YouTube Studio</span>
                </div>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  بدون نیاز به ادیت یا رندر مجدد ویدیو! کافی است فایل صوتی را در بخش Multi-Language Audio پنل یوتیوب به همان ویدیوی وایرال‌شده فارسی خود بیفزایید تا یوتیوب بر اساس زبان هر بیننده در سراسر جهان، صدای دوبله را پخش کند.
                </p>
              </div>
            </div>

            {/* YouTube Studio Steps */}
            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-bold text-neutral-200">مراحل فعال‌سازی ترک صوتی چندزبانه در YouTube Studio:</h3>
              <ol className="bg-[#141622] border border-neutral-800 rounded-2xl p-5 space-y-3 text-xs sm:text-sm text-neutral-300">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center font-bold shrink-0 text-xs">۱</span>
                  <span>وارد پنل <a href="https://studio.youtube.com" target="_blank" rel="noopener noreferrer" className="text-red-400 hover:underline font-bold inline-flex items-center gap-1">YouTube Studio <ExternalLink className="w-3 h-3" /></a> شوید.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center font-bold shrink-0 text-xs">۲</span>
                  <span>از منوی سمت چپ به بخش <strong>Content</strong> رفته و روی ویدیوی مورد نظر کلیک کنید.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center font-bold shrink-0 text-xs">۳</span>
                  <span>از ستون سمت چپ گزینه <strong>Subtitles</strong> را انتخاب کنید.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center font-bold shrink-0 text-xs">۴</span>
                  <span>روی دکمه آبی رنگ <strong>Add Language</strong> کلیک کرده و زبان مورد نظرتان (مثلاً English) را انتخاب فرمایید.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center font-bold shrink-0 text-xs">۵</span>
                  <span>در سطر باز شده، ستون <strong>Audio</strong> را پیدا کرده و روی گزینه <strong>Add</strong> کلیک کنید؛ سپس فایل صوتی دانلود شده از دوبله یوتیوب را بارگذاری نمایید.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center font-bold shrink-0 text-xs">۶</span>
                  <span>روی دکمه <strong>Publish</strong> کلیک کنید. تمام شد! اکنون صدای بدست آمده به ویدیو متصل شده و مخاطبان بین‌المللی آن را خواهند شنید.</span>
                </li>
              </ol>
            </div>
          </section>

          {/* WhatsApp Support Assistance Block */}
          <section aria-labelledby="whatsapp-support-title" className="p-6 sm:p-7 rounded-2xl bg-gradient-to-r from-[#0d2218] via-[#121c17] to-[#12141c] border border-emerald-600/50 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                  <MessageCircle className="w-6 h-6 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <h3 id="whatsapp-support-title" className="text-base font-bold text-white flex items-center gap-2">
                    <span>پشتیبانی و رفع مشکل در واتساپ</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-900/80 text-emerald-300 font-bold border border-emerald-700/80">
                      پاسخگویی و راهنمایی
                    </span>
                  </h3>
                  <p className="text-xs text-neutral-300 leading-relaxed max-w-xl">
                    اگر در هر مرحله از دوبله، دریافت و تنظیم کلیدهای API گوگل یا نحوه بارگذاری فایل صوتی در YouTube Studio مشکلی داشتید، کافیست در واتساپ پیام بدهید تا سریعاً شما را راهنمایی کنیم.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 self-stretch sm:self-center">
                <a
                  href="https://wa.me/989128634908?text=سلام%20درخصوص%20دوبله%20یوتیوب%20در%20سایت%20دوبله%20یوتیوب%20(youtube-dubb.ir)%20راهنمایی%20میخواستم"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/60 transition-transform duration-150 hover:scale-105 cursor-pointer"
                  title="ارسال پیام به شماره ۰۹۱۲۸۶۳۴۹۰۸ در واتساپ"
                >
                  <MessageCircle className="w-4 h-4 fill-white/20" />
                  <span>پیام در واتساپ (۰۹۱۲۸۶۳۴۹۰۸)</span>
                </a>
              </div>
            </div>
          </section>

          {/* Action CTA Banner */}
          <div className="pt-8 border-t border-neutral-800">
            <div className="rounded-2xl bg-gradient-to-r from-red-950/60 via-[#181a24] to-red-950/60 border border-red-900/60 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
              <div className="space-y-2 text-center sm:text-right">
                <h3 className="text-xl sm:text-2xl font-black text-white">
                  آماده‌اید ویدیوی خود را به زبان‌های بین‌المللی دوبله کنید؟
                </h3>
                <p className="text-xs sm:text-sm text-neutral-300 max-w-xl">
                  همین حالا وارد استودیو شوید، فایل صوت یا ویدیو را بارگذاری کرده و در کمتر از چند دقیقه صدای چندزبانه ویدیوی خود را تحویل بگیرید.
                </p>
              </div>

              <button
                type="button"
                onClick={onNavigateToDubbing}
                className="py-3 px-6 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs sm:text-sm flex items-center gap-2.5 shadow-lg shadow-red-950/70 transition-transform duration-200 hover:scale-105 shrink-0 cursor-pointer"
              >
                <Mic className="w-4 h-4 text-white" />
                <span>ورود به استودیو دوبله</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </article>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-800 bg-[#13151c] py-6 pb-24 lg:pb-6 mt-12 text-xs text-neutral-400">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
          <div>
            <p className="font-medium text-neutral-200">
              © {new Date().getFullYear()} <strong>دوبله یوتیوب</strong> (<span dir="ltr">youtube-dubb.ir</span>) — راهنمای جامع دوبله و رشد بین‌المللی کانال‌های یوتیوب.
            </p>
            <p className="text-neutral-500 mt-0.5">
              ترجمه، بازنویسی روان و دوبله صدای فارسی با هوش مصنوعی چندوجهی
            </p>
            <p className="text-neutral-400 mt-1">
              پشتیبانی و رفع اشکال در واتساپ: <a href="https://wa.me/989128634908" target="_blank" rel="noopener noreferrer" className="text-emerald-400 font-bold hover:underline" dir="ltr">09128634908</a> (پیام مستقیم)
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 text-neutral-500 text-xs">
            <button
              type="button"
              onClick={onBackToHome}
              className="text-neutral-400 hover:text-red-400 font-medium transition-colors cursor-pointer"
            >
              صفحه اصلی
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={onNavigateToDubbing}
              className="text-neutral-400 hover:text-red-400 font-medium transition-colors cursor-pointer"
            >
              استودیو دوبله
            </button>
            <span>•</span>
            <span>
              طراحی تخصصی از{' '}
              <a
                href="https://sorena-it.ir"
                target="_blank"
                rel="noopener noreferrer"
                className="text-neutral-400 hover:text-red-400 font-semibold transition-colors duration-200 underline decoration-neutral-700 hover:decoration-red-400 underline-offset-4"
              >
                Sorena-IT
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
