import { caseStudyTitle, repositoryUrl, workCopy, workPath, type Work } from '../data/work';
import type { Locale } from './index';
import { localizedPath } from './paths';

export const origin = 'https://kamilkerimov.com';
const home = {
  en: {
    title: 'Kamil Kerimov — React & Python Software Engineer in Baku',
    description: 'Kamil Kerimov, software engineer in Baku, Azerbaijan. Explore React frontends, Python automation and six projects, from a Telegram price tracker to Baku RaceFlow.',
    shareTitle: 'Kamil Kerimov — React & Python Software Engineer',
    shareDescription: 'Six interactive demos by Kamil Kerimov. Explore metro queues in Baku, review a banking request and try a Python price tracker.',
    shortDescription: 'React interfaces, Python automation and interactive projects by Kamil Kerimov in Baku, Azerbaijan.',
    alt: 'Kamil Kerimov — Software Engineer, React interfaces and Python automation',
  },
  ru: {
    title: 'Камиль Керимов — разработчик React и Python в Баку',
    description: 'Портфолио Камиля Керимова: интерфейсы на React, автоматизация на Python и шесть проектов. Попробуйте симуляцию бакинского метро и бота для отслеживания цен.',
    shareTitle: 'Камиль Керимов — разработчик React и Python',
    shareDescription: 'Шесть интерактивных демо: сравните очереди в бакинском метро, проверьте банковскую заявку или проследите, как меняется цена товара.',
    shortDescription: 'Интерфейсы на React, автоматизация на Python и интерактивные проекты Камиля Керимова из Баку.',
    alt: 'Камиль Керимов, разработчик интерфейсов на React и инструментов автоматизации на Python',
  },
} as const;

export function pageMetadata(locale: Locale, project?: Work) {
  const canonical = pageURL(locale, project);
  if (!project) return { ...home[locale], type: 'website', canonical, image: origin + '/media/field/kamil-kerimov.webp' };
  const copy = workCopy(project, locale);
  const title = locale === 'en' ? caseStudyTitle(project) : `${project.title} — проект Камиля Керимова`;
  return { title, description: copy.description, shareTitle: title, shareDescription: copy.description,
    shortDescription: copy.description, alt: copy.alt, type: 'article', canonical, image: origin + project.cover };
}

export function pageURL(locale: Locale, project?: Work) {
  return origin + localizedPath(project ? workPath(project) : '/', locale);
}

export function pageAlternates(project?: Work) {
  return { en: pageURL('en', project), ru: pageURL('ru', project), 'x-default': pageURL('en', project) };
}

/** Keep a single Person and WebSite identity across both language versions. */
export function pageSchema(locale: Locale, project?: Work) {
  const meta = pageMetadata(locale, project);
  const personID = origin + '/#person';
  const websiteID = origin + '/#website';
  const name = 'Kamil Kerimov';
  const alternateName = ['Kamil Karimov', 'Камиль Керимов', 'kar1m0vf'];
  if (project) return {
    '@context': 'https://schema.org', '@type': 'Article',
    headline: project.title, description: meta.description, url: meta.canonical, image: meta.image,
    author: { '@type': 'Person', '@id': personID, name, alternateName, url: origin + '/' },
    about: { '@type': 'SoftwareSourceCode', name: project.title, codeRepository: repositoryUrl(project) },
    inLanguage: locale,
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person', '@id': personID, name, alternateName, url: origin + '/',
        mainEntityOfPage: { '@id': meta.canonical + '#profile' },
        jobTitle: locale === 'ru' ? 'Разработчик программного обеспечения' : 'Software Engineer',
        affiliation: { '@type': 'CollegeOrUniversity', name: 'Azerbaijan State Oil and Industry University' },
        homeLocation: { '@type': 'Place', name: 'Baku, Azerbaijan' },
        sameAs: ['https://github.com/kar1m0vf', 'https://www.linkedin.com/in/kamil-kerimov', 'https://t.me/kar1m0vf'],
        knowsAbout: ['React', 'TypeScript', 'Python', 'Frontend Development', 'QA Automation', 'Software Testing', 'Three.js'],
      },
      {
        '@type': 'WebSite', '@id': websiteID, url: origin + '/', name,
        description: home[locale].shortDescription, inLanguage: ['en', 'ru'],
        author: { '@id': personID },
      },
      {
        '@type': 'ProfilePage', '@id': meta.canonical + '#profile', url: meta.canonical,
        name: meta.title, inLanguage: locale, isPartOf: { '@id': websiteID },
        mainEntity: { '@id': personID },
      },
    ],
  };
}

export function schemaJSON(locale: Locale, project?: Work) {
  return JSON.stringify(pageSchema(locale, project)).replace(/</g, '\\u003c');
}

/** Static and interactive documents use the same metadata and language URLs. */
export function updatePageMetadata(locale: Locale, project?: Work) {
  const meta = pageMetadata(locale, project);
  document.title = meta.title;
  const write = (key: 'name' | 'property', value: string, content: string) => {
    const element = document.head.querySelector<HTMLMetaElement>(`meta[${key}="${value}"]`) ?? document.createElement('meta');
    if (!element.isConnected) {
      element.setAttribute(key, value);
      element.content = content;
      document.head.append(element);
    } else if (element.content !== content) element.content = content;
  };
  const writeLink = (rel: string, href: string, hreflang?: string) => {
    const selector = hreflang ? 'link[rel="alternate"][hreflang="' + hreflang + '"]' : 'link[rel="' + rel + '"]';
    const element = document.head.querySelector<HTMLLinkElement>(selector) ?? document.createElement('link');
    element.rel = rel;
    if (hreflang) element.hreflang = hreflang;
    if (element.href !== href) element.href = href;
    if (!element.isConnected) document.head.append(element);
  };
  writeLink('canonical', meta.canonical);
  for (const [language, href] of Object.entries(pageAlternates(project))) writeLink('alternate', href, language);
  const schema = document.head.querySelector<HTMLScriptElement>('script[type="application/ld+json"]') ?? document.createElement('script');
  schema.type = 'application/ld+json';
  schema.textContent = schemaJSON(locale, project);
  if (!schema.isConnected) document.head.append(schema);

  write('name', 'description', meta.description);
  write('name', 'robots', 'index, follow');
  write('property', 'og:type', meta.type);
  write('property', 'og:title', meta.shareTitle);
  write('property', 'og:description', meta.shareDescription);
  write('property', 'og:url', meta.canonical);
  write('property', 'og:image', meta.image);
  write('property', 'og:image:alt', meta.alt);
  if (project) {
    document.head.querySelector('meta[property="og:image:width"]')?.remove();
    document.head.querySelector('meta[property="og:image:height"]')?.remove();
  } else {
    write('property', 'og:image:width', '1200');
    write('property', 'og:image:height', '630');
  }
  write('name', 'twitter:card', 'summary_large_image');
  write('name', 'twitter:title', meta.shareTitle);
  write('name', 'twitter:description', meta.shortDescription);
  write('name', 'twitter:image', meta.image);
}
