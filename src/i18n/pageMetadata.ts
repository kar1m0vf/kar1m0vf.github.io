import { repositoryUrl, workCopy, workPath, type DemoId, type Work } from '../data/work';
import type { Locale } from './index';
import { localizedPath } from './paths';

export const origin = 'https://kamilkerimov.com';
const authorName = 'Kamil Kerimov';
const authorAliases = ['Kamil Karimov', 'Камиль Керимов', 'Kamil Kərimov', 'kar1m0vf'];
// Public GitHub profile photograph; the portfolio's existing OG image is a brand
// poster, not a portrait. Linking the actual avatar does not load it in the UI.
const authorImage = 'https://avatars.githubusercontent.com/u/188918175?v=4';
const authorProfiles = [
  'https://github.com/kar1m0vf',
  'https://www.linkedin.com/in/kamil-kerimov',
  'https://t.me/kar1m0vf',
  'https://www.behance.net/e9b03494',
];
const home = {
  en: {
    title: 'Kamil Kerimov | React & Python Software Engineer in Baku',
    description: 'Kamil Kerimov is a software engineer in Baku, Azerbaijan. Explore six case studies in React, Python automation, AI workflows, simulation and game development.',
    shareTitle: 'Kamil Kerimov | Developer Portfolio',
    shareDescription: 'Explore six interactive projects by Kamil Kerimov, from metro crowd simulation and AI workflow automation to web applications and an arcade game.',
    shortDescription: 'React interfaces, Python automation and interactive software projects by Kamil Kerimov in Baku, Azerbaijan.',
    alt: 'Kamil Kerimov monogram poster: software engineer, React interfaces and Python automation',
  },
  ru: {
    title: 'Камиль Керимов | Разработчик React и Python в Баку',
    description: 'Камиль Керимов — разработчик из Баку. Портфолио: React, Python, автоматизация с ИИ, моделирование пассажиропотока и разработка игр.',
    shareTitle: 'Камиль Керимов | Портфолио разработчика',
    shareDescription: 'Шесть интерактивных проектов: моделирование очередей в метро, автоматизация с ИИ, веб-приложения и аркадная игра.',
    shortDescription: 'Интерфейсы на React, автоматизация на Python и интерактивные проекты Камиля Керимова из Баку.',
    alt: 'Обложка портфолио Камиля Керимова: монограмма, React и автоматизация на Python',
  },
} as const;

// SEO copy is separate from the artwork, project titles, and authored case
// content. These names and capabilities reflect the current public projects.
type SearchCopy = { title: string; description: string };
const searchCopy = {
  raceflow: {
    name: 'Baku RaceFlow',
    en: {
      title: 'Baku RaceFlow – Metro Crowd Simulation | Kamil Kerimov',
      description: 'Academic Python and SimPy model of post-race metro queues in Baku, comparing 27 routing and turnstile scenarios for 3,000 spectators.',
    },
    ru: {
      title: 'Baku RaceFlow – моделирование пассажиропотока | Камиль Керимов',
      description: 'Учебная модель на Python и SimPy: 3 000 зрителей после Гран-при Баку, две станции метро и сравнение 27 сценариев распределения потока.',
    },
  },
  abb: {
    name: 'ABB Digital Documents',
    en: {
      title: 'ABB Digital Documents – Banking Prototype | Kamil Kerimov',
      description: 'Baku Design Academy frontend case study: a bilingual banking document-request prototype, reviewer dashboard and simulated payment flows.',
    },
    ru: {
      title: 'ABB Digital Documents – банковский прототип | Камиль Керимов',
      description: 'Учебный прототип Baku Design Academy: заказ банковских документов на азербайджанском, панель проверки на английском и симуляция оплаты.',
    },
  },
  shadowops: {
    name: 'ShadowOps AI',
    en: {
      title: 'ShadowOps AI – Browser Workflow Automation | Kamil Kerimov',
      description: 'Local-first browser automation with recorded tasks, AI-assisted workflow compilation, human approval and Playwright replay. Public demo uses synthetic banking data.',
    },
    ru: {
      title: 'ShadowOps AI – автоматизация действий в браузере | Камиль Керимов',
      description: 'Локальная автоматизация действий в браузере: запись, построение сценария с ИИ, проверка человеком и повтор через Playwright. Демо использует тестовые данные.',
    },
  },
  nar: {
    name: 'Nar Patisserie',
    en: {
      title: 'Nar Patisserie – React Storefront | Kamil Kerimov',
      description: 'React storefront demo for a patisserie, with ingredient search, filters, product pages, saved favorites and a persistent cart.',
    },
    ru: {
      title: 'Nar Patisserie – интернет-магазин на React | Камиль Керимов',
      description: 'Демо интернет-магазина кондитерской на React: поиск по ингредиентам, фильтры, карточки товаров, избранное и сохранение корзины.',
    },
  },
  trendyol: {
    name: 'Price Tracker for Trendyol',
    en: {
      title: 'Price Tracker for Trendyol – Telegram Bot | Kamil Kerimov',
      description: 'Independent Python and SQLite Telegram bot for tracking Trendyol product prices, storing price history and sending configurable alerts with quiet hours.',
    },
    ru: {
      title: 'Price Tracker for Trendyol – Telegram-бот | Камиль Керимов',
      description: 'Независимый Telegram-бот на Python и SQLite для отслеживания цен на Trendyol, хранения истории и гибкой настройки уведомлений с тихими часами.',
    },
  },
  blaster: {
    name: 'Blaster: Riven Orbit',
    en: {
      title: 'Blaster: Riven Orbit – Pygame Arcade Shooter | Kamil Kerimov',
      description: 'Windows arcade shooter built in Python and Pygame with three ships, enemy formations, boss fights and a five-second death replay.',
    },
    ru: {
      title: 'Blaster: Riven Orbit – аркада на Pygame | Камиль Керимов',
      description: 'Аркадный шутер для Windows на Python и Pygame: три корабля, вражеские формации, бои с боссами и повтор последних пяти секунд после поражения.',
    },
  },
} as const satisfies Record<DemoId, { name: string; en: SearchCopy; ru: SearchCopy }>;

export function pageMetadata(locale: Locale, project?: Work) {
  const canonical = pageURL(locale, project);
  if (!project) return { ...home[locale], type: 'website', canonical, image: origin + '/media/field/kamil-kerimov.webp' };
  const copy = searchCopy[project.scene][locale];
  return { ...copy, shareTitle: copy.title, shareDescription: copy.description,
    shortDescription: copy.description, alt: workCopy(project, locale).alt,
    type: 'article', canonical, image: origin + project.cover };
}

export function pageURL(locale: Locale, project?: Work) {
  return origin + localizedPath(project ? workPath(project) : '/', locale);
}

export function pageAlternates(project?: Work) {
  return { en: pageURL('en', project), ru: pageURL('ru', project), 'x-default': pageURL('en', project) };
}

/** Keep one public Person and WebSite identity across both language versions. */
export function pageSchema(locale: Locale, project?: Work) {
  const meta = pageMetadata(locale, project);
  const personID = origin + '/#person';
  const websiteID = origin + '/#website';
  const person = {
    '@type': 'Person', '@id': personID,
    name: authorName, alternateName: authorAliases, url: origin + '/',
    image: authorImage,
    jobTitle: locale === 'ru' ? 'Разработчик программного обеспечения' : 'Software Engineer',
    description: home[locale].shortDescription,
    affiliation: { '@type': 'CollegeOrUniversity', name: 'Azerbaijan State Oil and Industry University' },
    homeLocation: { '@type': 'Place', name: 'Baku, Azerbaijan' },
    sameAs: authorProfiles,
    knowsAbout: ['React', 'TypeScript', 'Python', 'Frontend Development', 'QA Automation', 'Software Testing', 'Three.js'],
    mainEntityOfPage: [
      { '@id': pageURL('en') + '#profile' },
      { '@id': pageURL('ru') + '#profile' },
    ],
  };
  if (project) {
    const webpageID = meta.canonical + '#webpage';
    const breadcrumbID = meta.canonical + '#breadcrumb';
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article', '@id': meta.canonical + '#article',
          headline: project.title, name: meta.title, description: meta.description,
          url: meta.canonical, image: meta.image, author: person,
          about: { '@type': 'SoftwareSourceCode', name: searchCopy[project.scene].name, codeRepository: repositoryUrl(project) },
          inLanguage: locale, mainEntityOfPage: { '@id': webpageID },
        },
        {
          '@type': 'WebPage', '@id': webpageID, url: meta.canonical, name: meta.title,
          inLanguage: locale, isPartOf: { '@id': websiteID }, breadcrumb: { '@id': breadcrumbID },
        },
        {
          // The project list lives on Home, not a fictional /work/ index page.
          '@type': 'BreadcrumbList', '@id': breadcrumbID,
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: locale === 'ru' ? 'Портфолио' : 'Portfolio', item: pageURL(locale) },
            { '@type': 'ListItem', position: 2, name: project.title, item: meta.canonical },
          ],
        },
      ],
    };
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      person,
      {
        '@type': 'WebSite', '@id': websiteID, url: origin + '/', name: authorName,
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
