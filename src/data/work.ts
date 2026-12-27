import type { Locale } from '../i18n';
import { portfolioPath } from '../i18n/paths';
import type { ProjectTheme } from '../types';

export type DemoId = 'raceflow' | 'abb' | 'shadowops' | ProjectTheme;

export interface Work {
  slug: string;
  title: string;
  field: string;
  tech: string;
  summary: string;
  question: string;
  description: string;
  cover: string;
  small: string;
  alt: string;
  repository: string;
  demo?: string;
  scene: DemoId;
}

export const selectedWork: readonly Work[] = [
  {
    slug: 'baku-raceflow',
    title: 'Baku RaceFlow',
    field: 'Metro simulation',
    tech: 'Python · SimPy',
    summary: 'I simulated 3,000 race fans walking to two metro stations in Baku.',
    question: 'Could a longer walk mean a shorter wait?',
    description: 'I modelled the walk and the queue at two Baku metro stations after the Grand Prix, comparing 27 ways to direct spectators and open turnstiles.',
    cover: '/media/field/raceflow.webp',
    small: '/media/field/raceflow-small.webp',
    alt: 'Map of spectator routes to Sahil and Icherisheher in Baku RaceFlow',
    repository: 'baku-raceflow',
    demo: 'https://raceflow.kamilkerimov.com/',
    scene: 'raceflow',
  },
  {
    slug: 'abb-digital-documents',
    title: 'ABB Digital Documents',
    field: 'Banking prototype',
    tech: 'Figma · JavaScript',
    summary: 'A banking prototype that follows one request from the customer to the reviewer.',
    question: 'What happens after you send the form?',
    description: 'I built a seven-step document request in Azerbaijani and a review desk in English for a Baku Design Academy prototype.',
    cover: '/media/field/abb.webp',
    small: '/media/field/abb-small.webp',
    alt: 'The Azerbaijani document selection screen in the ABB prototype',
    repository: 'abb-digital-documents-demo',
    scene: 'abb',
    demo: 'https://kamilkerimov.com/abb-digital-documents-demo/#/documents',
  },
  {
    slug: 'shadowops',
    title: 'ShadowOps',
    field: 'Workflow automation',
    tech: 'AI · Playwright',
    summary: 'Show the browser a task once. Check the steps it suggests before it runs them.',
    question: 'Who gets the final say when AI repeats your work?',
    description: 'I built a tool that turns a browser demonstration into a proposed workflow. A person reviews the steps before the tool can run them.',
    cover: '/media/field/shadowops.webp',
    small: '/media/field/shadowops-small.webp',
    alt: 'ShadowBank demo showing payment disputes in ShadowOps',
    repository: 'shadowops',
    scene: 'shadowops',
    demo: 'https://shadowops.kamilkerimov.com/#interactive',
  },
  {
    slug: 'nar-patisserie',
    title: 'Nar Patisserie',
    field: 'Storefront',
    tech: 'React · React Router',
    summary: 'Find a cake by flavour and come back later to the same basket.',
    question: 'Can you find a cake by taste alone?',
    description: 'I built a React storefront where you can search by ingredient, save a favourite and come back to the same basket.',
    cover: '/media/nar/home-1440.webp',
    small: '/media/nar/home-720.webp',
    alt: 'Nar Patisserie storefront with the featured chocolate cake',
    repository: 'nar-patisserie',
    demo: 'https://kamilkerimov.com/nar-patisserie/',
    scene: 'nar',
  },
  {
    slug: 'trendyol-price-tracker',
    title: 'Trendyol Price Tracker',
    field: 'Telegram bot',
    tech: 'Python · SQLite',
    summary: 'A Telegram bot that watches prices and respects your quiet hours.',
    question: 'Can I track several prices in one chat?',
    description: 'I built a Telegram bot that tracks price changes, keeps a history and checks your target and quiet hours before sending an alert.',
    cover: '/media/trendyol/logo-960.webp',
    small: '/media/trendyol/logo-560.webp',
    alt: 'Price Tracker for Trendyol logo',
    repository: 'trendyol-price-tracker',
    demo: 'https://t.me/trendyolpw_bot',
    scene: 'trendyol',
  },
  {
    slug: 'blaster',
    title: 'Blaster',
    field: 'Arcade game',
    tech: 'Python · Pygame',
    summary: 'An arcade game that replays the last five seconds so you can see what went wrong.',
    question: 'What went wrong in the last five seconds?',
    description: 'I built a desktop arcade game with a replay after each defeat, packaged it for Windows and made a short browser version for this portfolio.',
    cover: '/riven-orbit/start-menu.webp',
    small: '/riven-orbit/start-menu.webp',
    alt: 'Blaster: Riven Orbit title screen with the Vanguard ship',
    repository: 'blaster-game',
    scene: 'blaster',
  },
];

export const workPath = (work: Work) => `/work/${work.slug}/`;
export const repositoryUrl = (work: Work) => `https://github.com/kar1m0vf/${work.repository}`;

export function workFromPath(path: string) {
  return selectedWork.find(work => workPath(work) === portfolioPath(path));
}

export const workIndexPath = (work: Work) => `/?project=${encodeURIComponent(work.slug)}#work`;
export const caseStudyTitle = (work: Work) => `${work.title} — ${work.field} by Kamil Kerimov`;

/** Routing keeps a single canonical Work reference. Localize its copy, not the object. */
export type WorkCopy = Pick<Work, 'field' | 'summary' | 'question' | 'description' | 'alt'>;

const russianWork = {
  raceflow: {
    field: 'Пассажиропоток',
    summary: 'Я смоделировал, как 3 000 болельщиков идут от трассы к двум станциям бакинского метро.',
    question: 'Можно ли пройти чуть дальше, чтобы меньше стоять в очереди?',
    description: 'Я смоделировал путь зрителей до двух станций метро после Гран-при Баку и очереди к турникетам. Я сравнил 27 вариантов: куда направлять зрителей и сколько турникетов открывать.',
    alt: 'Карта маршрутов зрителей к станциям «Сахил» и «Ичеришехер» в Baku RaceFlow',
  },
  abb: {
    field: 'Банковский прототип',
    summary: 'Одна заявка с двух сторон: клиент заказывает выписку, сотрудник банка её проверяет.',
    question: 'Что происходит с заявкой после отправки?',
    description: 'Для прототипа в Baku Design Academy я сделал форму заказа документов из семи шагов на азербайджанском и рабочий экран сотрудника банка на английском.',
    alt: 'Выбор документа в азербайджанском интерфейсе прототипа ABB',
  },
  shadowops: {
    field: 'Автоматизация задач',
    summary: 'Один раз покажите, как выполнить задачу в браузере. Проверьте предложенные шаги до запуска.',
    question: 'За кем последнее слово, когда ИИ повторяет ваши действия?',
    description: 'Я сделал инструмент, который превращает показанные в браузере действия в план. Сначала человек проверяет шаги, и только потом инструмент может их выполнить.',
    alt: 'Демо ShadowBank в ShadowOps: экран оспаривания платежей',
  },
  nar: {
    field: 'Интернет-магазин',
    summary: 'Найдите торт по вкусу. Выбранные десерты останутся в корзине, даже если закрыть вкладку.',
    question: 'Как найти торт, если знаешь только вкус?',
    description: 'Я сделал на React витрину кондитерской: здесь можно искать по ингредиентам, сохранять любимые десерты и возвращаться к своей корзине.',
    alt: 'Витрина Nar Patisserie с шоколадным тортом на главной странице',
  },
  trendyol: {
    field: 'Telegram-бот',
    summary: 'Бот следит за ценами и не тревожит вас в тихие часы.',
    question: 'Можно ли следить за ценами на несколько товаров в одном чате?',
    description: 'Я сделал Telegram-бота, который отслеживает цены и ведёт их историю. Прежде чем отправить уведомление, он проверяет, снизилась ли цена до нужной и не начались ли тихие часы.',
    alt: 'Логотип бота Price Tracker for Trendyol',
  },
  blaster: {
    field: 'Аркада',
    summary: 'После поражения игра повторяет последние пять секунд: можно увидеть, где вы ошиблись.',
    question: 'Что пошло не так за последние пять секунд?',
    description: 'Я разработал аркаду с повтором после каждого поражения, собрал её для Windows и сделал короткую браузерную версию для портфолио.',
    alt: 'Стартовое меню Blaster: Riven Orbit для ПК с кораблём Vanguard',
  },
} as const satisfies Record<DemoId, WorkCopy>;

export function workCopy(work: Work, locale: Locale): WorkCopy {
  return locale === 'ru' ? russianWork[work.scene] : work;
}

/** Only these two standalone project sites have a verified English/Russian switch. */
export function liveDemoHref(work: Work, locale: Locale): string | undefined {
  if (locale !== 'ru' || !work.demo || (work.scene !== 'shadowops' && work.scene !== 'raceflow')) return work.demo;
  const link = new URL(work.demo);
  link.searchParams.set('lang', 'ru');
  return link.href;
}
