import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  History,
  Trash2,
  Copy,
  Check,
  Search,
  ExternalLink,
  Calendar,
  Languages,
  Clock,
  Sparkles,
  ArrowRight,
  RefreshCw,
  FolderOpen,
  LogOut,
} from 'lucide-react';
import { SavedTranslationRecord } from '../types/auth.ts';

interface TranslationsDashboardProps {
  onBackToApp?: () => void;
  onApplyTranslationToDubbing?: (persianText: string, translatedText: string) => void;
}

export const TranslationsDashboard: React.FC<TranslationsDashboardProps> = ({
  onBackToApp,
  onApplyTranslationToDubbing,
}) => {
  const { currentUser, translations, refreshTranslations, deleteTranslationFromD1, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<SavedTranslationRecord | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshTranslations();
    setIsRefreshing(false);
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('آیا از حذف این ترجمه از تاریخچه ترجمه‌های ابری اطمینان دارید؟')) {
      return;
    }
    setDeletingId(id);
    await deleteTranslationFromD1(id);
    setDeletingId(null);
    if (selectedRecord?.id === id) {
      setSelectedRecord(null);
    }
  };

  const filteredList = translations.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.targetLangName.toLowerCase().includes(q) ||
      item.persianText.toLowerCase().includes(q) ||
      item.translatedText.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6 space-y-6" dir="rtl">
      {/* Top Banner & User Profile */}
      <div className="p-5 rounded-2xl bg-[#13151f] border border-neutral-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-red-950/70 border border-red-800/60 text-red-400 flex items-center justify-center shrink-0 shadow-xs">
            <History className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-neutral-100">
                داشبورد مدیریت ترجمه‌های پیشین
              </h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-800/80 font-mono font-bold">
                فضای ابری
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              متن ترجمه‌های ذخیره‌شده برای حساب کاربری{' '}
              <span className="text-neutral-200 font-semibold" dir="ltr">
                {currentUser?.email}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold cursor-pointer transition-colors"
            title="به‌روزرسانی فهرست ترجمه‌ها"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
            <span>به‌روزرسانی</span>
          </button>

          {onBackToApp && (
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
            >
              <span>بازگشت به دوبله هوشمند</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            id="dashboard-logout-button"
            onClick={() => {
              logout();
              onBackToApp?.();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-900/80 bg-red-950/40 hover:bg-red-900/60 text-red-300 text-xs font-bold transition-colors cursor-pointer shadow-xs"
            title="خروج از حساب کاربری"
          >
            <LogOut className="w-3.5 h-3.5 text-red-400" />
            <span>خروج از حساب</span>
          </button>
        </div>
      </div>

      {/* Search and Count Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-neutral-500 absolute right-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو در عناوین و متون ترجمه‌ها..."
            className="w-full pl-3 pr-9 py-2 bg-[#10121a] border border-neutral-800 rounded-xl text-xs text-neutral-200 placeholder:text-neutral-500 focus:outline-none focus:border-red-500/80 transition-colors"
          />
        </div>
        <div className="text-xs text-neutral-400 flex items-center gap-2">
          <span>تعداد موارد ذخیره‌شده:</span>
          <span className="px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-200 font-mono font-bold">
            {filteredList.length}
          </span>
        </div>
      </div>

      {/* Main Content: List & Details */}
      {filteredList.length === 0 ? (
        <div className="p-12 rounded-2xl border border-dashed border-neutral-800 bg-[#10121a] text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-neutral-800/80 text-neutral-400 flex items-center justify-center mx-auto">
            <FolderOpen className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-neutral-300">ترجمه‌ای یافت نشد</h4>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed">
            {searchQuery
              ? 'هیچ ترجمه‌ای منطبق با جستجوی شما پیدا نشد.'
              : 'هنگام اجرای مراحل ترجمه و دوبله، متن‌ها به صورت خودکار در فضای ابری حساب شما ذخیره می‌شوند.'}
          </p>
          {onBackToApp && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onBackToApp}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <span>شروع ترجمه و دوبله جدید</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: List of items */}
          <div className="lg:col-span-5 space-y-3 max-h-[700px] overflow-y-auto pr-1">
            {filteredList.map((item) => {
              const isSelected = selectedRecord?.id === item.id;
              const dateFormatted = new Date(item.createdAt).toLocaleDateString('fa-IR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              });

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedRecord(item)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer text-right relative ${
                    isSelected
                      ? 'bg-neutral-800/90 border-red-500/70 shadow-md shadow-red-950/20 ring-1 ring-red-500/40'
                      : 'bg-[#12141d] border-neutral-800 hover:border-neutral-700 hover:bg-[#161824]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h4 className="text-xs font-bold text-neutral-100 line-clamp-1">
                      {item.title}
                    </h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-900 border border-neutral-700 text-neutral-300 shrink-0 font-medium">
                      {item.targetLangName}
                    </span>
                  </div>

                  <p className="text-[11px] text-neutral-400 line-clamp-2 leading-relaxed mb-3">
                    {item.persianText || item.translatedText}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-neutral-500 pt-2 border-t border-neutral-800/60">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {dateFormatted}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(item.id, e)}
                      disabled={deletingId === item.id}
                      className="text-neutral-500 hover:text-red-400 p-1 rounded transition-colors cursor-pointer"
                      title="حذف از تاریخچه"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Selected Record Details */}
          <div className="lg:col-span-7">
            {selectedRecord ? (
              <div className="bg-[#12141e] border border-neutral-800 rounded-2xl p-5 space-y-4 shadow-sm sticky top-20">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-neutral-800">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-100">
                      {selectedRecord.title}
                    </h3>
                    <div className="flex items-center gap-2.5 text-[11px] text-neutral-400 mt-1">
                      <span className="flex items-center gap-1">
                        <Languages className="w-3 h-3 text-red-400" />
                        <span>زبان هدف: {selectedRecord.targetLangName} ({selectedRecord.targetLangCode})</span>
                      </span>
                      {selectedRecord.durationSeconds ? (
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3 text-neutral-500" />
                          <span>{selectedRecord.durationSeconds} ثانیه</span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {onApplyTranslationToDubbing && (
                    <button
                      type="button"
                      onClick={() =>
                        onApplyTranslationToDubbing(
                          selectedRecord.persianText,
                          selectedRecord.translatedText
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>لود در استودیو دوبله</span>
                    </button>
                  )}
                </div>

                {/* Persian Original Text Box */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-neutral-300">متن اصلی گفتار (فارسی):</span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(selectedRecord.persianText, `fa-${selectedRecord.id}`)}
                      className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer"
                    >
                      {copiedId === `fa-${selectedRecord.id}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>کپی متن</span>
                    </button>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#0b0c12] border border-neutral-800 text-xs text-neutral-200 leading-relaxed max-h-48 overflow-y-auto select-all">
                    {selectedRecord.persianText || 'متن فارسی ثبت نشده است.'}
                  </div>
                </div>

                {/* Translated Text Box */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-neutral-300">
                      متن ترجمه‌شده به {selectedRecord.targetLangName}:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(selectedRecord.translatedText, `tr-${selectedRecord.id}`)}
                      className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-200 transition-colors cursor-pointer"
                    >
                      {copiedId === `tr-${selectedRecord.id}` ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>کپی ترجمه</span>
                    </button>
                  </div>
                  <div
                    dir={['ar', 'ur', 'fa'].includes(selectedRecord.targetLangCode) ? 'rtl' : 'ltr'}
                    className="p-3.5 rounded-xl bg-[#0b0c12] border border-neutral-800 text-xs text-emerald-400 leading-relaxed max-h-56 overflow-y-auto select-all text-left"
                  >
                    {selectedRecord.translatedText || 'ترجمه ثبت نشده است.'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[300px] flex items-center justify-center p-8 rounded-2xl border border-dashed border-neutral-800/80 bg-[#10121a] text-center text-xs text-neutral-500">
                یک ترجمه را از لیست سمت راست انتخاب کنید تا جزئیات متنی آن نمایش داده شود.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
