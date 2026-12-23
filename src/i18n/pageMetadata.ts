import { caseStudyTitle, workCopy, workPath, type Work } from '../data/work';
import type { Locale } from './index';

const origin = 'https://kamilkerimov.com';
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
  if (!project) return { ...home[locale], type: 'website', canonical: origin + '/', image: origin + '/media/field/kamil-kerimov.webp' };
  const copy = workCopy(project, locale);
  const title = locale === 'en' ? caseStudyTitle(project) : `${project.title} — проект Камиля Керимова`;
  return { title, description: copy.description, shareTitle: title, shareDescription: copy.description,
    shortDescription: copy.description, alt: copy.alt, type: 'article', canonical: origin + workPath(project), image: origin + project.cover };
}

/** Query-based localization runs in-place. The static host serves the same English
 * HTML for both URLs; keep one canonical, do not advertise separate hreflang pages. */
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
  write('name', 'description', meta.description);
  write('property', 'og:type', meta.type);
  write('property', 'og:title', meta.shareTitle);
  write('property', 'og:description', meta.shareDescription);
  write('property', 'og:url', meta.canonical);
  write('property', 'og:image', meta.image);
  write('property', 'og:image:alt', meta.alt);
  write('name', 'twitter:title', meta.shareTitle);
  write('name', 'twitter:description', meta.shortDescription);
  write('name', 'twitter:image', meta.image);
}
