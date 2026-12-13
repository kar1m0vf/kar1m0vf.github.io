import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Plugin } from 'vite';
import { LoaderIdentity } from '../src/components/LoaderIdentity';
import { selectedWork, repositoryUrl, workPath, type Work } from '../src/data/work';
import { projectWorlds } from '../src/data/projects';
import type { ProjectMedia } from '../src/types';
import { caseNotes } from '../src/data/caseNotes';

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

function RaceComparison() {
  return (
    <figure className="comparison">
      <figcaption>Regular passengers’ wait in the simulation</figcaption>
      <p>95th percentile · Four turnstiles at Sahil and two at Icherisheher</p>
      {[['Nearest entrance', 8.69], ['Fixed signs', 2.45]].map(([label, value]) => (
        <div key={label}>
          <span>{label}</span><b>{value} min</b>
          <i aria-hidden="true" style={{ width: `${Number(value) * 10}%` }} />
        </div>
      ))}
      <p>Mean across runs. The 95th percentile is the wait that 95% of regular passengers stayed within in a run.</p>
    </figure>
  );
}

function galleryFor(work: Work): readonly ProjectMedia[] {
  const captures = projectWorlds.find(project => project.id === work.scene)?.media;
  if (captures?.length) {
    // The cover is the gameplay frame, while the game demo starts with its menu.
    const first = captures.find(photo => photo.src === work.cover);
    return first ? [first, ...captures.filter(photo => photo !== first)] : captures;
  }
  return [{
    alt: work.alt, caption: work.title, width: 1400,
    height: work.scene === 'raceflow' ? 890 : 875,
    src: work.cover, srcSet: `${work.small} 680w, ${work.cover} 1400w`, avifSrcSet: '',
  }];
}

function articlePage(work: Work, index: number, stylesheet: string, script: string) {
  const notes = caseNotes[work.slug];
  if (!notes) throw new Error(`No case study for ${work.slug}`);
  const photos = galleryFor(work);
  const cover = photos[0]!;
  const allProjects = '/?project=' + encodeURIComponent(work.slug) + '#work';
  const previous = selectedWork[(index + selectedWork.length - 1) % selectedWork.length]!;
  const next = selectedWork[(index + 1) % selectedWork.length]!;
  const title = `${work.title} — ${work.field} by ${name}`;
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
        <link rel="stylesheet" href={stylesheet} />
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
        <header><a className="name" href="/">{name}</a><a href={allProjects}>All projects</a><a href="/#contact">Contact ↗</a></header>
        <main>
          <article>
            <div className="intro">
              <span className="label">{work.field}　/　{work.tech}</span>
              <h1>{work.title}</h1>
              <p className="lead">{work.description}</p>
              <nav aria-label="Project links">
                {work.scene && <a href={`/#${work.scene}`}>Try it on my site ↓</a>}
                {work.demo && <a href={work.demo}>{work.scene === 'trendyol' ? 'Open Telegram' : 'Open demo'} ↗</a>}
                <a href={repositoryUrl(work)}>GitHub ↗</a>
              </nav>
            </div>
            <figure className="cover">
              <button type="button" data-view-photo="" aria-haspopup="dialog" aria-label={'Open full view of ' + work.title} disabled>
                <img src={cover.src} srcSet={cover.srcSet} sizes="(min-width: 1100px) 56vw, 92vw" alt={work.alt} width={cover.width} height={cover.height} />
              </button>
              <figcaption>
                {work.slug === 'baku-raceflow' ? <span>Map © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></span> : <span>{work.field}</span>}
                <button type="button" data-view-photo="" aria-haspopup="dialog" disabled>Full size <span aria-hidden="true">⤢</span></button>
              </figcaption>
            </figure>
            <section className="reading">
              <div>
                <h2>{work.question}</h2>
                <p className="label">My role</p>
                <p>{notes.role}</p>
              </div>
              <div>
                <h3>What I built</h3><p>{notes.approach}</p>
                <h3>What changed</h3><p>{notes.result}</p>
                <h3>Scope</h3><p>{notes.scope}</p>
                {work.slug === 'baku-raceflow' && <RaceComparison />}
                <a className="proof" href={notes.proof.href}>{notes.proof.label} ↗</a>
              </div>
            </section>
          </article>
          <div className="adjacent">
            <a href={workPath(previous)} rel="prev" className="next"><span className="label">Previous project</span><span>← {previous.title}</span></a>
            <a href={workPath(next)} rel="next" className="next"><span className="label">Next project</span><span>{next.title} →</span></a>
          </div>
        </main>
        <footer><a href={allProjects}>← All projects</a>{contact}</footer>
        <div id="reader-gallery" data-photos={JSON.stringify(photos)} />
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
// is readable without JavaScript. The standalone viewer shares no WebGL code.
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
          const page = articlePage(selectedWork[index]!, index, '/src/reader.css', '/src/reader.tsx');
          res.end(await server.transformIndexHtml(path!, page));
        } catch (error) { next(error); }
      });
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const css = Object.keys(bundle).find(key => /\/reader-[\w-]+\.css$/.test(key));
        if (!css) this.error('Missing reader stylesheet');
        const script = Object.values(bundle).find(file => file.type === 'chunk' && file.isEntry && file.name === 'gallery');
        if (!script) this.error('Missing reader gallery');
        selectedWork.forEach((work, index) => {
          this.emitFile({ type: 'asset', fileName: workPath(work).slice(1) + 'index.html', source: articlePage(work, index, '/' + css, '/' + script.fileName) });
        });
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() });
      },
    },
  };
}
