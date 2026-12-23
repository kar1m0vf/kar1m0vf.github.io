import type { Locale } from '../i18n';

export type SiteSectionId =
  | 'top'
  | 'work'
  | 'raceflow'
  | 'abb'
  | 'shadowops'
  | 'nar'
  | 'trendyol'
  | 'blaster'
  | 'journey'
  | 'contact';

export type SiteSectionTheme = 'blue' | 'nar' | 'trendyol' | 'blaster';
export type KControlAccent = 'neutral' | 'nar' | 'tracker' | 'blaster';

export interface KControlSectionMeta {
  accent: KControlAccent;
  index: string;
  label: string;
}

export interface SiteSection {
  control?: KControlSectionMeta;
  href: `#${SiteSectionId}`;
  id: SiteSectionId;
  index: string;
  keywords: readonly string[];
  label: string;
  theme: SiteSectionTheme;
}

export const siteSections = [
  {
    control: { accent: 'neutral', index: '01', label: 'Start' },
    href: '#top',
    id: 'top',
    index: '01',
    keywords: ['home', 'intro', 'kamil'],
    label: 'Start',
    theme: 'blue',
  },
  {
    control: { accent: 'neutral', index: '02', label: 'All projects' },
    href: '#work',
    id: 'work',
    index: '02',
    keywords: ['work', 'portfolio', 'projects'],
    label: 'Work',
    theme: 'blue',
  },
  {
    control: { accent: 'neutral', index: '03', label: 'About' },
    href: '#journey',
    id: 'journey',
    index: '03',
    keywords: ['about', 'education', 'experience', 'timeline', 'baku'],
    label: 'About',
    theme: 'blue',
  },
  {
    control: { accent: 'neutral', index: '04', label: 'Baku RaceFlow' },
    href: '#raceflow',
    id: 'raceflow',
    index: '04',
    keywords: ['raceflow', 'metro', 'simulation'],
    label: 'RaceFlow',
    theme: 'blue',
  },
  {
    control: { accent: 'neutral', index: '05', label: 'ABB Digital Documents' },
    href: '#abb',
    id: 'abb',
    index: '05',
    keywords: ['abb', 'banking', 'documents'],
    label: 'ABB',
    theme: 'blue',
  },
  {
    control: { accent: 'neutral', index: '06', label: 'ShadowOps' },
    href: '#shadowops',
    id: 'shadowops',
    index: '06',
    keywords: ['shadowops', 'automation', 'playwright'],
    label: 'ShadowOps',
    theme: 'blue',
  },
  {
    control: { accent: 'nar', index: '07', label: 'Nar Patisserie' },
    href: '#nar',
    id: 'nar',
    index: '07',
    keywords: ['frontend', 'react', 'storefront', 'interface'],
    label: 'Nar',
    theme: 'nar',
  },
  {
    control: { accent: 'tracker', index: '08', label: 'Price Tracker' },
    href: '#trendyol',
    id: 'trendyol',
    index: '08',
    keywords: ['python', 'automation', 'telegram', 'signal'],
    label: 'Trendyol',
    theme: 'trendyol',
  },
  {
    control: { accent: 'blaster', index: '09', label: 'Blaster' },
    href: '#blaster',
    id: 'blaster',
    index: '09',
    keywords: ['pygame', 'runtime', 'game', 'testing'],
    label: 'Blaster',
    theme: 'blaster',
  },
  {
    control: { accent: 'neutral', index: '10', label: 'Contact' },
    href: '#contact',
    id: 'contact',
    index: '10',
    keywords: ['email', 'telegram', 'github', 'linkedin'],
    label: 'Contact',
    theme: 'blue',
  },
] as const satisfies readonly SiteSection[];

export type KControlSection = SiteSection & { control: KControlSectionMeta };

export const kControlSections = siteSections.filter(
  (section): section is (typeof siteSections)[number] & KControlSection => 'control' in section,
);

export function resolveKControlSection(activeSection: SiteSectionId): SiteSectionId {
  return activeSection;
}

const sectionLabelsRu: Partial<Record<SiteSectionId, { rail?: string; menu?: string }>> = {
  top: { rail: 'Начало', menu: 'Начало' },
  work: { rail: 'Проекты', menu: 'Все проекты' },
  journey: { rail: 'Обо мне', menu: 'Обо мне' },
  trendyol: { menu: 'Трекер цен' },
  contact: { rail: 'Контакты', menu: 'Контакты' },
};

/** Keep project identities intact; only navigation copy changes language. */
export function siteSectionLabel(section: SiteSection, locale: Locale, placement: 'rail' | 'menu') {
  const original = placement === 'menu' ? section.control?.label ?? section.label : section.label;
  return locale === 'ru' ? sectionLabelsRu[section.id]?.[placement] ?? original : original;
}
