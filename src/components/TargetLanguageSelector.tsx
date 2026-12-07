import React, { useState, useRef, useEffect } from 'react';
import { Globe, Check, ChevronDown, Sparkles, Search } from 'lucide-react';
import { TargetLanguage, SUPPORTED_TARGET_LANGUAGES } from '../types.ts';
import { CountryFlag } from './CountryFlag.tsx';
import { InfoTooltip } from './Tooltip.tsx';
import { BorderBeam } from '@/components/ui/border-beam';

interface TargetLanguageSelectorProps {
  selectedLanguage: TargetLanguage;
  onSelectLanguage: (lang: TargetLanguage) => void;
  disabled?: boolean;
}

export const TargetLanguageSelector: React.FC<TargetLanguageSelectorProps> = ({
  selectedLanguage,
  onSelectLanguage,
  disabled = false,
}) => {
  // Frequently chosen quick-pick languages
  const quickPickCodes = ['en', 'de', 'fr', 'tr', 'ar', 'es', 'ru'];
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectLanguage = (lang: TargetLanguage) => {
    onSelectLanguage(lang);
  };

  const filteredLanguages = SUPPORTED_TARGET_LANGUAGES.filter((l) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      l.nameFa.toLowerCase().includes(q) ||
      l.nameEn.toLowerCase().includes(q) ||
      l.nativeName.toLowerCase().includes(q) ||
      l.code.toLowerCase().includes(q)
    );
  });

  return (
    <div
      id="target-language-card"
      className="relative group bg-[#13151c] border border-neutral-800 rounded-xl p-4 sm:p-5 shadow-xs transition-all duration-200"
      dir="rtl"
    >
      <BorderBeam size="md" colorVariant="colorful" hoverOnly={true} borderRadius={12} />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Title & Info */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0 mt-0.5">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <label
                htmlFor="target-language-dropdown"
                className="text-sm sm:text-base font-bold text-neutral-100 cursor-pointer flex items-center gap-1.5"
              >
                <span>زبان مقصد دوبله</span>
              </label>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-950/80 text-blue-300 border border-blue-800/60 font-mono">
                ۱۹ زبان
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5 flex items-center gap-1.5">
              <span>دوبله به زبان انتخابی با لهجه طبیعی گویشوران بومی</span>
              <InfoTooltip text="متن توسط جمینای به زبان مقصد ترجمه شده و با صدای گوینده انتخابی در آن زبان گویندگی می‌شود." />
            </p>
          </div>
        </div>

        {/* Dropdown Selector */}
        <div className="w-full md:w-80 shrink-0" ref={dropdownRef}>
          <div className="relative">
            {/* Native Select element retained for accessibility, form submission, and exact CSS selector match */}
            <select
              id="target-language-dropdown"
              value={selectedLanguage.code}
              disabled={disabled}
              onChange={(e) => {
                const found = SUPPORTED_TARGET_LANGUAGES.find((l) => l.code === e.target.value);
                if (found) handleSelectLanguage(found);
              }}
              className="w-full appearance-none bg-neutral-900 border border-neutral-700 hover:border-neutral-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg px-3.5 py-2.5 text-xs sm:text-sm font-medium text-neutral-100 pr-11 pl-8 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {SUPPORTED_TARGET_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-neutral-900 text-neutral-100 py-1.5">
                  {lang.nameFa} ({lang.nativeName})
                </option>
              ))}
            </select>

            {/* Visual Flag Image (Right side for RTL) */}
            <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
              <CountryFlag langCode={selectedLanguage.code} size="md" className="shadow-xs" />
            </div>

            {/* Dropdown Trigger Button / Arrow (Left side for RTL) */}
            <button
              type="button"
              id="open-visual-flag-dropdown-btn"
              disabled={disabled}
              onClick={() => setIsOpen(!isOpen)}
              className="absolute inset-y-0 left-0 flex items-center pl-2.5 pr-1.5 text-neutral-400 hover:text-blue-400 transition-colors cursor-pointer"
              title="مشاهده فهرست تصویری پرچم‌ها"
              aria-label="مشاهده فهرست پرچم‌ها"
            >
              <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-400' : ''}`} />
            </button>

            {/* Custom Visual Dropdown with full flag images for all 19 languages */}
            {isOpen && (
              <div
                id="visual-flags-dropdown-menu"
                className="absolute z-50 mt-1.5 w-full bg-[#11131a] border border-neutral-700 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
              >
                {/* Search input */}
                <div className="p-2 border-b border-neutral-800 bg-[#0d0f14]">
                  <div className="relative flex items-center">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute right-2.5 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="جستجوی نام زبان..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-neutral-900 border border-neutral-800 focus:border-blue-500 rounded-md pr-8 pl-2.5 py-1.5 text-xs text-neutral-200 placeholder-neutral-500 outline-none"
                      autoFocus
                    />
                  </div>
                </div>

                {/* List of languages with visual flags */}
                <div className="max-h-64 overflow-y-auto divide-y divide-neutral-800/50 p-1 custom-scrollbar">
                  {filteredLanguages.length === 0 ? (
                    <div className="p-3 text-center text-xs text-neutral-500">
                      هیچ زبانی یافت نشد
                    </div>
                  ) : (
                    filteredLanguages.map((lang) => {
                      const isSelected = lang.code === selectedLanguage.code;
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          id={`lang-option-${lang.code}`}
                          onClick={() => {
                            handleSelectLanguage(lang);
                            setIsOpen(false);
                            setSearchQuery('');
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-right text-xs transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-blue-600/20 text-blue-300 font-semibold border border-blue-500/30'
                              : 'hover:bg-neutral-800/70 text-neutral-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <CountryFlag langCode={lang.code} size="md" className="shadow-2xs" />
                            <span className="font-medium text-[13px]">{lang.nameFa}</span>
                            <span className="text-[11px] text-neutral-400">({lang.nativeName})</span>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Picks for Fast Access with Visual Flags */}
      <div className="mt-3.5 pt-3.5 border-t border-neutral-800/80 flex items-center gap-2 flex-wrap">
        <span className="text-[11px] font-medium text-neutral-400 flex items-center gap-1 shrink-0">
          <Sparkles className="w-3 h-3 text-amber-400" />
          <span>زبان‌های پرکاربرد:</span>
        </span>
        {quickPickCodes.map((code) => {
          const item = SUPPORTED_TARGET_LANGUAGES.find((l) => l.code === code);
          if (!item) return null;
          const isSelected = selectedLanguage.code === code;
          return (
            <button
              key={code}
              type="button"
              id={`quick-lang-btn-${code}`}
              disabled={disabled}
              onClick={() => handleSelectLanguage(item)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs transition-all cursor-pointer ${
                isSelected
                  ? 'bg-blue-600 text-white font-bold shadow-xs border border-blue-500'
                  : 'bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 hover:border-neutral-700'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
              title={`انتخاب زبان ${item.nameFa}`}
            >
              <CountryFlag langCode={item.code} size="sm" />
              <span>{item.nameFa.split(' ')[0]}</span>
              {isSelected && <Check className="w-3 h-3 ml-0.5" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
