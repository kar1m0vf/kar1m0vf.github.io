import { workCopy, type Work } from './work';
import type { Locale } from '../i18n';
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

// These are the actual 1280×720 desktop release frames, already used by
// the Riven chapter. Share their source URLs so the browser can reuse the decode.
const rivenMedia = (file: string, alt: string, caption: string): ProjectMedia => ({
  src: `/riven-orbit/${file}.webp`,
  srcSet: `/riven-orbit/${file}.webp 1280w`,
  avifSrcSet: '', width: 1280, height: 720, alt, caption,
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
        { id: 'memory', label: 'Price', detail: 'Read the sample price.' },
        { id: 'rule', label: 'Match', detail: 'Compare it with your target.' },
        { id: 'attention', label: 'Protect', detail: 'Check quiet hours before delivery.' },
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
      rivenMedia('ship-selection', 'Riven Orbit ship selection with Interceptor, Vanguard and Lancer', 'Hangar · Choose a ship'),
      rivenMedia('pincer', 'Riven Orbit Pincer encounter with two wings approaching from opposite sides', 'Wave 01 · Pincer formation'),
      rivenMedia('carrier-corridor', 'Riven Orbit boss phase two with a safe corridor between threatened lanes', 'Boss · Shifting corridor'),
    ],
  },
] as const;

// These screenshots belong only to the case-study lightbox, not to projectWorlds
// (whose media are shared with the interactive demos and the home loader).
const caseGalleryExtras: Partial<Record<Work['scene'], readonly ProjectMedia[]>> = {
  blaster: [
    rivenMedia('escort', 'Riven Orbit Escort Relay formation with four shield links to escorts', 'Wave 01 · Escort relay'),
    rivenMedia('carrier-core', 'Riven Orbit boss phase two with the exposed core and a temporary attack window', 'Boss · Exposed core'),
  ],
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

type MediaCopy = readonly [alt: string, caption: string];
const ruMedia: Record<string, MediaCopy> = {
  'nar/home': ['Главная страница кондитерской Nar Patisserie', 'Главная · Знакомство с кондитерской'],
  'nar/catalog': ['Каталог десертов Nar Patisserie', 'Каталог · Поиск и фильтры'],
  'nar/product': ['Карточка десерта в Nar Patisserie', 'Карточка товара · Выбор и покупка'],
  'trendyol/logo': ['Логотип бота Price Tracker for Trendyol', 'Логотип проекта'],
  'riven-orbit/start-menu': ['Стартовое меню Blaster: Riven Orbit с кораблём Vanguard', 'Главное меню · Начало игры'],
  'riven-orbit/ship-selection': ['Выбор корабля в Riven Orbit: Interceptor, Vanguard и Lancer', 'Ангар · Выбор корабля'],
  'riven-orbit/pincer': ['Первая волна Riven Orbit: два крыла противника заходят с разных сторон', 'Волна 01 · Клещи'],
  'riven-orbit/carrier-corridor': ['Вторая фаза босса Riven Orbit: безопасный проход между опасными полосами', 'Босс · Смещающийся коридор'],
  'riven-orbit/escort': ['Четыре щитовых связи соединяют ретранслятор с кораблями эскорта', 'Волна 01 · Эскорт ретранслятора'],
  'riven-orbit/carrier-core': ['Вторая фаза босса Riven Orbit: ядро открыто для атаки', 'Босс · Открытое ядро'],
  'case/raceflow/nearest-station': ['Модель Baku RaceFlow на 30-й минуте: если зрители выбирают ближайшую станцию, у входа на «Сахил» в очереди 102 человека.', 'Ближайшая станция · Очередь на 30-й минуте'],
  'case/raceflow/queue-routing': ['Модель Baku RaceFlow на 30-й минуте: при выборе маршрута с учётом очередей на станции «Сахил» ждут 46 человек, на «Ичеришехер» — 13.', 'Маршрут с учётом очередей · 30-я минута'],
  'case/shadowops/workflow-overview': ['Архив ShadowOps: записанные действия, этапы сценария и проверенный тестовый спор DSP-1002.', 'Сценарий · Обзор демонстрационного прогона'],
  'case/shadowops/dispute-confirmed': ['Тестовый спор SIM-1002 в ShadowOps: платёж найден, в журнале зафиксировано подтверждение оператора.', 'Спор подтверждён · Тестовые данные'],
  'case/nar/favorites': ['В избранном Nar Patisserie клубничный чизкейк, макароны и айс-латте.', 'Избранное · Сохранённые десерты'],
  'case/nar/basket': ['В корзине Nar Patisserie три позиции. Видны количество каждого товара и общая сумма заказа.', 'Корзина · Количество и сумма'],
};
function ruPhoto(photo: ProjectMedia): ProjectMedia {
  const family = photo.src.replace(/^\//, '').replace(/^media\//, '').replace(/(?:-\d+)?\.webp$/, '');
  const entry = ruMedia[family];
  return entry ? { ...photo, alt: entry[0], caption: entry[1] } : photo;
}
function ruWorld(world: ProjectWorld): ProjectWorld {
  // Keep asset URLs, workflow IDs, repositories and numeric parameters identical in both languages.
  const common = {
    ...world,
    links: world.links.map(link => ({ ...link, label: link.href.includes('github.com') ? 'Открыть репозиторий' : world.id === 'trendyol' ? 'Открыть бота' : 'Открыть демо' })),
    media: world.media.map(ruPhoto),
  };
  switch (world.id) {
    case 'nar': return {
      ...common, loopLabel: 'React · Демо магазина', statement: 'Найдите торт по составу.',
      description: 'Я сделал магазин, где можно найти десерт по вкусу, сравнить ингредиенты и сохранить понравившееся. Даже если закрыть вкладку, корзина дождётся вашего возвращения.',
      flow: ['Найти', 'Отфильтровать', 'Выбрать', 'Сохранить', 'Вернуться'],
      decision: 'Избранное и количество товаров в корзине сохраняются в браузере. Переход на другую страницу или перезагрузка не сбрасывают выбор.',
      role: 'Фронтенд · Компоненты · Маршрутизация · Состояние',
    };
    case 'trendyol': return {
      ...common, loopLabel: 'Python · Telegram-бот', statement: 'Пусть цена сама вас найдёт.',
      description: 'Бот проверяет товар по ссылке и записывает его цену. Выберите целевую цену и тихие часы: демо покажет, когда бот отправил бы сообщение.',
      flow: ['Ссылка', 'Нормализация', 'Запись', 'Проверка', 'Решение', 'Отправка'],
      decision: 'Я разделил проверку и уведомление: бот собирает историю цен в фоне, а сообщение отправляет по правилам, которые задал пользователь.',
      releaseNote: 'История цен, тихие часы, групповые уведомления, диагностика, резервные копии и четыре языка превратили разовый скрипт в сервис.',
      role: 'Разработка продукта · Автоматизация на Python · Хранение данных · Сопровождение',
      ...(world.observatory && { observatory: { ...world.observatory,
        title: 'Проверка цены', instruction: 'Задайте цену и посмотрите, что произойдёт.', sampleLabel: 'Интерактивное демо · Условные цены',
        gates: [
          { id: 'memory', label: 'Цена', detail: 'Считываем цену из примера.' },
          { id: 'rule', label: 'Сравнение', detail: 'Сравниваем цену с заданной вами.' },
          { id: 'attention', label: 'Тихие часы', detail: 'Проверяем тихие часы перед отправкой.' },
        ],
      } }),
    };
    case 'blaster': return {
      ...common, loopLabel: 'Blaster · Python и Pygame', statement: 'Ещё один раунд?',
      description: 'Я сделал аркаду для Windows, в которой после поражения можно пересмотреть последние пять секунд. Здесь можно сыграть в короткую браузерную версию на 15 секунд, а потом познакомиться с оригиналом.',
      flow: ['Ввод', 'Состояние', 'Волна', 'Босс', 'Новая попытка', 'Сохранение'],
      decision: 'Игра масштабируется из одного поля 16:9. Расположение элементов и управление не зависят от разрешения экрана, а настройки и рекорды сохраняются между запусками.',
      releaseNote: 'Скрипт PowerShell запускает проверки, собирает исполняемый файл с помощью PyInstaller, упаковывает его в ZIP и вычисляет контрольные суммы SHA-256.',
      role: 'Настольное приложение · Игровая логика · Тестирование · Сборка',
    };
  }
}

let localizedWorlds: readonly ProjectWorld[] | undefined;
export function projectWorldsFor(locale: Locale = 'en'): readonly ProjectWorld[] {
  return locale === 'ru' ? (localizedWorlds ??= projectWorlds.map(ruWorld)) : projectWorlds;
}

function localCapture(project: 'raceflow' | 'shadowops', name: string, width: number, height: number, alt: string, caption: string): ProjectMedia {
  const src = `/media/case/${project}/ru-${name}.webp`;
  return { src, srcSet: `${src} ${width}w`, avifSrcSet: '', width, height, alt, caption };
}

// Real paired captures of the projects' Russian interfaces. Identical logical
// frame order lets the gallery keep its current selection while switching EN/RU.
const russianCaseGalleries: Partial<Record<Work['scene'], readonly ProjectMedia[]>> = {
  raceflow: [
    localCapture('raceflow', 'cover', 1400, 890, 'Карта RaceFlow на 20-й минуте: 29 человек в очереди у «Сахила», 6 у «Ичеришехер».', 'Фиксированное разделение · Карта маршрутов'),
    localCapture('raceflow', 'nearest', 1440, 960, 'Модель Baku RaceFlow на 30-й минуте: если зрители выбирают ближайшую станцию, у входа на «Сахил» в очереди 102 человека.', 'Ближайшая станция · Очередь на 30-й минуте'),
    localCapture('raceflow', 'queue', 1440, 960, 'Модель Baku RaceFlow на 30-й минуте: при выборе маршрута с учётом очередей на станции «Сахил» ждут 46 человек, на «Ичеришехер» — 13.', 'Маршрут с учётом очередей · 30-я минута'),
  ],
  shadowops: [
    localCapture('shadowops', 'cover', 1400, 908, 'Русский интерфейс ShadowOps: тестовый платёж на $48,50 найден, обращение на проверке.', 'Сверка платежа · Тестовый сценарий'),
    localCapture('shadowops', 'workflow', 1440, 900, 'История демо ShadowOps: записанные действия, этапы сценария и результат тестового спора DSP-1002.', 'Сценарий · Обзор демонстрационного прогона'),
    localCapture('shadowops', 'confirmed', 1440, 1225, 'Тестовый спор SIM-1002 в ShadowOps: платёж найден, в открытом журнале зафиксировано подтверждение оператора.', 'Спор подтверждён · Тестовые данные'),
  ],
};

export function galleryFor(work: Work, locale: Locale = 'en'): readonly ProjectMedia[] {
  if (locale === 'ru') {
    const localized = russianCaseGalleries[work.scene];
    if (localized) return localized;
  }
  const captures = projectWorldsFor(locale).find(project => project.id === work.scene)?.media;
  // Present the native desktop game in play order, without adding its title
  // capture to the interactive chapter's shared assets.
  if (work.scene === 'blaster') {
    const menu = rivenMedia('start-menu', 'Blaster: Riven Orbit title screen with the Vanguard ship', 'Main menu · Start the run');
    const frames = [...(captures ?? []), ...(caseGalleryExtras.blaster ?? [])];
    const ordered = [menu, ...['ship-selection', 'pincer', 'escort', 'carrier-corridor', 'carrier-core']
      .map(file => frames.find(photo => photo.src === `/riven-orbit/${file}.webp`))
      .filter((photo): photo is ProjectMedia => Boolean(photo))];
    return locale === 'ru' ? ordered.map(ruPhoto) : ordered;
  }
  const cover = captures?.find(photo => photo.src === work.cover);
  const existing = captures?.length
    ? cover ? [cover, ...captures.filter(photo => photo !== cover)] : captures
    : [{
      alt: workCopy(work, locale).alt, caption: work.title, width: 1400,
      height: work.scene === 'raceflow' ? 890 : 875,
      src: work.cover, srcSet: `${work.small} 680w, ${work.cover} 1400w`, avifSrcSet: '',
    }];
  const extras = caseGalleryExtras[work.scene];
  return extras ? [...existing, ...(locale === 'ru' ? extras.map(ruPhoto) : extras)] : existing;
}
