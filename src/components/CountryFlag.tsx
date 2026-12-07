import React, { useState } from 'react';

// ISO 3166-1 alpha-2 mapping for our 19 supported languages
export const LANGUAGE_COUNTRY_CODE_MAP: Record<string, { code: string; label: string }> = {
  en: { code: 'gb', label: 'بریتانیا' },
  de: { code: 'de', label: 'آلمان' },
  fr: { code: 'fr', label: 'فرانسه' },
  es: { code: 'es', label: 'اسپانیا' },
  tr: { code: 'tr', label: 'ترکیه' },
  ar: { code: 'sa', label: 'عربستان' },
  it: { code: 'it', label: 'ایتالیا' },
  ru: { code: 'ru', label: 'روسیه' },
  zh: { code: 'cn', label: 'چین' },
  ja: { code: 'jp', label: 'ژاپن' },
  ko: { code: 'kr', label: 'کره جنوبی' },
  hi: { code: 'in', label: 'هند' },
  pt: { code: 'pt', label: 'پرتغال' },
  nl: { code: 'nl', label: 'هلند' },
  sv: { code: 'se', label: 'سوئد' },
  pl: { code: 'pl', label: 'لهستان' },
  id: { code: 'id', label: 'اندونزی' },
  ur: { code: 'pk', label: 'پاکستان' },
  fa: { code: 'ir', label: 'ایران' },
};

interface CountryFlagProps {
  langCode: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const CountryFlag: React.FC<CountryFlagProps> = ({
  langCode,
  className = '',
  size = 'md',
}) => {
  const [hasError, setHasError] = useState(false);
  const info = LANGUAGE_COUNTRY_CODE_MAP[langCode.toLowerCase()] || { code: 'un', label: langCode };
  const countryCode = info.code;

  const sizeClasses = {
    sm: 'w-4 h-3',
    md: 'w-5 h-3.5',
    lg: 'w-6 h-4',
  }[size];

  if (hasError) {
    // Elegant visual fallback pill with country abbreviation
    return (
      <span
        aria-label={info.label}
        className={`inline-flex items-center justify-center font-mono font-bold text-[9px] bg-neutral-800 text-neutral-200 border border-neutral-700 rounded-[3px] uppercase tracking-wider shrink-0 select-none ${sizeClasses} ${className}`}
      >
        {countryCode}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden rounded-[3px] border border-neutral-700/60 shadow-2xs bg-neutral-800/40 select-none ${sizeClasses} ${className}`}
      title={info.label}
    >
      <img
        src={`https://flagcdn.com/w40/${countryCode}.png`}
        srcSet={`https://flagcdn.com/w80/${countryCode}.png 2x`}
        alt={info.label}
        width={size === 'lg' ? 24 : size === 'md' ? 20 : 16}
        height={size === 'lg' ? 16 : size === 'md' ? 14 : 12}
        className="w-full h-full object-cover"
        loading="lazy"
        referrerPolicy="no-referrer"
        crossOrigin="anonymous"
        onError={() => setHasError(true)}
      />
    </span>
  );
};
