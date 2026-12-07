import React, { useState } from 'react';
import { useSeo } from '../seo/useSeo.ts';
import {
  PhoneCall,
  MessageCircle,
  Mail,
  ShieldCheck,
  Sparkles,
  Layers,
  FileAudio,
  CheckCircle2,
  Clock,
  ExternalLink,
  Home,
  BookOpen,
  ArrowRight,
  Copy,
  Check,
  Cpu,
  Zap,
} from 'lucide-react';

interface SupportPageProps {
  onNavigateHome: () => void;
  onNavigateGuide: () => void;
  onNavigateAuth: () => void;
  onNavigateDashboard: () => void;
  onNavigateHistory: () => void;
}

export const SupportPage: React.FC<SupportPageProps> = ({
  onNavigateHome,
  onNavigateGuide,
  onNavigateAuth,
  onNavigateDashboard,
  onNavigateHistory,
}) => {
  useSeo({
    title: 'پشتیبانی فنی و تماس با استودیو دوبله یوتیوب (۰۹۱۲۸۶۳۴۹۰۸) • youtube-dubb.ir',
    description:
      'ارتباط با واحد پشتیبانی فنی استودیو هوشمند دوبله یوتیوب (youtube-dubb.ir) با شماره تماس 09128634908. راهنمای پایداری دوبله، مشاوره تخصصی کسب درآمد دلاری یوتیوب و مانیتورینگ سیستم.',
    path: '/support',
    pageType: 'support',
  });

  const [copiedPhone, setCopiedPhone] = useState(false);

  const handleCopyPhone = () => {
    navigator.clipboard.writeText('09128634908');
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col font-sans" dir="rtl">
      {/* Top Header */}
      <header className="border-b border-neutral-800 bg-[#12141a]/95 sticky top-0 z-30 shadow-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateHome}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              title="بازگشت به استودیو دوبله"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">استودیو دوبله</span>
            </button>
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg font-black text-white tracking-tight">دوبله یوتیوب</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-950/70 text-amber-400 border border-amber-800/70 font-bold" dir="ltr">
                youtube-dubb.ir
              </span>
            </div>
          </div>

          <a
            href="tel:09128634908"
            className="text-xs text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1.5 bg-amber-950/60 px-3 py-1.5 rounded-lg border border-amber-800/60 transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span dir="ltr">09128634908</span>
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 pb-32 lg:pb-12 space-y-8">
        {/* Hero Contact Card */}
        <section className="bg-gradient-to-br from-[#181a24] to-[#12141c] border border-neutral-800 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
          <div className="max-w-2xl relative z-10 space-y-4">
            <span className="text-xs font-bold text-amber-400 bg-amber-950/70 border border-amber-800/70 px-3 py-1 rounded-full">
              پاسخگویی مستقیم و مشاوره تخصصی
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug">
              مرکز پشتیبانی فنی و تماس استودیو دوبله یوتیوب
            </h1>
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
              اگر در خصوص دوبله ویدیوها، دریافت کلید API گوگل جمینای، خرید اشتراک یا نحوه بارگذاری تِرَک صوتی در YouTube Studio نیاز به راهنمایی دارید، ما در کنار شما هستیم.
            </p>

            {/* Direct Phone Number Hero Box */}
            <div className="pt-2">
              <div className="p-4 sm:p-5 rounded-2xl bg-[#0c0d10]/80 border border-neutral-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                    <PhoneCall className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <div className="text-xs text-neutral-400">شماره مستقیم پشتیبانی و تماس:</div>
                    <div className="text-xl sm:text-2xl font-black text-white font-mono tracking-wider mt-0.5" dir="ltr">
                      09128634908
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <a
                    href="tel:09128634908"
                    className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-amber-950/50 cursor-pointer"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>تماس تلفنی</span>
                  </a>

                  <a
                    href="https://wa.me/989128634908"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-950/50 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>پیام در واتساپ</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    className="py-2.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="کپی شماره تلفن"
                  >
                    {copiedPhone ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedPhone ? 'کپی شد' : 'کپی'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Technical Stability Guidelines Section */}
        <section className="bg-[#12141c] border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between flex-wrap gap-2 pb-4 border-b border-neutral-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black text-white">
                  توصیه‌های مهم پایداری برای بالاترین کیفیت دوبله
                </h2>
                <p className="text-xs text-neutral-400">
                  رعایت این نکات باعث عدم بروز خطا و حفظ کیفیت در پردازش ویدیوها می‌شود
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-neutral-900/80 border border-neutral-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <Cpu className="w-4 h-4 text-amber-400" />
                <span>۱. تنظیم ۶ کلید API با سیستم انتقال خودکار (Failover)</span>
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed">
                سامانه دوبله یوتیوب قابلیت تعریف ۶ کلید اختصاصی گوگل جمینای را دارد. در صورت اتمام سهمیه درخواستی یک کلید، سیستم بلافاصله و بدون وقفه به کلید بعدی منتقل می‌شود.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-neutral-900/80 border border-neutral-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>۲. هماهنگی زمانی ۱۰۰٪ صوت و تصویر</span>
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed">
                ترجمه و دوبله توسط مدل‌های هوش مصنوعی طوری بازنویسی و زمان‌بندی می‌شوند که طول جملات انگلیسی یا زبان هدف دقیقاً با گفتار اصلی فارسی در ویدیو همگام باشد.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-neutral-900/80 border border-neutral-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>۳. تقطیع ویدیوهای طولانی (Chunking)</span>
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed">
                برای ویدیوهای بالای ۱۰ دقیقه، پیشنهاد می‌شود ویدیو در بازه‌های ۵ تا ۸ دقیقه‌ای خروجی گرفته شود تا بازبینی متن دقیق‌تر و دانلود فایل صوتی سریع‌تر انجام پذیرد.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-neutral-900/80 border border-neutral-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>۴. استفاده از اینترنت و فیلترشکن با IP ثابت</span>
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed">
                به منظور جلوگیری از اختلال در برقراری ارتباط با سرورهای گوگل و سنتز صدا، از اتصال پایدار و بدون قطعی در حین تولید صدا استفاده نمایید.
              </p>
            </div>
          </div>
        </section>

        {/* Quick Navigation Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={onNavigateHome}
            className="p-4 rounded-2xl bg-[#12141c] hover:bg-[#181a24] border border-neutral-800 text-right space-y-1 transition-all cursor-pointer group"
          >
            <div className="text-xs font-bold text-white group-hover:text-red-400 transition-colors flex items-center justify-between">
              <span>استودیو دوبله</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </div>
            <div className="text-[11px] text-neutral-400">ورود به محیط تولید و دوبله صدا</div>
          </button>

          <button
            type="button"
            onClick={onNavigateGuide}
            className="p-4 rounded-2xl bg-[#12141c] hover:bg-[#181a24] border border-neutral-800 text-right space-y-1 transition-all cursor-pointer group"
          >
            <div className="text-xs font-bold text-white group-hover:text-red-400 transition-colors flex items-center justify-between">
              <span>راهنمای گام‌به‌گام</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </div>
            <div className="text-[11px] text-neutral-400">آموزش بارگذاری ترک صوتی در یوتیوب</div>
          </button>

          <button
            type="button"
            onClick={onNavigateAuth}
            className="p-4 rounded-2xl bg-[#12141c] hover:bg-[#181a24] border border-neutral-800 text-right space-y-1 transition-all cursor-pointer group"
          >
            <div className="text-xs font-bold text-white group-hover:text-red-400 transition-colors flex items-center justify-between">
              <span>ثبت‌نام و ورود</span>
              <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            </div>
            <div className="text-[11px] text-neutral-400">مدیریت اعتبار و اشتراک کاربری</div>
          </button>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-800 bg-[#13151c] py-6 pb-24 lg:pb-6 text-xs text-neutral-400">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
          <div>
            <p className="font-medium text-neutral-200">
              © {new Date().getFullYear()} <strong>دوبله یوتیوب</strong> (<span dir="ltr">youtube-dubb.ir</span>) — استودیو دوبله صدای فارسی به زبان‌های بین‌المللی.
            </p>
            <p className="text-neutral-500 mt-0.5">
              پشتیبانی و ارتباط مستقیم: <a href="tel:09128634908" className="text-neutral-300 font-bold hover:text-amber-400">۰۹۱۲۸۶۳۴۹۰۸</a>
            </p>
          </div>
          <div className="text-neutral-500 text-xs">
            طراحی و توسعه تخصصی از{' '}
            <a
              href="https://sorena-it.ir"
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-400 hover:text-red-400 font-semibold underline underline-offset-4"
            >
              Sorena-IT
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
