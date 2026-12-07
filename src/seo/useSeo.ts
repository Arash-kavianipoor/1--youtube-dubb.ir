import { useEffect } from 'react';
import { SEO_CONFIG, buildCanonicalUrl } from './config.ts';
import {
  getOrganizationSchema,
  getWebSiteSchema,
  getWebApplicationSchema,
  getProductSchema,
  getHowToSchema,
  getFaqPageSchema,
  getBreadcrumbSchema,
} from './schemas.ts';

export interface SeoPageProps {
  title: string;
  description: string;
  path: string;
  pageType?: 'home' | 'guide' | 'dubbing' | 'dashboard' | 'admin' | 'history' | 'auth' | 'support';
  keywords?: string;
  noIndex?: boolean;
}

const PAGE_KEYWORDS: Record<string, string> = {
  home: 'دوبله یوتیوب, دوبله یوتیوب با هوش مصنوعی, youtube-dubb, youtube-dubb.ir, استودیو دوبله یوتیوب, هوش مصنوعی یوتیوب فارسی, استودیو تخصصی یوتیوبرهای ایرانی, ترجمه - اصلاح - دوبله, ساخت کانال انگلیسی یوتیوب, کسب درآمد دلاری یوتیوب, افزایش بازدید یوتیوب, ترک صوتی چندزبانه یوتیوب, Multi-Language Audio YouTube, ترجمه خودکار ویدیو یوتیوب, تبدیل صدای فارسی به انگلیسی با هوش مصنوعی, سنتز صدای هوش مصنوعی رایگان, اصلاح روان متن ویدیو, زیرنویس خودکار یوتیوب, ابزار یوتیوبرهای موفق',
  dubbing: 'استودیو دوبله یوتیوب, youtube-dubb, دوبله صدا با جمینای, Gemini 3.8 Flash, سنتز صدای فوق‌العاده طبیعی هوش مصنوعی, دوبله صدای فارسی به انگلیسی, هماهنگی زمانی ۱۰۰ درصدی صوت و تصویر, دانلود فایل MP3 دوبله یوتیوب, ساخت فایل SRT زیرنویس همگام, دوبله به ۱۹ زبان زنده دنیا, تبدیل متن به صدای انسان, هوش مصنوعی TTS برای یوتیوب',
  dashboard: 'داشبورد کاربری دوبله یوتیوب, youtube-dubb.ir, پنل کاربری مستقل یوتیوبر, مدیریت اشتراک دوبله یوتیوب, ثبت و پیگیری فاکتور بانکی, کلیدهای API گوگل جمینای, مدیریت اسلات های API جمینای, سرویس ابری هوشمند, تمدید اعتبار یوتیوب',
  admin: 'پنل مدیریت ارشد دوبله یوتیوب, youtube-dubb, داشبورد مدیریت کلیدها و کاربران, مانیتورینگ سرویس ابری و کاربران, تایید اشتراک یوتیوبرها, مانیتورینگ امنیت فایروال و هانی‌پات, بکاپ ابری',
  history: 'آرشیو پروژه‌های دوبله یوتیوب, youtube-dubb.ir, تاریخچه ترجمه های هوش مصنوعی, بازیابی پروژه های یوتیوب, دانلود صوت های قبلی دوبله, سوابق ذخیره شده در فضای ابری',
  guide: 'آموزش گام به گام دوبله ویدیوهای یوتیوب, دوبله یوتیوب, youtube-dubb.ir, نحوه افزودن ترک صوتی چندزبانه در YouTube Studio, راهنمای جامع Multi-Language Audio, نحوه دریافت کلید رایگان Google Gemini API, جذب مخاطب و سابسکرایبر خارجی یوتیوب, افزایش درآمد ارزی کانال یوتیوب',
  auth: 'ثبت نام استودیو دوبله یوتیوب, youtube-dubb, ورود به حساب کاربری یوتیوبر, عضویت در دوبله یوتیوب, ساخت اکانت دوبله هوش مصنوعی, ثبت نام رایگان یوتیوب, سرویس ابری اختصاصی, دریافت اعتبار دوبله, ورود به استودیو هوشمند youtube-dubb.ir',
  support: 'پشتیبانی استودیو دوبله یوتیوب, youtube-dubb.ir, تماس با دوبله یوتیوب, شماره تماس 09128634908, پشتیبانی فنی دوبله یوتیوب, مشاوره کسب درآمد دلاری یوتیوب, راهنمای پایداری هوش مصنوعی, پشتیبانی در واتساپ',
};

export function useSeo({ title, description, path, pageType = 'home', keywords, noIndex }: SeoPageProps) {
  useEffect(() => {
    // 1. Update Title
    document.title = title;

    // 2. Helper to set or create meta tag
    const setMeta = (name: string, content: string, isProperty = false) => {
      const attr = isProperty ? 'property' : 'name';
      let element = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attr, name);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // 3. Set Description & Canonical & Keywords & Robots
    setMeta('description', description);
    const activeKeywords = keywords || PAGE_KEYWORDS[pageType] || PAGE_KEYWORDS.home;
    setMeta('keywords', activeKeywords);
    setMeta('robots', (noIndex || pageType === 'admin') ? 'noindex, nofollow' : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1');
    const canonicalUrl = buildCanonicalUrl(path);

    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    // 4. OpenGraph Tags
    setMeta('og:title', title, true);
    setMeta('og:description', description, true);
    setMeta('og:url', canonicalUrl, true);
    setMeta('og:type', pageType === 'guide' ? 'article' : 'website', true);
    setMeta('og:site_name', SEO_CONFIG.siteName, true);

    // 5. Twitter / X Cards
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', title);
    setMeta('twitter:description', description);
    setMeta('twitter:url', canonicalUrl);

    // 6. JSON-LD Structured Data Injection
    const scriptId = 'youtube-dubb-dynamic-jsonld';
    let scriptTag = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptTag) {
      scriptTag = document.createElement('script');
      scriptTag.id = scriptId;
      scriptTag.type = 'application/ld+json';
      document.head.appendChild(scriptTag);
    }

    const schemas: any[] = [
      getOrganizationSchema(),
      getWebSiteSchema(),
    ];

    if (pageType === 'guide') {
      schemas.push(getHowToSchema());
      schemas.push(
        getBreadcrumbSchema([
          { name: 'صفحه اصلی', url: SEO_CONFIG.siteUrl },
          { name: 'راهنمای گام‌به‌گام دوبله', url: `${SEO_CONFIG.siteUrl}/guide` },
        ])
      );
    } else if (pageType === 'home') {
      schemas.push(getWebApplicationSchema());
      schemas.push(getHowToSchema());
      schemas.push(getFaqPageSchema());
    } else if (pageType === 'dubbing') {
      schemas.push(getWebApplicationSchema());
      schemas.push(getProductSchema());
      schemas.push(getHowToSchema());
      schemas.push(getFaqPageSchema());
      schemas.push(
        getBreadcrumbSchema([
          { name: 'صفحه اصلی', url: SEO_CONFIG.siteUrl },
          { name: 'استودیو دوبله هوشمند یوتیوب', url: `${SEO_CONFIG.siteUrl}/` },
        ])
      );
    } else if (pageType === 'dashboard') {
      schemas.push(
        getBreadcrumbSchema([
          { name: 'صفحه اصلی', url: SEO_CONFIG.siteUrl },
          { name: 'داشبورد کاربری و اشتراک', url: `${SEO_CONFIG.siteUrl}/dashboard` },
        ])
      );
    } else if (pageType === 'history') {
      schemas.push(
        getBreadcrumbSchema([
          { name: 'صفحه اصلی', url: SEO_CONFIG.siteUrl },
          { name: 'آرشیو ترجمه‌ها و پروژه‌ها', url: `${SEO_CONFIG.siteUrl}/history` },
        ])
      );
    } else if (pageType === 'admin') {
      schemas.push(
        getBreadcrumbSchema([
          { name: 'صفحه اصلی', url: SEO_CONFIG.siteUrl },
          { name: 'پنل مدیریت ارشد', url: `${SEO_CONFIG.siteUrl}/admin` },
        ])
      );
    } else if (pageType === 'auth') {
      schemas.push(
        getBreadcrumbSchema([
          { name: 'صفحه اصلی', url: SEO_CONFIG.siteUrl },
          { name: 'ثبت نام و ورود به سامانه', url: `${SEO_CONFIG.siteUrl}/auth` },
        ])
      );
    } else if (pageType === 'support') {
      schemas.push(
        getBreadcrumbSchema([
          { name: 'صفحه اصلی', url: SEO_CONFIG.siteUrl },
          { name: 'پشتیبانی فنی و تماس', url: `${SEO_CONFIG.siteUrl}/support` },
        ])
      );
    }

    scriptTag.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': schemas,
    });
  }, [title, description, path, pageType, keywords]);
}
