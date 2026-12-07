# SEO.md — Production SEO Implementation Specification

## 1. Purpose

This document is a **mandatory implementation specification** for the website SEO system.

The application must not merely contain SEO recommendations. Every requirement in this document that is technically applicable to the project MUST be implemented in the actual source code.

The SEO system must be:

- Technically correct
- Crawlable
- Indexable
- Semantically structured
- Fast
- Mobile-friendly
- Accessible
- Search-engine friendly
- Maintainable
- Automatically validated
- Compatible with Google Search
- Compatible with modern JavaScript/React rendering
- Safe against duplicate, thin, and accidental indexable URLs

### Important SEO principle

No implementation can guarantee a specific Google ranking or a literal "100% SEO score". This specification defines the maximum practical coverage of **controllable technical, on-page, structured-data, crawlability, metadata, and performance SEO factors**.

SEO requirements in this document have priority over shortcuts that would create technically incorrect SEO behavior.

---

# 2. Mandatory Implementation Rule

The AI coding agent MUST:

1. Inspect the entire project before changing SEO-related code.
2. Identify the framework, routing system, rendering model, build system, deployment platform, and hosting architecture.
3. Determine whether the site is:
   - Static
   - Server-rendered
   - Pre-rendered
   - Client-side rendered
   - Hybrid
4. Implement SEO according to the actual architecture.
5. Never assume that client-side JavaScript alone is sufficient for critical SEO metadata.
6. Ensure that every indexable page has complete SEO metadata at render time whenever technically possible.
7. Generate valid `robots.txt`.
8. Generate valid XML sitemap(s).
9. Generate canonical URLs.
10. Generate structured data where applicable.
11. Prevent accidental indexing of private, duplicate, utility, or low-value pages.
12. Validate the implementation before considering the task complete.
13. Never remove an existing SEO feature without replacing it with an equal or better implementation.

---

# 3. SEO Architecture

Create a centralized SEO system rather than scattering metadata logic throughout components.

The project SHOULD contain a structure similar to:

```text
SEO/
├── metadata/
├── schemas/
├── sitemap/
├── robots/
├── canonical/
├── redirects/
├── validators/
└── config/
```

The exact directory structure may differ according to the framework.

Create a centralized SEO configuration containing:

- Site name
- Site URL
- Default title
- Default description
- Default OG image
- Default language
- Default locale
- Twitter/X card type
- Organization information
- Logo
- Social profiles
- Sitemap URL
- Robots policy
- Default robots directives

Never hard-code the domain in many unrelated files.

Use a single canonical site origin configuration.

Example concept:

```ts
const SEO_CONFIG = {
  siteName: "...",
  siteUrl: "https://example.com",
  defaultTitle: "...",
  defaultDescription: "...",
  defaultImage: "https://example.com/og-image.jpg",
  locale: "en_US",
  language: "en",
};
```

---

# 4. Canonical Site URL

The application MUST have one authoritative canonical origin.

Requirements:

- HTTPS only
- No trailing-slash inconsistency
- No accidental HTTP canonical URLs
- No localhost URLs in production metadata
- No development URLs in production sitemap
- No query parameters in canonical URLs unless explicitly required
- No tracking parameters in canonical URLs
- Canonical URLs must use absolute URLs

Example:

```html
<link rel="canonical" href="https://example.com/about" />
```

The canonical URL must represent the preferred indexable version of the page.

---

# 5. URL Architecture

URLs MUST be:

- Short
- Meaningful
- Stable
- Human-readable
- Lowercase
- Hyphen-separated
- Free of unnecessary parameters
- Free of session IDs
- Free of meaningless numeric identifiers where avoidable

Preferred:

```text
/about
/services/web-design
/blog/technical-seo
/products/seo-audit
```

Avoid:

```text
/page?id=123
/index.php?page=12
/services/?utm_source=google
/ABC_Page
```

Do not change established production URLs unnecessarily.

If an existing URL must change:

1. Create a permanent redirect.
2. Update internal links.
3. Update canonical URLs.
4. Update sitemap entries.
5. Update structured data.
6. Remove the old URL from the sitemap.
7. Verify the redirect chain.

---

# 6. HTTP Status Codes

SEO-sensitive routes MUST return correct HTTP status codes.

Use:

| Situation | Status |
|---|---:|
| Normal page | 200 |
| Permanent redirect | 301 or framework equivalent |
| Temporary redirect | 302/307 |
| Not found | 404 |
| Permanently removed | 410 |
| Server failure | 500 |

Never return HTTP 200 for a page that is actually a 404.

Avoid soft 404 pages.

---

# 7. Meta Title

Every indexable HTML document MUST have exactly one meaningful `<title>` element.

Requirements:

- Unique where possible
- Descriptive
- Human-readable
- Relevant to page intent
- Primary topic near the beginning when natural
- Brand included where useful
- No keyword stuffing
- No duplicate titles across large numbers of pages

Recommended conceptual format:

```text
Primary Topic | Brand
```

For example:

```text
Technical SEO Services | Example
```

Do not blindly enforce a fixed character limit. Optimize for meaningful search-result presentation rather than arbitrary character counting.

The title must describe the actual page content.

---

# 8. Meta Description

Every indexable page SHOULD have a unique, useful meta description.

Requirements:

- Describe the actual page
- Match search intent
- Encourage qualified clicks
- Avoid keyword stuffing
- Avoid duplicated descriptions
- Do not generate meaningless descriptions from navigation or UI text

Example:

```html
<meta
  name="description"
  content="Technical SEO services focused on crawlability, indexing, structured data, performance, and search visibility."
/>
```

Meta descriptions are for search-result presentation and are not a direct ranking guarantee.

---

# 9. Robots Meta Directives

Indexable pages:

```html
<meta name="robots" content="index,follow" />
```

Non-indexable pages MUST explicitly use appropriate directives such as:

```html
<meta name="robots" content="noindex,nofollow" />
```

Potential non-indexable pages include:

- Login
- Registration
- Account
- Dashboard
- Admin
- Checkout
- Cart
- Internal search results
- Temporary utility pages
- Preview pages
- Authentication callbacks
- Private content
- Duplicate filtered pages
- Development-only routes

Do not apply `noindex` to important public pages.

---

# 10. robots.txt

The application MUST expose:

```text
/robots.txt
```

It must be a valid robots exclusion file.

Minimum production structure:

```text
User-agent: *
Allow: /

Sitemap: https://example.com/sitemap.xml
```

Rules:

- Sitemap URL MUST be absolute.
- Sitemap URL MUST use HTTPS.
- The production domain MUST be used.
- Do not block CSS, JavaScript, fonts, or important image resources required for rendering.
- Do not use robots.txt as a substitute for `noindex`.
- Do not accidentally block the entire website.
- Do not include development paths unless necessary.
- Avoid excessive and unnecessary disallow rules.

For example, never deploy:

```text
User-agent: *
Disallow: /
```

unless intentionally blocking the entire website.

---

# 11. XML Sitemap

The website MUST expose a valid XML sitemap.

Primary location:

```text
/sitemap.xml
```

The sitemap MUST:

- Use valid XML
- Use absolute HTTPS URLs
- Contain canonical URLs
- Contain only URLs that should be indexed
- Exclude redirects
- Exclude 404 pages
- Exclude 410 pages
- Exclude `noindex` pages
- Exclude private pages
- Exclude duplicate URLs
- Exclude development URLs
- Exclude tracking parameters
- Avoid unnecessary URL variants

Example:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://example.com/</loc>
  </url>
  <url>
    <loc>https://example.com/about</loc>
  </url>
</urlset>
```

Do not include `changefreq` or `priority` merely because older sitemap examples recommend them. They are not necessary for modern Google crawling.

---

# 12. Large Sitemap Support

If the website grows beyond practical sitemap limits, implement a sitemap index.

Use:

```text
/sitemap.xml
/sitemap-pages.xml
/sitemap-posts.xml
/sitemap-products.xml
```

or an equivalent architecture.

The system MUST support:

- Sitemap index
- Multiple sitemap files
- Automatic generation
- Automatic removal of deleted URLs
- Automatic exclusion of non-indexable URLs

Never manually maintain thousands of URLs if the project can generate them automatically.

---

# 13. Sitemap and Canonical Consistency

Every URL in the sitemap MUST satisfy all of these conditions:

1. Returns a successful indexable response.
2. Is canonical.
3. Is not redirected.
4. Is not `noindex`.
5. Is publicly accessible.
6. Is not duplicated.
7. Uses HTTPS.
8. Uses the preferred hostname.
9. Represents meaningful content.

The sitemap MUST NOT be used as a list of every URL the application can technically generate.

It is a list of URLs the site wants search engines to discover and index.

---

# 14. Sitemap last modification dates

If `<lastmod>` is used, it MUST represent the actual meaningful modification date.

Do not update every URL's `<lastmod>` on every deployment.

Bad:

```xml
<lastmod>2026-08-24</lastmod>
```

for every page after every deployment.

Good:

```xml
<lastmod>2026-08-20</lastmod>
```

only when meaningful page content changed.

---

# 15. Open Graph

Every important public page SHOULD include Open Graph metadata.

Required where applicable:

```html
<meta property="og:title" content="..." />
<meta property="og:description" content="..." />
<meta property="og:url" content="..." />
<meta property="og:type" content="website" />
<meta property="og:image" content="https://example.com/image.jpg" />
<meta property="og:site_name" content="Example" />
```

For articles:

```html
<meta property="og:type" content="article" />
```

Use an appropriate `og:image`.

OG metadata must use absolute URLs.

---

# 16. Twitter/X Cards

Implement:

```html
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="..." />
<meta name="twitter:description" content="..." />
<meta name="twitter:image" content="..." />
```

Use `summary_large_image` where a suitable large image exists.

Do not add social metadata that contains incorrect or fake information.

---

# 17. Heading Structure

Every indexable page MUST have a clear semantic heading hierarchy.

Rules:

- One primary `<h1>` for the main page topic in normal cases.
- `<h2>` for major sections.
- `<h3>` for subsections.
- Do not use headings merely for visual styling.
- Do not create multiple unrelated H1 elements.
- Do not skip heading hierarchy without a semantic reason.

Example:

```html
<h1>Technical SEO Services</h1>

<h2>Technical Audit</h2>
<h3>Crawlability</h3>
<h3>Indexation</h3>

<h2>Structured Data</h2>
```

The heading structure must reflect the actual content hierarchy.

---

# 18. Semantic HTML

Use semantic HTML wherever appropriate:

- `<header>`
- `<nav>`
- `<main>`
- `<section>`
- `<article>`
- `<aside>`
- `<footer>`
- `<button>`
- `<form>`
- `<label>`

Do not use `<div>` for everything when a semantic element exists.

Semantic structure improves accessibility and helps machines understand page structure.

---

# 19. Internal Linking

The application MUST implement meaningful internal linking.

Requirements:

- Important pages must be reachable through internal links.
- Avoid orphan pages.
- Use descriptive anchor text.
- Avoid excessive exact-match anchor repetition.
- Link related content contextually.
- Navigation should expose major sections.
- Breadcrumbs should link to parent levels.
- Important commercial pages should receive appropriate internal authority.

Avoid:

```text
Click here
Read more
Link
```

when a more descriptive anchor is appropriate.

---

# 20. Breadcrumbs

Implement breadcrumbs on hierarchical pages where useful.

Example:

```text
Home → Services → SEO → Technical SEO
```

Use semantic markup and corresponding structured data when appropriate.

Example JSON-LD:

```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {
      "@type": "ListItem",
      "position": 1,
      "name": "Home",
      "item": "https://example.com/"
    },
    {
      "@type": "ListItem",
      "position": 2,
      "name": "Services",
      "item": "https://example.com/services"
    }
  ]
}
```

---

# 21. Structured Data / JSON-LD

Use JSON-LD as the preferred structured-data implementation.

Structured data MUST:

- Represent visible page content.
- Be accurate.
- Use the correct Schema.org type.
- Never contain fabricated information.
- Never contain misleading ratings or reviews.
- Never contain hidden spam content.
- Be generated dynamically where page data is dynamic.

Potential schema types include:

- Organization
- WebSite
- WebPage
- Article
- BlogPosting
- BreadcrumbList
- Product
- Offer
- Service
- LocalBusiness
- Person
- FAQPage only when genuinely appropriate and compliant with current search-engine requirements

Do not add every schema type to every page.

Use only the schema types relevant to the actual content.

---

# 22. Organization Schema

For a company/business website, implement Organization structured data when appropriate.

Include accurate information such as:

- Name
- URL
- Logo
- Contact information where appropriate
- SameAs social profiles where applicable

Example:

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Example",
  "url": "https://example.com",
  "logo": "https://example.com/logo.png"
}
```

---

# 23. WebSite Schema

The homepage SHOULD contain appropriate WebSite structured data.

Do not create SearchAction structured data merely for legacy SEO reasons. Only implement site-search structured data if the site's search functionality genuinely exists and the markup remains valid for current search features.

---

# 24. Article Schema

For articles and blog posts, implement appropriate Article/BlogPosting structured data.

Include accurate fields when available:

- Headline
- Description
- Image
- Date published
- Date modified
- Author
- Publisher
- Main entity
- URL

Example:

```json
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "Example Article",
  "datePublished": "2026-08-20",
  "dateModified": "2026-08-24",
  "author": {
    "@type": "Person",
    "name": "Author Name"
  }
}
```

Never invent authorship.

---

# 25. Product Schema

If the project contains products, implement Product structured data where applicable.

Use accurate:

- Product name
- Description
- Image
- Brand
- SKU
- Offers
- Price
- Currency
- Availability
- Product URL

Do not generate fake review counts or ratings.

---

# 26. Image SEO

Every meaningful content image MUST have:

- Descriptive filename where controllable
- Meaningful `alt`
- Correct dimensions
- Responsive behavior
- Appropriate format
- Efficient compression

Example:

```html
<img
  src="/images/technical-seo-audit.webp"
  alt="Technical SEO audit dashboard"
  width="1200"
  height="800"
/>
```

Do not stuff keywords into alt text.

Decorative images SHOULD use:

```html
alt=""
```

when appropriate.

---

# 27. Image Performance

Use modern image formats where supported:

- AVIF
- WebP

Use responsive images:

```html
srcset
sizes
```

Important above-the-fold images MUST NOT be unnecessarily lazy-loaded.

Below-the-fold images SHOULD use lazy loading when appropriate:

```html
loading="lazy"
```

Avoid layout shifts by specifying dimensions or using stable aspect ratios.

---

# 28. Core Web Vitals

The application MUST be designed with Core Web Vitals in mind.

Pay particular attention to:

- Largest Contentful Paint (LCP)
- Interaction to Next Paint (INP)
- Cumulative Layout Shift (CLS)

Implementation priorities:

### LCP

- Optimize hero images.
- Avoid oversized JavaScript bundles.
- Preload only truly critical resources.
- Reduce server response time.
- Avoid unnecessary client-side rendering for primary content.

### INP

- Reduce long JavaScript tasks.
- Avoid excessive event handlers.
- Split large components.
- Reduce unnecessary re-renders.

### CLS

- Reserve image dimensions.
- Reserve space for dynamic UI.
- Avoid injecting content above existing content.
- Avoid layout-changing font behavior.

---

# 29. JavaScript SEO

Critical content MUST NOT depend exclusively on user interaction.

Search engines should be able to discover:

- Navigation
- Main content
- Internal links
- Titles
- Canonicals
- Metadata
- Structured data

Avoid hiding important content behind:

- Click-only interactions
- Client-only API calls
- Infinite scrolling without crawlable pagination
- Authentication
- Unavailable JavaScript

If the framework supports SSR or static generation, use it for SEO-critical pages whenever appropriate.

---

# 30. React / SPA SEO

If the project uses React or another SPA architecture:

- Ensure important routes have unique metadata.
- Ensure route-specific canonical URLs.
- Ensure route-specific structured data.
- Ensure crawlers can discover internal links.
- Prefer SSR, SSG, or prerendering for important public pages when available.
- Avoid relying exclusively on `document.title` after client hydration.
- Ensure the production HTML contains critical SEO information whenever architecture permits.

Do not assume that a browser-rendered SPA automatically provides optimal SEO.

---

# 31. Rendering Strategy

For each public route, determine the best rendering method:

| Page Type | Preferred Strategy |
|---|---|
| Homepage | SSR/SSG |
| Static pages | SSG |
| Blog articles | SSG/SSR |
| Product pages | SSG/SSR |
| Dynamic public pages | SSR/ISR/appropriate equivalent |
| Private dashboard | Client-side/private |
| Admin | Private/non-indexable |

Choose the strategy according to the actual framework and deployment environment.

---

# 32. hreflang and International SEO

If multiple languages exist, implement `hreflang` correctly.

Example:

```html
<link
  rel="alternate"
  hreflang="en"
  href="https://example.com/en/page"
/>

<link
  rel="alternate"
  hreflang="de"
  href="https://example.com/de/page"
/>

<link
  rel="alternate"
  hreflang="x-default"
  href="https://example.com/page"
/>
```

Rules:

- Each language version should reference itself.
- Language codes must be valid.
- Country codes may be added when genuinely targeted.
- URLs must be absolute.
- Avoid broken hreflang references.
- Do not use hreflang for pages that do not have equivalent localized versions.

---

# 33. HTML Language Attribute

Every HTML document MUST declare the correct language.

Example:

```html
<html lang="en">
```

For localized pages, use the correct language code.

---

# 34. Duplicate Content Prevention

The system MUST prevent accidental duplicate URLs.

Common duplicate sources:

- Query parameters
- Tracking parameters
- Trailing slashes
- Case variations
- HTTP/HTTPS
- www/non-www
- Filter URLs
- Sort URLs
- Pagination
- Duplicate route aliases
- Printer pages
- Preview pages

Use:

- Canonical URLs
- Redirects
- `noindex` where appropriate
- URL normalization
- Correct internal links

---

# 35. Query Parameters

Tracking parameters such as:

```text
?utm_source=
?utm_medium=
?utm_campaign=
?gclid=
```

MUST NOT create separate canonical pages.

Canonical URLs should normally remove tracking parameters.

Functional parameters that genuinely change content require deliberate SEO handling.

---

# 36. Faceted Navigation and Filters

If the website has filters:

- Determine which filtered URLs have independent search value.
- Do not automatically index every combination.
- Prevent combinatorial URL explosion.
- Canonicalize duplicate variations.
- Use `noindex` or other appropriate mechanisms for low-value combinations.
- Keep important filter pages crawlable only when they provide unique, useful content.

---

# 37. Internal Search Pages

Internal search-result URLs SHOULD NOT normally be indexable.

Example:

```text
/search?q=seo
```

Unless the project intentionally creates high-quality, curated landing pages for search queries, use:

```html
<meta name="robots" content="noindex,follow" />
```

Do not include internal search URLs in the sitemap.

---

# 38. Pagination

If content is paginated:

- Each meaningful page should be crawlable when appropriate.
- Provide normal crawlable links.
- Do not rely solely on JavaScript buttons.
- Avoid canonicalizing every page to page 1 when each page contains unique content.
- Do not create infinite crawl traps.

Example:

```text
/blog
/blog/page/2
/blog/page/3
```

Use the URL architecture that best fits the framework.

---

# 39. Infinite Scroll

If infinite scroll exists, provide crawlable pagination or equivalent URL-based states.

Do not make important content accessible only through JavaScript scrolling.

---

# 40. 404 Page

Create a useful custom 404 page.

It MUST:

- Return HTTP 404
- Not appear in sitemap
- Not be canonicalized as a normal content page
- Provide navigation back to useful sections
- Avoid pretending that the missing page exists

---

# 41. 410 Removed Content

Use HTTP 410 when content has been intentionally and permanently removed and there is no replacement.

Do not use 410 merely to hide problematic pages without understanding their consequences.

---

# 42. Redirect Management

Avoid redirect chains.

Bad:

```text
A → B → C → D
```

Preferred:

```text
A → D
```

Do not redirect unrelated pages simply to transfer SEO signals.

Update internal links so they point directly to the final URL.

---

# 43. Orphan Pages

Important indexable pages MUST be reachable from the site's internal linking architecture.

Create automated detection where possible for:

- Sitemap URLs with no internal links
- Public pages unreachable from navigation/content
- Dead-end pages

---

# 44. Crawl Budget

For normal small and medium websites, do not over-optimize crawl budget.

Instead focus on:

- Correct internal links
- Clean URLs
- No crawl traps
- No infinite parameter combinations
- Valid sitemap
- Correct status codes
- Avoiding unnecessary duplicate URLs

For very large sites, implement more advanced crawl-control strategies.

---

# 45. Content Quality

SEO implementation MUST NOT generate thin or meaningless pages merely to increase URL count.

Every indexable page SHOULD have:

- Clear search intent
- Unique value
- Useful primary content
- Descriptive title
- Accurate metadata
- Clear heading structure
- Appropriate internal links

Do not automatically create hundreds of near-identical SEO pages.

---

# 46. AI-Generated Content

If AI is used to generate content:

- Content must provide real user value.
- Avoid mass-produced low-value pages.
- Avoid keyword stuffing.
- Avoid fabricated facts.
- Avoid fabricated citations.
- Avoid fake authors.
- Avoid fake reviews.
- Avoid fake statistics.
- Avoid repetitive content.

AI-generated content must be reviewed according to the project's content quality requirements.

---

# 47. E-E-A-T Related Implementation

Where appropriate, support trust and content quality through:

- Clear authorship
- Author profiles
- Organization information
- Contact information
- About page
- Editorial information
- Sources/references where appropriate
- Publication/update dates
- Transparent business information

Do not fabricate credentials, expertise, reviews, or claims.

---

# 48. Article Dates

For articles:

- Show publication date when meaningful.
- Show modified date when meaningful.
- Ensure structured data matches visible dates.
- Do not artificially change dates without substantive updates.

Example:

```text
Published: August 20, 2026
Updated: August 24, 2026
```

---

# 49. SEO-Friendly Navigation

Primary navigation MUST use real crawlable links.

Preferred:

```html
<a href="/services">Services</a>
```

Avoid making navigation dependent entirely on JavaScript event handlers.

---

# 50. Anchor URLs

Use real URLs for internal navigation.

Avoid:

```html
<a href="javascript:void(0)">
```

for primary navigation.

---

# 51. Canonical and Sitemap Automation

The SEO system SHOULD derive canonical URLs and sitemap URLs from the same route/content source.

This prevents:

- Sitemap/canonical mismatch
- Wrong hostnames
- Duplicate URLs
- Forgotten pages

Use one authoritative URL builder.

Concept:

```ts
buildCanonicalUrl(route)
buildSitemapUrl(route)
```

Both must use the same canonical site configuration.

---

# 52. Metadata Architecture

Create a reusable metadata generator.

Concept:

```ts
generateMetadata({
  title,
  description,
  canonical,
  image,
  type,
  robots,
  locale,
})
```

The generator should produce:

- `<title>`
- Description
- Canonical
- Robots
- Open Graph
- Twitter/X
- Language-related metadata when applicable

---

# 53. Metadata Fallbacks

If a page does not provide custom metadata:

1. Use page-specific structured data.
2. Generate a reasonable title.
3. Generate a reasonable description.
4. Use the configured site defaults.
5. Generate canonical from the route.

Never leave important indexable pages with empty metadata.

---

# 54. Metadata Validation

Create automated validation that detects:

- Missing title
- Empty title
- Duplicate titles
- Missing description
- Empty description
- Missing canonical
- Invalid canonical
- HTTP canonical
- Wrong hostname
- Missing OG title
- Missing OG description
- Missing OG image where required
- Missing Twitter card
- Missing H1
- Multiple H1 elements
- Missing language attribute
- Invalid structured data
- Invalid sitemap URL

---

# 55. Robots Validation

Automated validation MUST check:

- `/robots.txt` exists
- HTTP status is correct
- Sitemap is declared
- Production domain is correct
- Important routes are not blocked
- The entire site is not accidentally disallowed
- No contradictory rules exist where avoidable

---

# 56. Sitemap Validation

Automated validation MUST check:

- Valid XML
- Correct namespace
- Absolute URLs
- HTTPS
- Correct hostname
- No duplicate URLs
- No redirects
- No 404 URLs
- No `noindex` URLs
- No private URLs
- Canonical consistency

---

# 57. Structured Data Validation

The build/test process SHOULD detect:

- Invalid JSON
- Missing required fields
- Invalid schema types
- Incorrect URLs
- Incorrect dates
- Fake values
- Structured data that does not represent visible content

Do not suppress schema validation errors merely to make the build pass.

---

# 58. Security and SEO

Implement normal production security without blocking legitimate crawlers.

Use:

- HTTPS
- Secure headers
- Correct CORS where needed
- No accidental authentication on public pages
- No exposed secrets
- No API keys in client-side source unless intentionally public

Do not block Googlebot or legitimate crawlers accidentally through application middleware.

---

# 59. Performance Rules

Avoid unnecessary:

- JavaScript
- Third-party scripts
- Large images
- Render-blocking resources
- Fonts
- Client-side hydration for static content
- API calls required only to display basic SEO content

Critical content should load quickly.

---

# 60. Font Optimization

Use modern font loading practices.

Avoid excessive font variants.

Prevent layout shifts caused by font loading.

Use:

```css
font-display: swap;
```

where appropriate.

---

# 61. Mobile SEO

The website MUST be fully responsive.

Requirements:

- Same essential content on mobile and desktop.
- Same important metadata.
- Same structured data.
- Same important links.
- No mobile-only hidden primary content.
- Readable text.
- Usable buttons.
- No horizontal overflow caused by layout errors.

---

# 62. Accessibility and SEO

Accessibility and SEO should support each other.

Implement:

- Semantic HTML
- Accessible navigation
- Labels for forms
- Meaningful alt text
- Keyboard accessibility
- Correct heading hierarchy
- Proper link names

Do not hide important content from assistive technologies or search engines through inappropriate CSS.

---

# 63. Social Image System

Create a reusable OG image strategy.

Every important page SHOULD have:

- Page-specific social image where available
- Otherwise a default site image

Image URLs must:

- Be absolute
- Be publicly accessible
- Return a valid image
- Not require authentication

---

# 64. SEO Configuration

Create one central configuration.

Example conceptual structure:

```ts
export const seoConfig = {
  siteName: "Example",
  siteUrl: "https://example.com",
  defaultTitle: "Example",
  defaultDescription: "Example description",
  defaultImage: "https://example.com/og-default.jpg",
  locale: "en_US",
  language: "en",
  twitterCard: "summary_large_image",
};
```

Production values MUST come from environment/configuration where appropriate.

Never expose private secrets through SEO configuration.

---

# 65. Environment Awareness

The SEO system MUST distinguish between:

- Development
- Preview
- Staging
- Production

Production indexing behavior:

```text
index,follow
```

Development/staging environments SHOULD normally prevent accidental indexing.

For example:

```html
<meta name="robots" content="noindex,nofollow" />
```

and/or appropriate authentication/access controls.

Never allow staging environments to appear in the production sitemap.

---

# 66. Preview and Draft Pages

Draft or preview pages MUST NOT be included in the public sitemap.

They should be protected by appropriate application logic.

Do not create public indexable URLs for unpublished content.

---

# 67. Authentication and Private Pages

Private pages MUST NOT be indexed.

Examples:

```text
/account
/dashboard
/admin
/settings
/checkout
```

Use authentication and appropriate robots directives.

Do not rely only on robots.txt to protect private information.

---

# 68. Robots.txt vs Noindex

Important distinction:

`robots.txt` controls crawling.

`noindex` controls indexing when the crawler can access the page.

Do not block a page in robots.txt if the goal is for search engines to see its `noindex` directive.

For sensitive/private information, use authentication/access control.

---

# 69. Sitemap Discovery

The sitemap MUST be discoverable through:

```text
https://example.com/robots.txt
```

and should be submitted to Google Search Console in production.

The application itself cannot guarantee Search Console submission unless an external integration is explicitly implemented.

---

# 70. Google Search Console Readiness

Prepare the website for Search Console by ensuring:

- Correct canonical hostname
- Valid sitemap
- Valid robots.txt
- HTTPS
- Correct redirects
- No accidental staging indexing
- Structured data
- Mobile usability
- Performance optimization

Do not claim Search Console verification unless it has actually been configured.

---

# 71. SEO Route Registry

The project SHOULD maintain a route registry or equivalent metadata source.

Concept:

```ts
const seoRoutes = [
  {
    path: "/",
    indexable: true,
    sitemap: true,
  },
  {
    path: "/about",
    indexable: true,
    sitemap: true,
  },
  {
    path: "/dashboard",
    indexable: false,
    sitemap: false,
  },
];
```

Dynamic routes should derive their indexability from actual content state.

---

# 72. Indexability Rules

A URL SHOULD enter the sitemap only when:

```text
public
AND
indexable
AND
canonical
AND
status = 200
AND
not duplicate
AND
not private
AND
content exists
```

Conceptually:

```ts
const isSitemapEligible =
  page.public &&
  page.indexable &&
  page.status === 200 &&
  page.isCanonical &&
  !page.isDuplicate;
```

---

# 73. SEO Health Endpoint

Where practical, create an internal development-only SEO diagnostics endpoint or command.

Example concept:

```text
npm run seo:check
```

It SHOULD verify:

- Metadata
- Routes
- Canonicals
- Robots
- Sitemap
- Structured data
- Internal links
- HTTP statuses

Do not expose sensitive diagnostics publicly.

---

# 74. Automated SEO Test Suite

The project SHOULD contain automated tests such as:

```text
seo/
├── metadata.test
├── canonical.test
├── sitemap.test
├── robots.test
├── structured-data.test
├── routes.test
└── indexability.test
```

Tests should fail the build when critical SEO requirements are violated.

---

# 75. Minimum SEO Acceptance Criteria

The implementation is NOT complete until all of the following are true:

### Technical

- [ ] HTTPS canonical URLs
- [ ] Correct status codes
- [ ] No soft 404
- [ ] Clean URL structure
- [ ] No accidental duplicate URLs
- [ ] Correct redirects
- [ ] Mobile responsive
- [ ] Good performance architecture

### Metadata

- [ ] Unique page titles where appropriate
- [ ] Meta descriptions
- [ ] Canonicals
- [ ] Robots directives
- [ ] Open Graph
- [ ] Twitter/X cards
- [ ] Correct language
- [ ] Correct heading hierarchy

### Crawlability

- [ ] Valid robots.txt
- [ ] Valid sitemap.xml
- [ ] Sitemap contains only eligible URLs
- [ ] Important pages are internally linked
- [ ] No crawl traps
- [ ] No accidental blocking

### Structured Data

- [ ] Appropriate Schema.org types
- [ ] Valid JSON-LD
- [ ] Accurate data
- [ ] No fabricated reviews/ratings
- [ ] Breadcrumb structured data where appropriate

### Images

- [ ] Alt text
- [ ] Dimensions
- [ ] Responsive images
- [ ] Modern formats
- [ ] Lazy loading where appropriate
- [ ] No unnecessary layout shift

### Performance

- [ ] LCP optimized
- [ ] INP optimized
- [ ] CLS minimized
- [ ] JavaScript minimized
- [ ] Images optimized
- [ ] Critical resources prioritized

---

# 76. Final SEO Audit

Before declaring the implementation complete, perform a complete SEO audit.

The AI coding agent MUST inspect every public route.

For each route record:

```text
URL
HTTP status
Indexability
Canonical
Title
Description
H1 count
Robots directive
OG metadata
Twitter metadata
Structured data
Internal links
Sitemap presence
Language
```

The audit MUST identify:

- Errors
- Warnings
- Missing information
- Duplicate metadata
- Indexability conflicts
- Sitemap conflicts
- Canonical conflicts
- Structured-data problems

---

# 77. Final SEO Report

At the end of implementation, generate a concise report containing:

```text
SEO IMPLEMENTATION REPORT

Framework:
Rendering strategy:

Routes analyzed:
Indexable routes:
Non-indexable routes:

robots.txt:
Status:

sitemap.xml:
Status:

Canonical system:
Status:

Metadata system:
Status:

Structured data:
Status:

Open Graph:
Status:

Twitter/X:
Status:

hreflang:
Status:

Image SEO:
Status:

Core Web Vitals architecture:
Status:

Automated SEO tests:
Status:

Critical issues:
Warnings:
Remaining manual tasks:
```

Do not claim "100% SEO" or "Google ranking guaranteed".

Instead report the actual implementation status.

---

# 78. Non-Negotiable Rules

The AI coding agent MUST NOT:

- Invent SEO data.
- Invent reviews.
- Invent ratings.
- Invent authors.
- Invent business information.
- Generate fake structured data.
- Put private URLs in the sitemap.
- Put `noindex` URLs in the sitemap.
- Put redirects in the sitemap.
- Put 404 URLs in the sitemap.
- Block the entire site accidentally.
- Use `robots.txt` as a security mechanism.
- Create thousands of low-value pages solely for SEO.
- Keyword stuff titles or descriptions.
- Hide important content from users while exposing it to crawlers.
- Create fake internal links.
- Use JavaScript-only navigation for critical pages.
- Create duplicate canonical URLs.
- Use staging URLs in production metadata.
- Hard-code environment-specific domains throughout the application.
- Claim Search Console verification without actual verification.
- Claim guaranteed search rankings.

---

# 79. Implementation Priority

When implementing this specification, follow this order:

## Priority 1 — Critical Technical SEO

1. Rendering strategy
2. URL architecture
3. HTTP status codes
4. Canonical system
5. Robots.txt
6. XML sitemap
7. Indexability rules
8. Internal linking
9. Mobile compatibility

## Priority 2 — Metadata

10. Titles
11. Descriptions
12. Robots metadata
13. Open Graph
14. Twitter/X
15. Language
16. H1/H2/H3 structure

## Priority 3 — Structured Data

17. Organization
18. WebSite
19. WebPage
20. BreadcrumbList
21. Article/BlogPosting
22. Product/Offer
23. Other relevant schemas

## Priority 4 — Performance

24. Image optimization
25. JavaScript optimization
26. CSS optimization
27. Font optimization
28. LCP
29. INP
30. CLS

## Priority 5 — Advanced SEO

31. hreflang
32. Faceted navigation
33. Pagination
34. Crawl management
35. Orphan page detection
36. Automated SEO testing

---

# 80. Definition of Done

SEO implementation is considered complete ONLY when:

1. Every public route has a deliberate indexability decision.
2. Every indexable route has appropriate metadata.
3. Every indexable route has a correct canonical URL.
4. `robots.txt` is valid and safe.
5. `sitemap.xml` is valid and accurate.
6. Sitemap and canonical URLs are consistent.
7. Private and utility pages cannot accidentally enter the sitemap.
8. Structured data is implemented where relevant.
9. Internal linking is functional and crawlable.
10. Images are optimized.
11. Mobile rendering is correct.
12. SEO-critical content is available to crawlers.
13. HTTP status codes are correct.
14. Duplicate URL mechanisms are controlled.
15. Development/staging environments cannot accidentally become production-indexable.
16. Automated SEO checks exist where practical.
17. A final SEO audit has been performed.
18. All critical SEO errors have been resolved.

The implementation MUST prioritize real technical correctness over cosmetic SEO scores.

---

# 81. AI Coding Agent Instruction

You are not being asked to merely explain SEO.

You are being instructed to **implement this specification in the actual website codebase**.

Before modifying the project:

1. Inspect the repository.
2. Identify the framework.
3. Identify every route.
4. Identify the rendering strategy.
5. Identify the deployment architecture.
6. Identify existing SEO functionality.
7. Identify existing metadata.
8. Identify existing sitemap and robots functionality.
9. Identify existing structured data.
10. Identify conflicts.

Then implement the SEO architecture.

Do not rewrite unrelated application functionality.

Prefer minimal, maintainable, reusable changes.

After implementation:

1. Run the project's available tests.
2. Run the SEO validation.
3. Inspect generated HTML.
4. Inspect `/robots.txt`.
5. Inspect `/sitemap.xml`.
6. Verify canonical URLs.
7. Verify metadata.
8. Verify JSON-LD.
9. Verify indexability.
10. Fix all critical issues.

Do not stop after creating files.

The SEO system must actually work in the production build.

---

# 82. Final Principle

The goal is not to make the source code "look SEO-friendly".

The goal is to create a website that search engines can:

```text
DISCOVER
    ↓
CRAWL
    ↓
RENDER
    ↓
UNDERSTAND
    ↓
INDEX
    ↓
ASSOCIATE WITH THE CORRECT SEARCH INTENT
```

Every SEO implementation decision should support this complete lifecycle while preserving:

- User experience
- Accessibility
- Performance
- Security
- Maintainability
- Content quality
- Technical correctness
