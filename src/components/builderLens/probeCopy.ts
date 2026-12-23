import type { Locale } from '../../i18n';

// Measurements are sampled and pinned in their original units. Translation is
// the last step: changing language never changes a comparison or a live probe.
const fields = {
  routing: ['Routing', 'Маршрут'], gates: ['Gates', 'Турникеты'], meanP95: ['Mean p95', 'Среднее p95'],
  phase: ['Phase', 'Состояние'], period: ['Period', 'Период'], transactions: ['Transactions', 'Операции'],
  stage: ['Stage', 'Этап'], human: ['Human', 'Решение'], record: ['Record', 'Запись'],
  route: ['Route', 'Экран'], quantity: ['Quantity', 'Количество'], favorite: ['Favorite', 'Избранное'],
  match: ['Price ≤ target', 'Цена ≤ цели'], quiet: ['Quiet', 'Тихие часы'], check: ['Check', 'Проверка'],
  wave: ['Wave', 'Волна'], hull: ['Hull', 'Корпус'], cssPixels: ['CSS px', 'Размер в CSS, px'],
  candidate: ['Candidate', 'Файл'], active: ['Active', 'Выбрана'], panels: ['Panels', 'Панели'],
  inert: ['Inert', 'Без фокуса'], index: ['Index', 'Индекс'], project: ['Project', 'Проект'],
  cameraZ: ['Camera Z', 'Камера Z'], pathReveal: ['Path reveal', 'Видимая часть пути'],
  model: ['Model', 'Модель'], linkFocus: ['Link focus / hover', 'Фокус / наведение'],
  gap: ['Gap', 'Интервал'], spin: ['Spin', 'Поворот'],
} as const;

export type FieldId = keyof typeof fields;
export const field = (id: FieldId, value: string) => ({ id, value });
export const fieldLabel = (locale: Locale, id: FieldId) => fields[id][locale === 'ru' ? 1 : 0];

const prose: Record<string, string> = {
  'Queue pressure': 'Ожидание в очереди', 'Precomputed simulation': 'Результаты симуляции',
  'Measurement protocol': 'Методика измерений',
  'Only routing changes. Rank regular riders’ waits inside each run, then average the 32 p95s. Pooling riders would weight busier runs more.':
    'Меняется только маршрут. В каждом прогоне считаю 95-й процентиль ожидания обычных пассажиров, затем усредняю 32 результата. Если объединить все очереди, более загруженные прогоны получат больший вес.',
  'Statement lifecycle': 'Как формируется выписка', 'Synthetic account': 'Модель банковского счёта', 'State transitions': 'Переходы между состояниями',
  'Approval kept the period intact. Start over resets both the phase and the period to the 30-day draft.':
    'После подтверждения период не меняется. Если начать заново, снова откроется черновик за 30 дней.',
  'The state is a pair: phase and period. Edit period returns to draft without losing the selected range or its transaction count.':
    'Состояние задают два параметра: этап и период. При редактировании выписка возвращается в черновик, но сохраняет выбранный период и число операций.',
  'Approval gate': 'Подтверждение операции', 'Synthetic dispute': 'Учебный спор по операции', 'Dispute states': 'Этапы обработки спора',
  'Human approval gates the first change. Reject the proposal to take the zero-write branch.':
    'До подтверждения запись не меняется. Отклоните предложение и проверьте, что изменений нет.',
  'Rejection ends this branch before the first write. Start over to test a lost confirmation.':
    'После отказа сценарий завершается без записи. Начните заново, чтобы проверить, что произойдёт при потере подтверждения.',
  'A missing acknowledgement is not a failed write. Read the record before retrying.':
    'Если подтверждение не пришло, это ещё не значит, что запись не удалась. Прежде чем повторить операцию, прочитайте запись.',
  'The read found the flag already set. A blind retry could repeat the change.':
    'Проверка показала: флаг уже установлен. Без чтения записи можно было бы выполнить операцию повторно.',
  'Waiting for the dispute demo.': 'Ожидаем данные демо.',
  'State lifetime': 'Что сохраняется', 'Browser demo': 'Демо в браузере', 'State & storage': 'Состояние и хранилище',
  'Returning to Shop resets quantity to 1. The favorite uses localStorage when available; otherwise it lives only in React state.':
    'При возврате в магазин количество сбрасывается до 1. Избранное сохраняется в localStorage. Если хранилище недоступно, выбор остаётся только в состоянии React.',
  'Alert predicate': 'Условие уведомления', 'Sample prices': 'Пример цен', 'Sample decision tree': 'Логика проверки',
  'Above target, the sample stops at comparison. The quiet-hours gate is never reached and no alert is sent.':
    'Если цена выше цели, проверка на этом заканчивается. До проверки тихих часов дело не доходит, уведомление не отправляется.',
  'This sample checks price before quiet hours. The real scheduler skips the fetch during quiet hours instead of queuing an alert.':
    'В демо сначала сравнивается цена, затем проверяются тихие часы. В самом боте планировщик в тихие часы пропускает запрос цены и не ставит уведомление в очередь.',
  'Collision window': 'Защита от повторного урона', 'Browser game · 15 s': 'Браузерная игра · 15 с', 'Collision guards': 'Обработка столкновений',
  'In the browser build, losing one hull point blocks further damage for 850 ms of simulation time. Overlapping hits cannot drain the hull in one tick.':
    'После попадания корабль теряет одну единицу прочности и на 850 мс игрового времени становится неуязвимым. Даже несколько одновременных попаданий не могут уничтожить его за один такт.',
  'Image selection': 'Выбор изображения',
  'Resize the window. The browser picks a source from the responsive image set, and may reuse a larger file it has already cached.':
    'Измените размер окна. Браузер сам подберёт изображение нужного размера, но может взять и более крупную версию, если она уже в кэше.',
  'Tab state': 'Состояние вкладок',
  'Switch tabs. The selected panel stays in the accessibility tree. The other panels keep their layout but cannot receive focus. The selection is saved on the current history entry.':
    'Переключите вкладку. В дереве доступности останется только выбранная панель. Остальные сохранят место в макете, но не получат фокус. Выбор сохраняется в текущей записи истории браузера.',
  'Scene selection': 'Выбор сцены', 'Shared WebGL surface': 'Общий холст WebGL', 'Project index': 'Список проектов',
  'Switch projects. The selected index drives both the caption and the model. A single cropped canvas follows the page, so the last rendered frame still scrolls with the text.':
    'Переключите проект. Один индекс выбирает и подпись, и модель. Общий холст обрезается по области сцены и движется вместе со страницей: даже последний отрисованный кадр прокручивается вместе с текстом.',
  'The selected index drives the image and the caption together.':
    'Одним индексом выбираются и изображение, и его подпись.',
  'Match cut': 'Совмещение кадров', 'Passage preview': 'Переход между сценами', 'Scroll · 3D to SVG': 'Прокрутка · из 3D в SVG', 'Static chapter': 'Статичная сцена',
  'Scroll through the tunnel, then reverse. The bracket tracks the projected light, not the whole tunnel. On tall screens the final aperture aligns with the SVG origin (346, 149).':
    'Прокрутите тоннель вперёд, а затем назад. Рамка следует за проекцией огня, а не за всем тоннелем. На высоком экране просвет в конце совмещается с точкой (346; 149) на SVG-карте.',
  'The static passage skips the camera flight. Its text and onward link remain available.':
    'В статичной версии камера не летит по тоннелю. Текст и ссылка на следующую сцену остаются доступны.',
  'Lancer departure': 'Вылет Lancer', 'Three.js · input': 'Three.js · управление', 'Contact': 'Контакты', 'Original Lancer sprite': 'Исходный спрайт Lancer',
  'Hover or focus a contact link with motion enabled. The Lancer banks gently toward the input. A bevelled center rail, swept fins and one amber engine come from the original game’s ship.':
    'При включённой анимации наведите курсор на ссылку или выберите её клавишей Tab. Lancer слегка накренится в её сторону. Скос центрального ребра, отведённые назад крылья и один янтарный двигатель повторяют корабль из игры.',
  'A still rendered from the same Lancer model preserves the departure silhouette without WebGL.':
    'Без WebGL здесь кадр с той же моделью Lancer: силуэт корабля остаётся прежним.',
  'Monogram': 'Монограмма', 'Three.js · local coordinates': 'Three.js · локальные координаты', 'Entry renderer': 'Отрисовка заставки',
  'Separate the seven slices of the K. Gap is measured in scene units between layer origins. Spin tracks horizontal input. Scroll to see how the entry changes phase.':
    'Раздвиньте семь слоёв буквы K. Интервал показывает расстояние между началами координат соседних слоёв в единицах сцены. Движение по горизонтали поворачивает букву, а прокрутка меняет этап заставки.',
  'The cutaway controls require the active 3D renderer. A static vector is used if the canvas is unavailable.':
    'Раздвинуть слои можно только при активной 3D-сцене. Если холст недоступен, вместо неё показывается векторное изображение.',
};

export const probeText = (locale: Locale, value: string) =>
  locale === 'ru' ? prose[value] ?? value : value;

// File names and machine identifiers are evidence; never alter them as prose.
const statuses: Record<string, string> = {
  'Fixed signs': 'По указателям', 'Nearest': 'Ближайший вход',
  draft: 'Черновик', review: 'На проверке', issued: 'Готова', paused: 'Пауза',
  verified: 'Проверено', rejected: 'Отклонено', pending: 'Ожидается', unknown: 'Неизвестно',
  approved: 'Одобрено', untouched: 'Без изменений', '1 flag': '1 флаг',
  Shop: 'Магазин', Menu: 'Меню', Cake: 'Торт', saved: 'Сохранено', off: 'Выкл.', on: 'Вкл.',
  true: 'Да', false: 'Нет', idle: 'Ожидание', checking: 'Проверка', held: 'Отложено',
  memory: 'Сохранено', released: 'Отправлено', read: 'Чтение', compare: 'Сравнение',
  'quiet gate': 'Тихие часы', preview: 'Предпросмотр', BOSS: 'Босс',
  ready: 'Готово', loading: 'Загрузка', running: 'Игра идёт', complete: 'Завершено', failed: 'Поражение', error: 'Ошибка',
  still: 'Без движения', fallback: 'Без WebGL', monogram: 'Монограмма', unfold: 'Раскрытие', passage: 'Переход',
  'riven-vanguard': 'Полёт Vanguard', 'riven-departure': 'Вылет Lancer', arrival: 'Прибытие',
  gallery: 'Галерея', about: 'Обо мне', connections: 'Тоннель', enter: 'Вход', through: 'Пролёт', clearing: 'Выход', signal: 'Сигнал',
  raceflow: 'Baku RaceFlow', abb: 'ABB Digital Documents', shadowops: 'ShadowOps', nar: 'Nar Patisserie', trendyol: 'Trendyol', blaster: 'Blaster',
};

export function valueText(locale: Locale, id: FieldId, value: string): string {
  if (locale === 'en') return value;
  if (id === 'candidate') return value === 'Selecting…' ? 'Выбор…' : value;
  if (value.includes(' → ')) return value.split(' → ').map(v => valueText(locale, id, v)).join(' → ');
  if (id === 'model') return value;
  if (id === 'active' && value.startsWith('index ')) return value.replace('index ', 'индекс ');
  if (id === 'favorite' && value === 'off') return 'Нет';
  if (id === 'stage' && value === 'paused') return 'Приостановлено';
  if (id === 'stage' && value === 'draft') return 'Предложение';
  if (id === 'phase' && value === 'ready') return 'Готово';
  if (statuses[value]) return statuses[value]!;
  return value.replace(/^(\+|−|-)?(\d+)\.(\d+)/, '$1$2,$3')
    .replace(/ min$/, ' мин').replace(/ days$/, ' дн.').replace(/ u$/, ' ед.');
}

export const pixelText = (locale: Locale, value: string) => locale === 'ru'
  ? value.replace(' CSS → ', ' CSS-пикс. → ').replace(' buffer px', ' пикс. буфера') : value;
