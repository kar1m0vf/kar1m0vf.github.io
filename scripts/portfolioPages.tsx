import React from 'react';
import { readFileSync } from 'node:fs';
import { packThreadLight } from './packThreadLight';
import { Profile } from '../src/components/Profile';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';
import { LoaderIdentity } from '../src/components/LoaderIdentity';
import { selectedWork, workFromPath, workPath, type Work } from '../src/data/work';
import { StaticCaseStudy } from '../src/components/CaseStudy';
import { HeaderFrame } from '../src/components/Header';
import { LocaleProvider, text, type Locale } from '../src/i18n';
import { isPortfolioHome, localizedPath, pathLocale } from '../src/i18n/paths';
import { pageAlternates, pageMetadata, pageURL, schemaJSON } from '../src/i18n/pageMetadata';

function PageHead({ locale, work }: { locale: Locale; work?: Work }) {
  const meta = pageMetadata(locale, work);
  return <>
    <title>{meta.title}</title>
    <meta name="description" content={meta.description} />
    <meta name="author" content="Kamil Kerimov" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href={meta.canonical} />
    {Object.entries(pageAlternates(work)).map(([language, href]) =>
      <link key={language} rel="alternate" hrefLang={language} href={href} />
    )}
    <meta property="og:type" content={meta.type} />
    <meta property="og:title" content={meta.shareTitle} />
    <meta property="og:description" content={meta.shareDescription} />
    <meta property="og:url" content={meta.canonical} />
    <meta property="og:image" content={meta.image} />
    <meta property="og:image:alt" content={meta.alt} />
    {!work && <><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /></>}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content={meta.shareTitle} />
    <meta name="twitter:description" content={meta.shortDescription} />
    <meta name="twitter:image" content={meta.image} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJSON(locale, work) }} />
  </>;
}

function localizeHome(html: string, locale: Locale) {
  const root = renderToStaticMarkup(
    <LocaleProvider locale={locale}>
      <div id="root">
        <div className="site-loader" hidden role="status" aria-label={text(locale, 'Loading Kamil Kerimov’s portfolio', 'Загрузка портфолио Камиля Керимова')}>
          <LoaderIdentity />
        </div>
        <Profile />
      </div>
    </LocaleProvider>,
  );
  const head = renderToStaticMarkup(<PageHead locale={locale} />);
  const headMarker = /<!-- page-metadata:start -->[\s\S]*?<!-- page-metadata:end -->/;
  const rootMarker = /<!-- home-root:start -->[\s\S]*?<!-- home-root:end -->/;
  if (!headMarker.test(html) || !rootMarker.test(html)) throw new Error('Missing localized home markers');
  return html.replace(/<html lang="[^"]+">/, '<html lang="' + locale + '">')
    .replace(headMarker, () => '<!-- page-metadata:start -->' + head + '<!-- page-metadata:end -->')
    .replace(rootMarker, () => '<!-- home-root:start -->' + root + '<!-- home-root:end -->')
    .replace(/(<a class="skip-link" href="#main-content">)[^<]*(<\/a>)/,
      (_, open: string, close: string) => open + text(locale, 'Skip to content', 'Перейти к содержанию') + close);
}

function articlePage(work: Work, locale: Locale, stylesheets: string[], script: string) {
  return '<!doctype html>' + renderToStaticMarkup(
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#06090d" />
        <PageHead locale={locale} work={work} />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        {stylesheets.map(href => <link href={href} key={href} rel="stylesheet" />)}
      </head>
      <body>
        <a className="skip-link" href="#case-content">{text(locale, 'Skip to content', 'Перейти к содержанию')}</a>
        <div id="root">
          <LocaleProvider locale={locale}>
            <div className="site case-static">
              <HeaderFrame activeSection="work" project={work} />
              <StaticCaseStudy work={work} />
            </div>
          </LocaleProvider>
        </div>
        <script type="module" src={script} />
      </body>
    </html>
  );
}

const locales = ['en', 'ru'] as const;
function sitemap() {
  const entries = [undefined, ...selectedWork].flatMap(work => locales.map(locale => {
    const alternates = Object.entries(pageAlternates(work)).map(([language, href]) =>
      '    <xhtml:link rel="alternate" hreflang="' + language + '" href="' + href + '" />'
    ).join('\n');
    return '  <url>\n    <loc>' + pageURL(locale, work) + '</loc>\n' + alternates + '\n  </url>';
  }));
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    entries.join('\n') + '\n</urlset>';
}

// Share the actual HTML between local development and GitHub Pages. Each article
// is readable without JavaScript and uses the same entry point as the portfolio.
export function portfolioPages(): Plugin {
  const light = packThreadLight(readFileSync('src/assets/thread-light.bin'));
  const lightUrl = '/' + light.fileName;
  return {
    name: 'portfolio-pages',
    transformIndexHtml(html, context) {
      // The generated articles already carry their localized HTML.
      if (!html.includes('<!-- home-root:start -->')) return html;
      const locale = pathLocale(context.path) ?? 'en';
      const css = readFileSync('src/components/SiteLoader.css', 'utf8');
      return localizeHome(html, locale).replace('<!-- loader-css -->', '<style>' + css + '</style>')
        .replace('<!-- thread-light -->', '<link data-thread-light rel="preload" as="fetch" crossorigin="anonymous" fetchpriority="low" href="' + lightUrl + '" />');
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0];
        if (path === lightUrl) {
          res.setHeader('Content-Type', 'application/octet-stream');
          return res.end(light.data);
        }
        if (path === '/sitemap.xml') {
          res.setHeader('Content-Type', 'application/xml');
          return res.end(sitemap());
        }
        if (!path) return next();
        const locale = pathLocale(path) ?? 'en';
        const work = workFromPath(path);
        if (locale === 'ru' && isPortfolioHome(path)) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          try { res.end(await server.transformIndexHtml(path, readFileSync('index.html', 'utf8'))); }
          catch (error) { next(error); }
          return;
        }
        if (!work) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        try {
          const page = articlePage(work, locale, [
            '/src/styles.css', '/src/components/Exhibition.css', '/src/components/ClosingStory.css', '/src/reader.css',
          ], '/src/main.tsx');
          res.end(await server.transformIndexHtml(path, page));
        } catch (error) { next(error); }
      });
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        this.emitFile({ type: 'asset', fileName: light.fileName, source: light.data });
        const entry = Object.values(bundle).find(file => file.type === 'chunk' && file.isEntry && file.name === 'index');
        if (!entry || entry.type !== 'chunk') this.error('Missing portfolio entry point');
        const stylesheets = Array.from(entry.viteMetadata?.importedCss ?? [], file => '/' + file);
        if (!stylesheets.length) this.error('Missing portfolio stylesheet');
        const home = bundle['index.html'];
        if (home?.type !== 'asset' || typeof home.source !== 'string') this.error('Missing portfolio HTML');

        // Only home needs the 3D graph. Fetch (but don't execute) it alongside
        // React, rather than discovering it after the first commit and effects.
        const sceneChunks = new Set<string>();
        const visit = (path: string) => {
          const chunk = bundle[path];
          if (chunk?.type !== 'chunk' || chunk.isEntry || sceneChunks.has(path)) return;
          sceneChunks.add(path);
          chunk.imports.forEach(visit);
        };
        // Dynamic imports also include tools opened on demand, e.g. the Builder
        // lens. Only seed the traversal with the three scene entry modules.
        for (const path of entry.dynamicImports) {
          const chunk = bundle[path];
          if (chunk?.type === 'chunk' &&
            /\/thread\/(createThreadScene|createMiddleScene|threadLight)\.ts$/.test(chunk.facadeModuleId ?? '')) {
            visit(path);
          }
        }
        const hints = [...sceneChunks].map(file =>
          '<link rel="modulepreload" crossorigin fetchpriority="low" href="/' + file + '">');
        // The monogram has its own inline styles. Discover the rest of the
        // stylesheet immediately, but only block rendering *after* the loader.
        const sheets: string[] = [];
        home.source = home.source
          .replace('<script type="module"', '<script type="module" fetchpriority="high"')
          .replace(/<link rel="stylesheet"[^>]*>/g, tag => {
            sheets.push(tag);
            return tag.replace('rel="stylesheet"', 'rel="preload" as="style" fetchpriority="high"');
          })
          .replace('</head>', hints.join('\n') + '</head>')
          .replace('</body>', sheets.join('\n') + '</body>');

        this.emitFile({
          type: 'asset', fileName: 'ru/index.html', source: localizeHome(home.source, 'ru'),
        });
        for (const work of selectedWork) {
          for (const locale of locales) {
            this.emitFile({
              type: 'asset',
              fileName: localizedPath(workPath(work), locale).slice(1) + 'index.html',
              source: articlePage(work, locale, stylesheets, '/' + entry.fileName),
            });
          }
        }
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() });
      },
    },
  };
}
