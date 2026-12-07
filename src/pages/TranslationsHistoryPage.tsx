import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useSeo } from '../seo/useSeo.ts';
import { SavedTranslationRecord } from '../types/auth.ts';
import {
  FileText,
  Search,
  Trash2,
  Copy,
  Check,
  ArrowRight,
  Home,
  ExternalLink,
  Mic,
  Calendar,
  Layers,
  Sparkles,
  Database,
  Languages,
} from 'lucide-react';

interface TranslationsHistoryPageProps {
  onNavigateHome: () => void;
  onNavigateDubbing: () => void;
  onNavigateUserDashboard?: () => void;
  onSelectProjectForDubbing?: (record: SavedTranslationRecord) => void;
}

export const TranslationsHistoryPage: React.FC<TranslationsHistoryPageProps> = ({
  onNavigateHome,
  onNavigateDubbing,
  onNavigateUserDashboard,
  onSelectProjectForDubbing,
}) => {
  useSeo({
    title: 'آرشیو و تاریخچه پروژه‌های ترجمه و دوبله | دوبله یوتیوب (youtube-dubb.ir)',
    description: 'مشاهده، جستجو و مدیریت پروژه‌های ترجمه و دوبله هوشمند ویدیوهای یوتیوب ذخیره‌شده در پایگاه داده ابری دوبله یوتیوب.',
    path: '/history',
    pageType: 'history',
  });

  const { translations, deleteTranslationFromD1, currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredTranslations = translations.filter((t) => {
    const q = search.toLowerCase();
    const matchesSearch =
      t.title.toLowerCase().includes(q) ||
      t.persianText.toLowerCase().includes(q) ||
      t.translatedText.toLowerCase().includes(q) ||
      t.targetLangName.toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (langFilter !== 'all' && t.targetLangCode !== langFilter) return false;
    return true;
  });

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`آیا از حذف پروژه «${title}» از پایگاه داده ابری مطمئن هستید؟`)) return;
    await deleteTranslationFromD1(id);
  };

  // Get unique languages list
  const availableLanguages: Array<{ code: string; name: string }> = Array.from(
    new Set(translations.map((t) => JSON.stringify({ code: t.targetLangCode, name: t.targetLangName })))
  ).map((str) => JSON.parse(str as string));

  return (
    <div className="min-h-screen bg-[#0c0d10] text-[#e6e8ec] flex flex-col" dir="rtl">
      {/* Top Header */}
      <header className="hidden lg:block border-b border-neutral-800 bg-[#12141a]/95 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onNavigateDubbing}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors flex items-center gap-1.5 text-xs font-bold"
              title="بازگشت به استودیو دوبله"
            >
              <ArrowRight className="w-4 h-4" />
              <span className="hidden sm:inline">استودیو دوبله</span>
            </button>

            <div>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-500/20 border border-blue-500/40 text-blue-300 flex items-center justify-center font-bold">
                  <FileText className="w-4 h-4" />
                </div>
                <h1 className="text-base font-black text-white tracking-tight">
                  آرشیو و تاریخچه پروژه‌ها
                </h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700 font-mono">
                  فضای ابری
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 hidden sm:block">
                مشاهده، جستجو و خروجی پروژه‌های ترجمه و دوبله ذخیره‌شده
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onNavigateUserDashboard && (
              <button
                onClick={onNavigateUserDashboard}
                className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold transition-colors"
              >
                داشبورد حساب
              </button>
            )}
            <button
              onClick={onNavigateHome}
              className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white text-xs transition-colors"
              title="صفحه اصلی"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Search & Filter Bar */}
        <div className="p-4 rounded-2xl border border-neutral-800 bg-[#141620] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-500 absolute right-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در عنوان، متن فارسی یا ترجمه شده..."
              className="w-full pr-10 pl-3 py-2 bg-[#0c0e14] border border-neutral-700 rounded-xl text-xs text-white placeholder:text-neutral-500 focus:outline-hidden focus:border-blue-500"
            />
          </div>

          {availableLanguages.length > 0 && (
            <div className="flex items-center gap-2">
              <Languages className="w-4 h-4 text-neutral-400" />
              <select
                value={langFilter}
                onChange={(e) => setLangFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#0c0e14] border border-neutral-700 text-xs text-neutral-200 focus:outline-hidden focus:border-blue-500 cursor-pointer"
              >
                <option value="all">تمامی زبان‌ها ({translations.length})</option>
                {availableLanguages.map((l: any) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Projects Grid / List */}
        {filteredTranslations.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-400 border border-dashed border-neutral-800 rounded-2xl bg-[#0e1017] space-y-3">
            <FileText className="w-12 h-12 mx-auto text-neutral-600" />
            <p className="text-sm font-bold text-white">پروژه‌ای در آرشیو یافت نشد</p>
            <p className="text-neutral-500">
              {translations.length === 0
                ? 'پروژه‌های ترجمه و دوبله‌ای که در استودیو ذخیره کنید، در این بخش لیست خواهند شد.'
                : 'با عبارت جستجو شده پروژه‌ای مطابقت نداشت.'}
            </p>
            <button
              onClick={onNavigateDubbing}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition-colors cursor-pointer shadow-md inline-block"
            >
              شروع دوبله جدید در استودیو
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredTranslations.map((record) => (
              <div
                key={record.id}
                className="p-5 rounded-2xl border border-neutral-800 bg-[#161824] hover:border-neutral-700 transition-all space-y-3.5 shadow-lg flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  {/* Card Header */}
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white">{record.title}</span>
                      <span className="px-2 py-0.5 rounded-md bg-blue-950/80 border border-blue-800 text-blue-300 text-xs font-bold">
                        {record.targetLangName}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-neutral-500 text-xs">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(record.createdAt).toLocaleDateString('fa-IR')}</span>
                    </div>
                  </div>

                  {/* Persian Source Preview */}
                  <div className="p-3 rounded-xl bg-[#0c0e14] border border-neutral-800/80 space-y-1">
                    <span className="text-[10px] text-neutral-500 block font-bold">متن اصلی فارسی:</span>
                    <p className="text-xs text-neutral-300 line-clamp-2 leading-relaxed">
                      {record.persianText}
                    </p>
                  </div>

                  {/* Translated Target Preview */}
                  <div className="p-3 rounded-xl bg-[#0e1017] border border-blue-900/30 space-y-1">
                    <span className="text-[10px] text-blue-400 block font-bold">ترجمه به {record.targetLangName}:</span>
                    <p className="text-xs text-neutral-200 line-clamp-2 leading-relaxed" dir="auto">
                      {record.translatedText}
                    </p>
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-xs gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopy(`p_${record.id}`, record.persianText)}
                      className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center gap-1 cursor-pointer transition-colors"
                      title="کپی متن فارسی"
                    >
                      {copiedId === `p_${record.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>کپی فارسی</span>
                    </button>

                    <button
                      onClick={() => handleCopy(`t_${record.id}`, record.translatedText)}
                      className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center gap-1 cursor-pointer transition-colors"
                      title="کپی متن ترجمه"
                    >
                      {copiedId === `t_${record.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>کپی ترجمه</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {onSelectProjectForDubbing && (
                      <button
                        onClick={() => {
                          onSelectProjectForDubbing(record);
                          onNavigateDubbing();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>انتقال به استودیو</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleDelete(record.id, record.title)}
                      className="p-1.5 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-rose-950/40 cursor-pointer transition-colors"
                      title="حذف پروژه"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-800 bg-[#13151c] py-6 pb-24 lg:pb-6 text-xs text-neutral-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
          <div>
            <p className="font-medium text-neutral-200">
              © {new Date().getFullYear()} <strong>دوبله یوتیوب</strong> (<span dir="ltr">youtube-dubb.ir</span>) — استودیو دوبله هوشمند یوتیوب.
            </p>
            <p className="text-neutral-500 mt-0.5">
              آرشیو و تاریخچه پروژه‌های ترجمه و دوبله صوتی در پایگاه داده ابری
            </p>
          </div>
          <div className="text-neutral-500 text-xs">
            طراحی از <a href="https://sorena-it.ir" target="_blank" rel="noopener noreferrer" className="text-neutral-400 hover:text-red-400 font-semibold underline underline-offset-4">Sorena-IT</a>
          </div>
        </div>
      </footer>
    </div>
  );
};
