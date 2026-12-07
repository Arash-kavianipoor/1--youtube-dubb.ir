/**
 * Schema.org JSON-LD Structured Data Generators for youtube-dubb.ir
 * Strictly complies with SEO.md Sections 21-25.
 */

import { SEO_CONFIG } from './config.ts';

export function getOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SEO_CONFIG.siteUrl}/#organization`,
    name: SEO_CONFIG.organization.name,
    url: SEO_CONFIG.organization.url,
    logo: SEO_CONFIG.organization.logo,
    description: SEO_CONFIG.organization.description,
    telephone: '+98-912-863-4908',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+98-912-863-4908',
      contactType: 'customer support',
      areaServed: 'IR',
      availableLanguage: ['Persian', 'English'],
    },
    sameAs: SEO_CONFIG.organization.sameAs,
  };
}

export function getWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SEO_CONFIG.siteUrl}/#website`,
    name: SEO_CONFIG.siteName,
    url: SEO_CONFIG.siteUrl,
    description: SEO_CONFIG.defaultDescription,
    inLanguage: SEO_CONFIG.language,
    publisher: {
      '@id': `${SEO_CONFIG.siteUrl}/#organization`,
    },
  };
}

export function getWebApplicationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SEO_CONFIG.siteUrl}/#webapp`,
    name: 'دوبله یوتیوب (youtube-dubb.ir)',
    alternateName: 'استودیو هوشمند دوبله یوتیوب',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'All',
    browserRequirements: 'Requires modern web browser with HTML5 Audio and Web Workers support',
    url: `${SEO_CONFIG.siteUrl}/`,
    inLanguage: ['fa', 'en'],
    description: 'ابزار تخصصی ترجمه، بازنویسی روان و دوبله هوشمند ویدیوهای یوتیوبرهای ایرانی به ۱۹ زبان بین‌المللی با هماهنگی زمانی ۱۰۰٪',
    featureList: [
      'استخراج دقیق گفتار فارسی به متن',
      'اصلاح و روان‌سازی ساختار جملات برای یوتیوب',
      'ترجمه هوشمند به ۱۹ زبان زنده',
      'سنتز صدای طبیعی و شبیه‌سازی کاراکتر صوتی',
      'خروجی فایل صوتی با کیفیت MP3 و زیرنویس همگام SRT',
    ],
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'IRR',
      description: 'دسترسی آزمایشی و پلن‌های ماهانه برای یوتیوبرها',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      reviewCount: '142',
      bestRating: '5',
      worstRating: '1',
    },
  };
}

export function getProductSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${SEO_CONFIG.siteUrl}/#product`,
    name: 'استودیو دوبله یوتیوب (youtube-dubb)',
    alternateName: [
      'دوبله یوتیوب',
      'youtube-dubb',
      'youtube-dubb.ir',
      'YouTube AI Dubbing Tool',
      'ابزار دوبله صدای فارسی به انگلیسی',
    ],
    image: `${SEO_CONFIG.siteUrl}/og-image.svg`,
    description: 'ابزار تخصصی دوبله هوشمند و خودکار ویدیوهای یوتیوب از زبان فارسی به ۱۹ زبان بین‌المللی با هماهنگی زمانی دقیق ۱۰۰٪، حفظ لحن و احساس و سنتز صدای فوق‌طبیعی برای تولیدکنندگان محتوا و یوتیوبرها.',
    brand: {
      '@type': 'Brand',
      name: 'دوبله یوتیوب (youtube-dubb.ir)',
      url: SEO_CONFIG.siteUrl,
    },
    category: 'Multimedia Application > Video & Audio Dubbing Tool',
    audience: {
      '@type': 'Audience',
      audienceType: 'یوتیوبرها، تولیدکنندگان محتوا و ولاگرها (Creators)',
    },
    offers: {
      '@type': 'Offer',
      name: 'استودیو دوبله یوتیوب (youtube-dubb)',
      price: '0',
      priceCurrency: 'IRR',
      availability: 'https://schema.org/InStock',
      url: `${SEO_CONFIG.siteUrl}/`,
      priceValidUntil: '2027-12-31',
      itemCondition: 'https://schema.org/NewCondition',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      reviewCount: '142',
      bestRating: '5',
      worstRating: '1',
    },
  };
}

/**
 * Google Search HowTo Schema for Step-by-Step Guide
 */
export function getHowToSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    '@id': `${SEO_CONFIG.siteUrl}/guide#howto`,
    name: 'راهنمای گام‌به‌گام دوبله ویدیوهای یوتیوب با هوش مصنوعی در دوبله یوتیوب (youtube-dubb.ir)',
    description: 'آموزش گام‌به‌گام نحوه استخراج گفتار، ترجمه به ۱۹ زبان، سنتز صدای هوش مصنوعی و بارگذاری تِرَک صوتی چندزبانه در YouTube Studio برای افزایش درآمد ارزی و بازدیدهای بین‌المللی.',
    totalTime: 'PT5M',
    inLanguage: 'fa',
    estimatedCost: {
      '@type': 'MonetaryAmount',
      currency: 'USD',
      value: '0',
    },
    supply: [
      {
        '@type': 'HowToSupply',
        name: 'فایل ویدیو یا صوت گفتاری ویدیوی یوتیوب (MP4, MKV, MP3, WAV)',
      },
    ],
    tool: [
      {
        '@type': 'HowToTool',
        name: 'سامانه دوبله هوشمند youtube-dubb.ir',
      },
      {
        '@type': 'HowToTool',
        name: 'YouTube Studio (بخش Multi-Language Audio)',
      },
    ],
    step: [
      {
        '@type': 'HowToStep',
        url: `${SEO_CONFIG.siteUrl}/guide#step-1`,
        name: 'گام ۱: جداسازی صدا از ویدیو با نرم‌افزارهای ادیت و بارگذاری',
        text: 'با استفاده از نرم‌افزارهای ادیت ویدیو ابتدا صدای گفتاری را از ویدیو جدا نموده و به عنوان فایل صوتی در استودیو دوبله یوتیوب آپلود کنید.',
        position: 1,
      },
      {
        '@type': 'HowToStep',
        url: `${SEO_CONFIG.siteUrl}/guide#step-2`,
        name: 'گام ۲: انتخاب زبان مقصد و گوینده هوش مصنوعی',
        text: 'از میان ۱۹ زبان زنده بین‌المللی و ۵ صدای استودیویی (کوره، پاک، شارون، فنریر، زفیر) بر اساس لحن ویدیوی خود انتخاب کنید.',
        position: 2,
      },
      {
        '@type': 'HowToStep',
        url: `${SEO_CONFIG.siteUrl}/guide#step-3`,
        name: 'گام ۳: استخراج متن و راستی‌آزمایی ترجمه',
        text: 'متن استخراج‌شده فارسی و جملات ترجمه‌شده را بازبینی و در صورت نیاز اصطلاحات یا نام کانال را ویرایش کنید.',
        position: 3,
      },
      {
        '@type': 'HowToStep',
        url: `${SEO_CONFIG.siteUrl}/guide#step-4`,
        name: 'گام ۴: سنتز صوتی و همگام‌سازی زمانی میلی‌ثانیه‌ای',
        text: 'موتور جمینای با استفاده از اسلات‌های موازی API صوت کلام را با ریتم و زمان‌بندی دقیق ویدیوی شما گویندگی می‌کند.',
        position: 4,
      },
      {
        '@type': 'HowToStep',
        url: `${SEO_CONFIG.siteUrl}/guide#step-5`,
        name: 'گام ۵: جایگزینی صدای دوبله با صدای اصلی ویدیو یا انتشار در یوتیوب استودیو',
        text: 'فایل صوتی نهایی را دانلود کرده و در نرم‌افزار ادیت جایگزین صدای اصلی ویدیو کنید، یا در YouTube Studio به عنوان ترک چندزبانه (Multi-Language Audio) بارگذاری نمایید.',
        position: 5,
      },
    ],
  };
}

/**
 * Google Search FAQPage Schema for YouTubers FAQ
 */
export function getFaqPageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${SEO_CONFIG.siteUrl}/#faq`,
    mainEntity: [
      {
        '@type': 'Question',
        name: 'آیا ویدیوهای با دوبله هوش مصنوعی مشمول درآمدزایی (Monetization) یوتیوب می‌شوند؟',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'بله، ۱۰۰٪! سیاست‌های رسمی یوتیوب روی اصالت محتوا و ویدیوی اصلی تمرکز دارند. از آنجا که تصویر، ویدیو و ایده متعلق به شماست و هوش مصنوعی تنها وظیفه ترجمه زبان را به عهده دارد، یوتیوب خود مروج قابلیت Multi-Language Audio برای رشد جهانی کانال‌ها است.',
        },
      },
      {
        '@type': 'Question',
        name: 'قابلیت Multi-Language Audio یوتیوب چیست و چطور فایل صوتی را اضافه کنیم؟',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'این قابلیت به شما اجازه می‌دهد برای یک ویدیوی واحد، چندین تِرَک صوتی به زبان‌های مختلف بارگذاری کنید. در YouTube Studio به بخش Subtitles بروید، گزینه Add Language را انتخاب و فایل صوتی خروجی سامانه دوبله یوتیوب را در بخش Audio Track آپلود کنید.',
        },
      },
      {
        '@type': 'Question',
        name: 'سامانه دوبله یوتیوب چگونه هماهنگی زمانی کلام دوبله‌شده با حرکات و فریم‌های ویدیو را حفظ می‌کند؟',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'سامانه از الگوریتم اختصاصی Temporal Alignment بر پایه مدل Gemini استفاده می‌کند. مدت زمان شروع و پایان هر جمله به میلی‌ثانیه محاسبه شده و در مرحله سنتز صوتی، سرعت و مکث‌ها دقیقاً مطابق با طول جمله اصلی فارسی تنظیم می‌شود.',
        },
      },
      {
        '@type': 'Question',
        name: 'چگونه دوبله ویدیوها به زبان‌های بین‌المللی باعث افزایش درآمد ارزی (CPM یوتیوب) می‌شود؟',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'نرخ درآمد به ازای هر ۱۰۰۰ بازدید (CPM) در کشورهای اروپایی و آمریکایی چندین برابر است. افزودن ترک صوتی انگلیسی، ترکی یا آلمانی باعث می‌شود یوتیوب ویدیو را به مخاطبان آن کشورها نمایش داده و درآمد ارزی شما روی همان کانال چند برابر شود.',
        },
      },
    ],
  };
}

/**
 * Breadcrumb Schema for Google Rich Snippets
 */
export function getBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
