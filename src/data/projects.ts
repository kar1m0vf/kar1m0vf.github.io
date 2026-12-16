import type { Work } from './work';
import type { ProjectMedia, ProjectWorld } from '../types';

const responsiveMedia = (
  family: string,
  widths: readonly number[],
  alt: string,
  caption: string,
  width: number,
  height: number,
): ProjectMedia => ({
  alt,
  avifSrcSet: widths.map((size) => `/media/${family}-${size}.avif ${size}w`).join(', '),
  caption,
  height,
  src: `/media/${family}-${widths.at(-1)}.webp`,
  srcSet: widths.map((size) => `/media/${family}-${size}.webp ${size}w`).join(', '),
  width,
});

export const projectWorlds: readonly ProjectWorld[] = [
  {
    id: 'nar',
    index: '01',
    title: 'Nar Patisserie',
    loopLabel: 'React · Storefront demo',
    statement: 'Find a cake by what’s in it.',
    description:
      'I built a shop where you can search by flavour, compare ingredients and save a shortlist. Close the tab and your basket is still there when you return.',
    flow: ['Discover', 'Narrow', 'Choose', 'Save', 'Return'],
    decision:
      'State should follow intent. Favourites and cart quantities persist, so route changes and reloads do not erase the customer’s choices.',
    role: 'Frontend development · Component structure · Routing · State',
    stack: ['React', 'React Router', 'Vite', 'JavaScript', 'CSS', 'localStorage'],
    theme: 'nar',
    links: [
      { label: 'View live demo', href: 'https://kamilkerimov.com/nar-patisserie/', kind: 'primary' },
      { label: 'Open repository', href: 'https://github.com/kar1m0vf/nar-patisserie', kind: 'secondary' },
    ],
    media: [
      responsiveMedia('nar/home', [720, 960, 1440], 'Nar Patisserie home page', 'Home · Brand introduction', 1440, 1000),
      responsiveMedia('nar/catalog', [720, 960, 1440], 'Nar Patisserie product catalog', 'Catalog · Search and filters', 1440, 1000),
      responsiveMedia('nar/product', [720, 960, 1440], 'Nar Patisserie product details page', 'Product · Detail and purchase flow', 1440, 1000),
    ],
  },
  {
    id: 'trendyol',
    index: '02',
    title: 'Trendyol Price Tracker',
    loopLabel: 'Python · Telegram bot',
    statement: 'Let the price come to you.',
    description:
      'My bot follows a product link and records its price. Choose a target and quiet hours below to see when it would send you a message.',
    flow: ['Link', 'Normalize', 'Remember', 'Check', 'Decide', 'Deliver'],
    decision:
      'I separated observation from interruption: background checks collect data; personal rules decide when the system should speak.',
    releaseNote:
      'Persistent history, quiet hours, grouped delivery, diagnostics, backups, and four locales make it a service rather than a one-off script.',
    role: 'Product engineering · Python automation · Persistence · Operations',
    stack: ['Python', 'aiogram 3', 'SQLite / SQL', 'APScheduler', 'pytest'],
    theme: 'trendyol',
    links: [
      { label: 'Open repository', href: 'https://github.com/kar1m0vf/trendyol-price-tracker', kind: 'primary' },
      { label: 'Open live bot', href: 'https://t.me/trendyolpw_bot', kind: 'secondary' },
    ],
    media: [
      responsiveMedia('trendyol/logo', [560, 960], 'Price Tracker for Trendyol project logo', 'Project identity', 960, 960),
    ],
    observatory: {
      title: 'Try a price check',
      instruction: 'Set your target. See what happens.',
      sampleLabel: 'Interactive demo · illustrative prices',
      simulation: {
        currentPrice: 1099,
        previousPrice: 1159,
        targetPrice: 1130,
        min: 1000,
        max: 1350,
        step: 1,
        time: '23:40',
      },
      gates: [
        { id: 'memory', label: 'Remember', detail: 'Save the new price.' },
        { id: 'rule', label: 'Match', detail: 'Compare it with your target.' },
        { id: 'attention', label: 'Protect', detail: 'Check quiet hours before delivery.' },
      ],
      facts: [
        { label: 'Remember', detail: 'SQLite keeps watchlists, settings, migrations, indexes, and price history durable.' },
        { label: 'Observe', detail: 'Scheduled checks use locking, batches, caching, and network limits to control external work.' },
        { label: 'Decide', detail: 'Target, drop, range, percentage, interval, pause, and quiet-hour rules control delivery.' },
      ],
    },
  },
  {
    id: 'blaster',
    index: '03',
    title: 'Blaster',
    loopLabel: 'Blaster · Python and Pygame',
    statement: 'One more round?',
    description:
      'I built a Windows arcade game that replays the five seconds before a loss. Try the 15-second browser version here, then explore the original.',
    flow: ['Input', 'State', 'Wave', 'Boss', 'Retry', 'Persist'],
    decision:
      'One scaled 16:9 game surface keeps controls and layout consistent across desktop resolutions, while settings and highscores survive between runs.',
    releaseNote:
      'A PowerShell release flow runs checks, packages the executable with PyInstaller, assembles a ZIP, and generates SHA256 checksums.',
    role: 'Desktop application · Runtime logic · Testing · Packaging',
    stack: ['Python 3.11', 'Pygame', 'JSON', 'pytest', 'PyInstaller', 'PowerShell'],
    theme: 'blaster',
    links: [
      { label: 'Open repository', href: 'https://github.com/kar1m0vf/blaster-game', kind: 'primary' },
    ],
    media: [
      responsiveMedia('blaster/menu', [640, 1280], 'Blaster main menu', 'Launch · Main menu', 1280, 720),
      responsiveMedia('blaster/battle', [640, 1280], 'Blaster wave gameplay', 'Gameplay · Neon Belt', 1280, 720),
      responsiveMedia('blaster/boss', [640, 1280], 'Blaster boss battle', 'Combat · Boss phase', 1280, 720),
    ],
  },
] as const;

// These screenshots belong only to the case-study lightbox, not to projectWorlds
// (whose media are shared with the interactive demos and the home loader).
const caseGalleryExtras: Partial<Record<Work['scene'], readonly ProjectMedia[]>> = {
  raceflow: [
    responsiveMedia('case/raceflow/nearest-station', [720, 1440], 'Baku RaceFlow simulation at 30 minutes: 102 people queue at Sahil when spectators use the nearest station', 'Nearest station · Simulated queue at 30:00', 1440, 960),
    responsiveMedia('case/raceflow/queue-routing', [720, 1440], 'Baku RaceFlow simulation at 30 minutes with queue-aware routing: 46 people queue at Sahil and 13 at Icherisheher', 'Queue-aware routing · Simulated queue at 30:00', 1440, 960),
  ],
  shadowops: [
    responsiveMedia('case/shadowops/workflow-overview', [720, 1440], 'ShadowOps archive overview showing recorded actions, workflow steps and verified synthetic dispute DSP-1002', 'Workflow · Demo run overview', 1440, 900),
    responsiveMedia('case/shadowops/dispute-confirmed', [720, 1440], 'ShadowOps dark demo showing confirmed synthetic dispute SIM-1002, matched payment details, and operator approval in the scenario log', 'Dispute confirmed · Synthetic demo', 1440, 1191),
  ],
  nar: [
    responsiveMedia('case/nar/favorites', [720, 1440], 'Nar Patisserie shortlist with strawberry cheesecake, macarons and iced latte', 'Favorites · Saved shortlist', 1440, 900),
    responsiveMedia('case/nar/basket', [720, 1440], 'Nar Patisserie cart with three product lines, editable quantities and an order total', 'Basket · Quantities and totals', 1440, 1000),
  ],
};

export function galleryFor(work: Work): readonly ProjectMedia[] {
  const captures = projectWorlds.find(project => project.id === work.scene)?.media;
  // The Blaster cover is the gameplay frame, while its embedded demo starts with the menu.
  const cover = captures?.find(photo => photo.src === work.cover);
  const existing = captures?.length
    ? cover ? [cover, ...captures.filter(photo => photo !== cover)] : captures
    : [{
      alt: work.alt, caption: work.title, width: 1400,
      height: work.scene === 'raceflow' ? 890 : 875,
      src: work.cover, srcSet: `${work.small} 680w, ${work.cover} 1400w`, avifSrcSet: '',
    }];
  const extras = caseGalleryExtras[work.scene];
  return extras ? [...existing, ...extras] : existing;
}
