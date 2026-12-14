import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';
import { LoaderIdentity } from '../src/components/LoaderIdentity';
import { selectedWork, caseStudyTitle, repositoryUrl, workPath, type Work } from '../src/data/work';
import { StaticCaseStudy } from '../src/components/CaseStudy';
import { HeaderFrame } from '../src/components/Header';

const origin = 'https://kamilkerimov.com';
const name = 'Kamil Kerimov';
const email = 'hello@kamilkerimov.com';
const contact = <a href={`mailto:${email}`}>{email}</a>;

function Profile() {
  return (
    <main className="plain-profile" id="main-content">
      <h1 id="top">{name}</h1>
      <p id="method">Software engineer in Baku, Azerbaijan. I build React and TypeScript interfaces, automate tasks with Python and test the workflows people rely on.</p>
      <p id="journey">I worked as a frontend developer at Baku Design Academy and study Information Technologies at Azerbaijan State Oil and Industry University.</p>
      <h2 id="work">Selected work</h2>
      {selectedWork.map(work => (
        <article key={work.slug} id={work.scene}>
          <h3><a href={workPath(work)}>{work.title} ↗</a></h3>
          <p>{work.description}</p>
        </article>
      ))}
      <footer id="contact">{contact} · <a href="https://github.com/kar1m0vf">GitHub</a> · <a href="https://www.linkedin.com/in/kamil-kerimov">LinkedIn</a></footer>
    </main>
  );
}

function articlePage(work: Work, stylesheets: string[], script: string) {
  const title = caseStudyTitle(work);
  const canonical = origin + workPath(work);
  const image = origin + work.cover;
  const schema = {
    '@context': 'https://schema.org', '@type': 'Article',
    headline: work.title, description: work.description, url: canonical, image,
    author: { '@type': 'Person', '@id': origin + '/#person', name, url: origin + '/' },
    about: { '@type': 'SoftwareSourceCode', name: work.title, codeRepository: repositoryUrl(work) },
    inLanguage: 'en',
  };
  return '<!doctype html>' + renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#06090d" />
        <title>{title}</title>
        <meta name="description" content={work.description} />
        <meta name="author" content={name} />
        <link rel="canonical" href={canonical} />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        {stylesheets.map(href => <link href={href} key={href} rel="stylesheet" />)}
        <meta property="og:type" content="article" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={work.description} />
        <meta property="og:url" content={canonical} />
        <meta property="og:image" content={image} />
        <meta property="og:image:alt" content={work.alt} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content={image} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      </head>
      <body>
        <a className="skip-link" href="#case-content">Skip to content</a>
        <div id="root">
          <div className="site case-static">
            <HeaderFrame activeSection="work" project={work} />
            <StaticCaseStudy work={work} />
          </div>
        </div>
        <script type="module" src={script} />
      </body>
    </html>
  );
}

function sitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...selectedWork.map(workPath)].map(path => `  <url><loc>${origin}${path}</loc></url>`).join('\n')}
</urlset>`;
}

// Share the actual HTML between local development and GitHub Pages. Each article
// is readable without JavaScript and uses the same entry point as the portfolio.
export function portfolioPages(): Plugin {
  return {
    name: 'portfolio-pages',
    transformIndexHtml(html) {
      const initialPage = renderToStaticMarkup(
        <div id="root">
          <div className="site-loader" hidden role="status" aria-label="Loading Kamil Kerimov’s portfolio">
            <LoaderIdentity />
          </div>
          <Profile />
        </div>,
      );
      return html.replace('<div id="root"></div>', initialPage);
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0];
        if (path === '/sitemap.xml') {
          res.setHeader('Content-Type', 'application/xml');
          return res.end(sitemap());
        }
        const index = selectedWork.findIndex(work => workPath(work) === path);
        if (index < 0) return next();
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        try {
          const page = articlePage(selectedWork[index]!, [
            '/src/styles.css', '/src/components/Exhibition.css', '/src/components/ClosingStory.css', '/src/reader.css',
          ], '/src/main.tsx');
          res.end(await server.transformIndexHtml(path!, page));
        } catch (error) { next(error); }
      });
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const entry = Object.values(bundle).find(file => file.type === 'chunk' && file.isEntry && file.name === 'index');
        if (!entry || entry.type !== 'chunk') this.error('Missing portfolio entry point');
        const stylesheets = Array.from(entry.viteMetadata?.importedCss ?? [], file => '/' + file);
        if (!stylesheets.length) this.error('Missing portfolio stylesheet');
        for (const work of selectedWork) {
          this.emitFile({
            type: 'asset',
            fileName: workPath(work).slice(1) + 'index.html',
            source: articlePage(work, stylesheets, '/' + entry.fileName),
          });
        }
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() });
      },
    },
  };
}
