/**
 * youtube-dubb.ir — Centralized Production SEO Configuration
 * Strictly adheres to specifications defined in SEO.md & CLOUDFLARE_PAGES_PLAYBOOK.md
 */

export interface SeoConfig {
  siteName: string;
  siteUrl: string;
  defaultTitle: string;
  defaultDescription: string;
  defaultImage: string;
  locale: string;
  language: string;
  themeColor: string;
  twitterCard: 'summary' | 'summary_large_image';
  organization: {
    name: string;
    url: string;
    logo: string;
    description: string;
    foundingDate: string;
    telephone?: string;
    supportPhone?: string;
    sameAs: string[];
  };
  sitemapUrl: string;
  robotsUrl: string;
  routes: Array<{
    path: string;
    title: string;
    description: string;
    indexable: boolean;
    sitemap: boolean;
    changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
    priority?: number;
  }>;
}

export const SEO_CONFIG: SeoConfig = {
  siteName: 'دوبله یوتیوب | youtube-dubb.ir',
  siteUrl: 'https://youtube-dubb.ir',
  defaultTitle: 'دوبله یوتیوب | استودیو دوبله هوشمند ویدیو با هوش مصنوعی (فارسی به ۱۹ زبان) • youtube-dubb.ir',
  defaultDescription: 'سامانه تخصصی دوبله یوتیوب (youtube-dubb.ir): استخراج گفتار، ترجمه به ۱۹ زبان و سنتز صدای طبیعی با هماهنگی زمانی دقیق ۱۰۰٪ برای افزایش بازدید و درآمد ارزی یوتیوبرها.',
  defaultImage: 'https://youtube-dubb.ir/og-image.svg',
  locale: 'fa_IR',
  language: 'fa',
  themeColor: '#0c0d10',
  twitterCard: 'summary_large_image',
  organization: {
    name: 'دوبله یوتیوب (youtube-dubb.ir)',
    url: 'https://youtube-dubb.ir',
    logo: 'https://youtube-dubb.ir/logo.svg',
    description: 'استودیو تخصصی دوبله یوتیوب و ابزارهای هوش مصنوعی تولید محتوا برای یوتیوبرهای ایرانی',
    foundingDate: '2025',
    telephone: '+98-912-863-4908',
    supportPhone: '09128634908',
    sameAs: [
      'https://youtube.com/@youtube-dubb',
      'https://t.me/niaz3_ir',
    ],
  },
  sitemapUrl: 'https://youtube-dubb.ir/sitemap.xml',
  robotsUrl: 'https://youtube-dubb.ir/robots.txt',
  routes: [
    {
      path: '/',
      title: 'دوبله یوتیوب | استودیو دوبله هوشمند ویدیو با هوش مصنوعی (فارسی به ۱۹ زبان) • youtube-dubb.ir',
      description: 'سامانه هوشمند دوبله یوتیوب (youtube-dubb.ir): استخراج گفتار فارسی، ترجمه به ۱۹ زبان و سنتز صدای طبیعی با هماهنگی زمانی دقیق ۱۰۰٪ برای کسب درآمد ارزی یوتیوبرها.',
      indexable: true,
      sitemap: true,
      changefreq: 'daily',
      priority: 1.0,
    },
    {
      path: '/auth',
      title: 'ثبت نام و ورود به سامانه دوبله یوتیوب | youtube-dubb.ir',
      description: 'صفحه رسمی ثبت نام و ورود یوتیوبرها در سامانه هوشمند دوبله یوتیوب (youtube-dubb.ir). دسترسی به پایگاه داده ابری، دریافت اشتراک، ذخیره پروژه‌ها و افزایش درآمد ارزی یوتیوب.',
      indexable: true,
      sitemap: true,
      changefreq: 'weekly',
      priority: 0.9,
    },
    {
      path: '/support',
      title: 'پشتیبانی فنی و تماس با استودیو دوبله یوتیوب (۰۹۱۲۸۶۳۴۹۰۸) • youtube-dubb.ir',
      description: 'ارتباط با واحد پشتیبانی فنی استودیو هوشمند دوبله یوتیوب (youtube-dubb.ir) با شماره تماس 09128634908. راهنمای پایداری دوبله، مشاوره تخصصی کسب درآمد دلاری یوتیوب و مانیتورینگ سیستم.',
      indexable: true,
      sitemap: true,
      changefreq: 'weekly',
      priority: 0.85,
    },
    {
      path: '/dubbing',
      title: 'دوبله یوتیوب | استودیو دوبله هوشمند ویدیو با هوش مصنوعی (فارسی به ۱۹ زبان) • youtube-dubb.ir',
      description: 'سامانه هوشمند دوبله یوتیوب (youtube-dubb.ir): استخراج گفتار فارسی، ترجمه به ۱۹ زبان و سنتز صدای طبیعی با هماهنگی زمانی دقیق ۱۰۰٪ برای کسب درآمد ارزی یوتیوبرها.',
      indexable: true,
      sitemap: true,
      changefreq: 'daily',
      priority: 1.0,
    },
    {
      path: '/dashboard',
      title: 'داشبورد کاربری و مدیریت اشتراک | دوبله یوتیوب (youtube-dubb.ir)',
      description: 'مدیریت اشتراک دوبله هوشمند، سوابق فاکتورهای پرداخت، وضعیت اسلات‌های ۶گانه کلیدهای API و تنظیمات حساب کاربری یوتیوبر در پایگاه داده ابری دوبله یوتیوب.',
      indexable: true,
      sitemap: true,
      changefreq: 'daily',
      priority: 0.85,
    },
    {
      path: '/admin',
      title: 'پنل مدیریت ارشد و مانیتورینگ سرویس ابری | دوبله یوتیوب (youtube-dubb.ir)',
      description: 'داشبورد جامع مدیریت ارشد دوبله یوتیوب، تایید فوری اشتراک‌ها و فاکتورها، نظارت بر امنیت و هانی‌پات و مانیتورینگ سرویس ابری اختصاصی.',
      indexable: false,
      sitemap: false,
    },
    {
      path: '/history',
      title: 'آرشیو و تاریخچه پروژه‌های ترجمه و دوبله | دوبله یوتیوب (youtube-dubb.ir)',
      description: 'مشاهده، جستجو و خروجی پروژه‌های ترجمه و دوبله ویدیوهای یوتیوب ذخیره‌شده در سامانه ابری دوبله یوتیوب.',
      indexable: true,
      sitemap: true,
      changefreq: 'weekly',
      priority: 0.8,
    },
    {
      path: '/guide',
      title: 'راهنمای گام‌به‌گام دوبله ویدیوهای یوتیوب با هوش مصنوعی | دوبله یوتیوب (youtube-dubb.ir)',
      description: 'آموزش گام‌به‌گام و جامع دوبله ویدیوهای یوتیوب از فارسی به ۱۹ زبان بین‌المللی و نحوه بارگذاری تِرَک صوتی چندزبانه در YouTube Studio برای افزایش درآمد ارزی.',
      indexable: true,
      sitemap: true,
      changefreq: 'weekly',
      priority: 0.9,
    },
  ],
};

/**
 * Builds authoritative canonical URL ensuring HTTPS and no trailing slash inconsistency
 */
export function buildCanonicalUrl(path: string = '/'): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (cleanPath === '/') return `${SEO_CONFIG.siteUrl}/`;
  return `${SEO_CONFIG.siteUrl}${cleanPath.replace(/\/+$/, '')}`;
}
