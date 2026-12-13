export type SiteSectionId =
  | 'top'
  | 'work'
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
    keywords: ['work', 'portfolio', 'projects', 'raceflow', 'abb', 'shadowops'],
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
    control: { accent: 'nar', index: '04', label: 'Nar Patisserie' },
    href: '#nar',
    id: 'nar',
    index: '04',
    keywords: ['frontend', 'react', 'storefront', 'interface'],
    label: 'Nar',
    theme: 'nar',
  },
  {
    control: { accent: 'tracker', index: '05', label: 'Price Tracker' },
    href: '#trendyol',
    id: 'trendyol',
    index: '05',
    keywords: ['python', 'automation', 'telegram', 'signal'],
    label: 'Trendyol',
    theme: 'trendyol',
  },
  {
    control: { accent: 'blaster', index: '06', label: 'Blaster' },
    href: '#blaster',
    id: 'blaster',
    index: '06',
    keywords: ['pygame', 'runtime', 'game', 'testing'],
    label: 'Blaster',
    theme: 'blaster',
  },
  {
    control: { accent: 'neutral', index: '07', label: 'Contact' },
    href: '#contact',
    id: 'contact',
    index: '07',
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
