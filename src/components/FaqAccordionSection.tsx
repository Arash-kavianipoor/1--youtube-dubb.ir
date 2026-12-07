import React, { useState, useMemo } from 'react';
import {
  ChevronDown,
  Search,
  HelpCircle,
  Sparkles,
  ShieldCheck,
  Zap,
  Youtube,
  DollarSign,
  Copy,
  Check,
  SlidersHorizontal,
} from 'lucide-react';

interface FaqItem {
  id: string;
  category: 'monetization' | 'youtube_feature' | 'technical' | 'api_security' | 'quality';
  categoryLabel: string;
  question: string;
  answer: string;
  highlight?: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'monetization',
    categoryLabel: 'درآمدزایی و قوانین یوتیوب',
    question: 'آیا ویدیوهای با دوبله هوش مصنوعی مشمول درآمدزایی (Monetization) یوتیوب می‌شوند؟',
    answer:
      'بله، ۱۰۰٪! سیاست‌های رسمی یوتیوب (YouTube Content & Monetization Policies) روی محتوای باارزش و اصیل تمرکز دارند. از آنجا که تصویر، ویدیو، ایده و ساختار متعلق به خود شماست و هوش مصنوعی تنها وظیفه ترجمه زبان و اجرای گویندگی را به عهده دارد، نه تنها هیچ تداخلی با مانیتایز ندارد، بلکه یوتیوب به‌صورت رسمی قابلیت Multi-Language Audio را برای کمک به رشد جهانی کانال‌ها عرضه کرده است.',
    highlight: 'قابلیت رسمی یوتیوب بدون ریسک کپی‌رایت یا ابطال مانیتایزیشن',
  },
  {
    id: 'faq-2',
    category: 'youtube_feature',
    categoryLabel: 'قابلیت چندزبانه یوتیوب',
    question: 'قابلیت Multi-Language Audio یوتیوب چیست و چطور فایل صوتی را اضافه کنیم؟',
    answer:
      'این قابلیت نوین یوتیوب به شما اجازه می‌دهد برای یک ویدیوی واحد، چندین تِرَک صوتی به زبان‌های مختلف (انگلیسی، ترکی، اسپانیایی و...) آپلود کنید. مخاطب با توجه به زبان مرورگر یا اپلیکیشن یوتیوب خود، ویدیو را به زبان مادری خود می‌شنود. برای افزودن: وارد YouTube Studio شوید، ویدیوی مورد نظر را باز کنید، از منوی سمت راست گزینه Subtitles را بزنید، روی Add Language کلیک کنید و فایل صوتی خروجی سامانه دوبله یوتیوب را در بخش Audio Track بارگذاری نمایید.',
    highlight: 'نیازی به ساخت چند کانال مجزا یا آپلود مجدد ویدیو نیست!',
  },
  {
    id: 'faq-3',
    category: 'technical',
    categoryLabel: 'هماهنگی و سینک زمانی',
    question: 'سامانه دوبله یوتیوب چگونه هماهنگی زمانی کلام دوبله‌شده با حرکات و فریم‌های ویدیو را حفظ می‌کند؟',
    answer:
      'سامانه از الگوریتم اختصاصی Temporal Alignment بر پایه مدل Gemini استفاده می‌کند. هنگام استخراج و ترجمه، مدت زمان شروع و پایان هر جمله به میلی‌ثانیه محاسبه می‌شود. سپس در مرحله سنتز صوتی (TTS)، سرعت و مکث‌های گوینده هوش مصنوعی دقیقاً مطابق با طول جمله اصلی فارسی تنظیم و فشرده‌سازی/گسترش ریتمیک داده می‌شود تا هیچ‌گونه تأخیر، جلوافتادگی یا قطع ناگهانی رخ ندهد.',
    highlight: 'تطابق میلی‌ثانیه‌ای فریم به فریم با ویدیو',
  },
  {
    id: 'faq-4',
    category: 'quality',
    categoryLabel: 'کیفیت و شخصیت صداها',
    question: 'آیا تنوع گویندگان با سبک‌های مختلف محتوا (گیمینگ، ولاگ، مستند، آموزش) هماهنگ است؟',
    answer:
      'بله! سامانه دوبله یوتیوب دارای ۵ پروفایل صوتی با هویت‌های مجزا است: «کوره» (زنانه، بسیار گرم و صمیمی مناسب آموزش و داستان‌سرایی)، «پاک» (مردانه، جوان و پرانرژی مناسب ولاگ و گیمینگ)، «شارون» (مردانه، بم، سنگین و فاخر مناسب مستند و نریشن تاریخی)، «فنریر» (مردانه، مقتدر و قاطع مناسب جلسات و تحلیل‌های کاری)، و «زفیر» (خنثی، نرم و آرامش‌بخش مناسب ولاگ‌های لایف‌استایل و مدیتیشن).',
    highlight: '۵ پروفایل صدابازیگری منحصربه‌فرد با امکان پیش‌شنوایی فوری',
  },
  {
    id: 'faq-5',
    category: 'api_security',
    categoryLabel: 'کلیدهای API و امنیت',
    question: 'نقش ۶ کلید API در سامانه چیست و آیا اطلاعات و کلیدهای شخصی من امن هستند؟',
    answer:
      'سامانه دوبله یوتیوب برای جلوگیری از محدودیت ترافیک (Rate Limits) گوگل و انجام بدون وقفه فرایند دوبله، از معماری توزیع بار با ۶ اسلات مجزای Gemini API استفاده می‌کند (اسلات‌های ۱ تا ۳ برای استخراج متن و ترجمه، و اسلات‌های ۴ تا ۶ برای سنتز صوتی). کلیدها به‌صورت امن تنها در مرورگر خود شما (Local Storage) نگهداری می‌شوند و هرگز به هیچ سرور واسطی ارسال نمی‌گردند.',
    highlight: 'امنیت ۱۰۰٪ کلاینت‌ساید بدون ارسال به سرورهای واسط',
  },
  {
    id: 'faq-6',
    category: 'quality',
    categoryLabel: 'کیفیت خروجی و صدا',
    question: 'کیفیت و استانداردهای فایل‌های صوتی خروجی در چه سطحی است؟',
    answer:
      'تمامی صداهای خروجی با بیت‌ریت ۱۹۲ کیلوبیت بر ثانیه (MP3 با کیفیت استودیویی) ذخیره می‌شوند. علاوه بر آن، فیلترهای استاندارد آکوستیک شامل حذف کامل DC Offset، فید ورودی آرام (0.08s) برای جلوگیری از صدای تق اولیه، فید خروجی طبیعی (0.15s) برای جلوگیری از قطع نابهنگام کلام، و نرمال‌سازی حجم صدا با استاندارد جهانی EBU R128 (loudnorm) روی صوت اعمال می‌گردد.',
    highlight: 'تنظیم استاندارد بلندی صدا EBU R128 ویژه پلتفرم یوتیوب',
  },
  {
    id: 'faq-7',
    category: 'technical',
    categoryLabel: 'کنترل و ویرایش متن',
    question: 'آیا قبل از مصرف حجم و دوبله صوتی، می‌توانم ترجمه متن‌ها را ویرایش و تصحیح کنم؟',
    answer:
      'دقیقاً! یکی از مزیت‌های کلیدی سامانه دوبله یوتیوب در مقایسه با ابزارهای خودکار ناقص، «مرحله راستی‌آزمایی انسانی» است. پس از استخراج متن فارسی و ترجمه به زبان مقصد، جدول خط به خط جملات در اختیار شما قرار می‌گیرد تا نام کانال، شوخی‌های خاص، اصطلاحات زبان مبدا یا ترجمه‌های دلخواه را به راحتی ویرایش کنید و پس از تأیید شما، دستور گویندگی صادر شود.',
    highlight: 'امکان بازبینی و ویرایش نامحدود جملات قبل از تولید صوت نهایی',
  },
  {
    id: 'faq-8',
    category: 'monetization',
    categoryLabel: 'درآمد ارزی',
    question: 'چگونه دوبله ویدیوها به زبان‌های بین‌المللی باعث افزایش درآمد ارزی (CPM یوتیوب) می‌شود؟',
    answer:
      'نرخ درآمد به ازای هر ۱۰۰۰ بازدید (CPM) در کشورهای اروپایی، آمریکایی یا منطقه خلیج فارس چندین برابر بازدیدهای فارسی‌زبان است. وقتی ویدیوی شما مجهز به ترک صوتی انگلیسی، آلمانی یا عربی باشد، یوتیوب آن را به کاربران پردرآمد آن کشورها پیشنهاد می‌دهد و شما روی همان کانال فعلی خود، بدون نیاز به زبان‌دانی یا تولید محتوای جدید، درآمد ارزی دلاری یا یورویی بالاتری ثبت می‌کنید.',
    highlight: 'جهش چشمگیر CPM و دستیابی به مخاطبان بین‌المللی پردرآمد',
  },
];

const CATEGORIES = [
  { id: 'all', label: 'همه پرسش‌ها' },
  { id: 'monetization', label: 'درآمدزایی و قوانین' },
  { id: 'youtube_feature', label: 'قابلیت چندزبانه یوتیوب' },
  { id: 'technical', label: 'هماهنگی زمانی و ادیت' },
  { id: 'quality', label: 'کیفیت و تنوع صداها' },
  { id: 'api_security', label: 'کلیدهای API و امنیت' },
];

export function FaqAccordionSection() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [openIds, setOpenIds] = useState<Set<string>>(new Set(['faq-1', 'faq-2']));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Toggle single accordion item
  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Expand all or Collapse all
  const toggleAll = () => {
    if (openIds.size === filteredFaqs.length && filteredFaqs.length > 0) {
      setOpenIds(new Set());
    } else {
      setOpenIds(new Set(filteredFaqs.map((f) => f.id)));
    }
  };

  const handleCopyAnswer = (text: string, id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  // Filter FAQs based on search and category
  const filteredFaqs = useMemo(() => {
    return FAQ_ITEMS.filter((item) => {
      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        (item.highlight && item.highlight.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <section id="faq-section" className="w-full py-12 scroll-mt-20">
      {/* Section Header */}
      <div className="text-center space-y-3 mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/60 border border-red-800/60 text-red-300 text-xs font-semibold">
          <HelpCircle className="w-3.5 h-3.5 text-red-400" />
          <span>پاسخ به سوالات پرتکرار شما</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          سوالات متداول یوتیوبرها: <span className="text-red-500">پاسخ‌های شفاف و کاربردی</span>
        </h2>
        <p className="text-xs sm:text-sm text-neutral-400 max-w-2xl mx-auto leading-relaxed">
          تمام نکات مربوط به درآمدزایی، کپی‌رایت، قابلیت تِرَک صوتی چندزبانه یوتیوب و تنظیمات استودیوی دوبله را در این بخش بخوانید.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#12141c] border border-neutral-800 rounded-2xl p-4 sm:p-5 mb-6 space-y-4 shadow-md">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative w-full sm:max-w-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در سوالات و پاسخ‌ها (مثلاً مانیتایز، سینک، کلید API...)"
              className="w-full bg-[#181a24] border border-neutral-700/80 rounded-xl py-2.5 pr-10 pl-4 text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-red-500/80 transition-colors"
            />
            <Search className="w-4 h-4 text-neutral-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white text-xs px-1"
              >
                پاک کردن
              </button>
            )}
          </div>

          {/* Toggle All Button */}
          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 transition-colors shrink-0 cursor-pointer"
          >
            {openIds.size === filteredFaqs.length && filteredFaqs.length > 0
              ? 'بستن همه'
              : 'باز کردن همه'}
          </button>
        </div>

        {/* Categories Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-red-600 text-white font-bold shadow-xs'
                    : 'bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Accordion Items List */}
      {filteredFaqs.length === 0 ? (
        <div className="bg-[#12141c] border border-neutral-800 rounded-2xl p-8 text-center space-y-3">
          <HelpCircle className="w-8 h-8 text-neutral-500 mx-auto" />
          <h4 className="text-sm font-bold text-neutral-300">
            سوالی با عبارت «{searchQuery}» پیدا نشد!
          </h4>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            می‌توانید کلمه دیگری جستجو کنید یا دسته‌بندی دیگری را برای یافتن پاسخ خود انتخاب فرمایید.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            className="text-xs text-red-400 hover:text-red-300 underline underline-offset-4 cursor-pointer"
          >
            نمایش همه سوالات
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFaqs.map((faq) => {
            const isOpen = openIds.has(faq.id);
            return (
              <div
                key={faq.id}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isOpen
                    ? 'bg-[#151722] border-red-900/60 shadow-lg shadow-black/30'
                    : 'bg-[#11131a] border-neutral-800/90 hover:border-neutral-700/80 hover:bg-[#13151e]'
                }`}
              >
                {/* Accordion Trigger */}
                <button
                  type="button"
                  onClick={() => toggleItem(faq.id)}
                  aria-expanded={isOpen}
                  className="w-full p-4 sm:p-5 text-right flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                        isOpen ? 'bg-red-500 animate-pulse' : 'bg-neutral-600'
                      }`}
                    />
                    <div className="space-y-1">
                      <span className="text-[10px] text-neutral-400 block font-medium">
                        {faq.categoryLabel}
                      </span>
                      <h3
                        className={`text-xs sm:text-sm font-bold transition-colors ${
                          isOpen ? 'text-white' : 'text-neutral-200 group-hover:text-white'
                        }`}
                      >
                        {faq.question}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className={`w-7 h-7 rounded-lg border border-neutral-700/60 flex items-center justify-center transition-transform duration-200 ${
                        isOpen
                          ? 'rotate-180 bg-red-950/80 text-red-400 border-red-800/80'
                          : 'bg-neutral-800/80 text-neutral-400'
                      }`}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </div>
                  </div>
                </button>

                {/* Accordion Content */}
                {isOpen && (
                  <div className="px-4 pb-5 sm:px-5 sm:pb-6 pt-1 border-t border-neutral-800/60 text-right space-y-3 animate-in fade-in duration-200">
                    {faq.highlight && (
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-emerald-950/50 border border-emerald-800/50 text-emerald-300 text-[11px] font-semibold">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>{faq.highlight}</span>
                      </div>
                    )}

                    <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                      {faq.answer}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-neutral-800/40 text-[11px] text-neutral-400">
                      <span>آیا این پاسخ برای شما مفید بود؟</span>
                      <button
                        type="button"
                        onClick={(e) => handleCopyAnswer(faq.answer, faq.id, e)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-800/70 hover:bg-neutral-800 border border-neutral-700/60 text-neutral-300 hover:text-white transition-colors cursor-pointer"
                        title="کپی متن پاسخ"
                      >
                        {copiedId === faq.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400 font-bold">کپی شد</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-neutral-400" />
                            <span>کپی پاسخ</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
