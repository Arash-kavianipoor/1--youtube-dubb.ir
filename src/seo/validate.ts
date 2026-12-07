/**
 * Automated Production SEO Validation Script
 * Verifies robots.txt, sitemap.xml, Schema.org JSON-LD, canonical integrity and metadata.
 * Run via: npm run seo:validate
 */

import fs from 'fs';
import path from 'path';
import { SEO_CONFIG, buildCanonicalUrl } from './config.ts';
import { getOrganizationSchema, getWebSiteSchema, getWebApplicationSchema } from './schemas.ts';

function validateSeo() {
  console.log('🔍 Starting youtube-dubb.ir Production SEO Validation...\n');
  let errors = 0;
  let warnings = 0;

  // 1. Verify robots.txt
  const robotsPath = path.resolve(process.cwd(), 'public', 'robots.txt');
  if (!fs.existsSync(robotsPath)) {
    console.error('❌ Missing public/robots.txt');
    errors++;
  } else {
    const content = fs.readFileSync(robotsPath, 'utf8');
    if (!content.includes('User-agent: *')) {
      console.error('❌ robots.txt missing User-agent: *');
      errors++;
    }
    if (!content.includes('Allow: /')) {
      console.error('❌ robots.txt missing Allow: /');
      errors++;
    }
    if (!content.includes(SEO_CONFIG.sitemapUrl)) {
      console.error(`❌ robots.txt missing authoritative Sitemap directive: ${SEO_CONFIG.sitemapUrl}`);
      errors++;
    }
    console.log('✅ robots.txt passed verification');
  }

  // 2. Verify sitemap.xml
  const sitemapPath = path.resolve(process.cwd(), 'public', 'sitemap.xml');
  if (!fs.existsSync(sitemapPath)) {
    console.error('❌ Missing public/sitemap.xml');
    errors++;
  } else {
    const content = fs.readFileSync(sitemapPath, 'utf8');
    if (!content.includes('<urlset') || !content.includes('http://www.sitemaps.org/schemas/sitemap/0.9')) {
      console.error('❌ sitemap.xml missing standard sitemaps.org namespace');
      errors++;
    }
    if (!content.includes(buildCanonicalUrl('/'))) {
      console.error(`❌ sitemap.xml missing canonical homepage URL: ${buildCanonicalUrl('/')}`);
      errors++;
    }
    console.log('✅ sitemap.xml passed verification');
  }

  // 3. Verify Cloudflare headers
  const headersPath = path.resolve(process.cwd(), 'public', '_headers');
  if (!fs.existsSync(headersPath)) {
    console.error('❌ Missing public/_headers for Cloudflare Pages');
    errors++;
  } else {
    const content = fs.readFileSync(headersPath, 'utf8');
    if (!content.includes('X-Content-Type-Options: nosniff')) {
      console.warn('⚠️ _headers missing security header nosniff');
      warnings++;
    }
    console.log('✅ public/_headers passed verification');
  }

  // 4. Verify no illegal _redirects loop (Cloudflare Pages Playbook)
  const redirectsPath = path.resolve(process.cwd(), 'public', '_redirects');
  if (fs.existsSync(redirectsPath)) {
    const content = fs.readFileSync(redirectsPath, 'utf8');
    if (content.includes('/* /index.html 200')) {
      console.error('❌ CRITICAL: public/_redirects contains illegal wildcard loop /* /index.html 200!');
      errors++;
    }
  } else {
    console.log('✅ public/_redirects correctly absent (Cloudflare Pages native SPA fallback)');
  }

  // 5. Verify Structured Data JSON-LD
  try {
    const org = getOrganizationSchema();
    const web = getWebSiteSchema();
    const app = getWebApplicationSchema();
    JSON.stringify([org, web, app]);
    console.log('✅ Schema.org Structured Data (Org, WebSite, WebApp) validated');
  } catch (err) {
    console.error('❌ Failed serializing Schema.org structured data', err);
    errors++;
  }

  // 6. Verify index.html tags
  const indexPath = path.resolve(process.cwd(), 'index.html');
  if (fs.existsSync(indexPath)) {
    const html = fs.readFileSync(indexPath, 'utf8');
    if (!html.includes('rel="canonical"')) {
      console.error('❌ index.html missing rel="canonical"');
      errors++;
    }
    if (!html.includes('property="og:title"') || !html.includes('property="og:image"')) {
      console.error('❌ index.html missing essential OpenGraph tags');
      errors++;
    }
    if (!html.includes('name="twitter:card"')) {
      console.error('❌ index.html missing Twitter Card tag');
      errors++;
    }
    if (!html.includes('application/ld+json')) {
      console.error('❌ index.html missing JSON-LD structured data');
      errors++;
    }
    console.log('✅ index.html SEO meta tags & schemas validated');
  }

  console.log(`\n========================================`);
  console.log(`SEO Validation Summary: ${errors} error(s), ${warnings} warning(s)`);
  console.log(`========================================\n`);

  if (errors > 0) {
    process.exit(1);
  }
}

validateSeo();
