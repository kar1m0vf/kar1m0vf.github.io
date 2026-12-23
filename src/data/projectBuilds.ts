import type { Locale } from '../i18n';
import type { ProjectBuildLayer, ProjectBuildStory } from '../types';
import type { DemoId } from './work';

function github(repo: string, branch = 'main') {
  return (label: string, path: string) => ({
    label,
    href: 'https://github.com/kar1m0vf/' + repo + '/blob/' + branch + '/' + path,
  });
}

const raceflow = github('baku-raceflow');
const abb = github('abb-digital-documents-demo');
const shadowops = github('shadowops');
const nar = github('nar-patisserie');
const tracker = github('trendyol-price-tracker', 'refactor-bot-structure');
const blaster = github('blaster-game');

export const projectBuilds: Record<DemoId, ProjectBuildStory> = {
  raceflow: {
    title: 'The metro queue model',
    layers: [
      {
        name: 'Demand',
        label: 'Start times',
        detail: 'The model splits spectator departures into four 15-minute groups: 55%, 25%, 15% and 5%.',
        points: ['These are scenario assumptions, not observed station arrivals.'],
        proof: '80% leave the circuit in the first half hour. Walking time shifts when they reach a queue.',
        stack: [{ name: 'Python', purpose: 'Schedules each departure and walk to the station.' }],
        source: raceflow('Read the experiment (RU)', 'reports/lw10.md'),
      },
      {
        name: 'Queue',
        label: 'Gate capacity',
        detail: 'Fans and regular passengers join one line per station. The first person in line gets the next free gate.',
        points: ['When arrival times tie, the lower passenger number comes first.'],
        proof: 'Trace the pair (arrival time, passenger number) from the queue into the gate assignment.',
        stack: [{ name: 'SimPy', purpose: 'Limits simultaneous crossings to the number of open gates.' }],
        source: raceflow('Trace the queue in Python', 'des_model.py#L150-L195'),
      },
      {
        name: 'P95',
        label: 'Wait times',
        detail: 'For each run, sort the waits of regular passengers who joined in the first hour. Take the value at rank ceil(0.95 × n).',
        points: ['Average the per-run percentiles, not all passenger waits in one pool.'],
        proof: 'With 21 waits, the 20th shortest is the 95th percentile.',
        stack: [{ name: 'Nearest rank', purpose: 'Selects an actual simulated wait without interpolation.' }],
        source: raceflow('Read the measurement protocol (RU)', 'reports/lw10_protocol.md'),
      },
    ],
  },
  abb: {
    title: 'Inside the document prototype',
    layers: [
      {
        name: 'Orders',
        label: 'Saved details',
        detail: 'The prototype restores each saved order with separate statement settings for each account.',
        points: ['Duplicate account IDs count once. An invalid custom date range falls back to one month.'],
        proof: 'In getOrders, follow a custom period through the date check to the restored account details.',
        stack: [{ name: 'JavaScript Set', purpose: 'Removes duplicate IDs while preserving account order.' }],
        source: abb('Inspect order restoration', 'js/store.js#L16-L20'),
      },
      {
        name: 'Review',
        label: 'Status lookup',
        detail: 'The orders view looks up each document’s review status by order ID. If there is no matching review, it keeps the saved order.',
        points: ['A successful demo payment does not mean a reviewer approved the document.'],
        proof: 'Compare the payment badge with the document status in the two branches of ordersView.',
        stack: [{ name: 'Array.find', purpose: 'Pairs each order with its matching review record.' }],
        source: abb('Compare the two views', 'js/views/orders.js'),
      },
      {
        name: 'Export',
        label: 'Page layout',
        detail: 'The prototype draws each page in the browser, then embeds it as an image in the PDF.',
        points: ['Rows that would cross the lower margin start on a new page. The text is part of the image.'],
        proof: 'Each 1190 × 1684 pixel image fills a 595 × 842 point page.',
        stack: [{ name: 'Canvas and pdf-lib', purpose: 'Canvas draws the text. The PDF library loads only on download.' }],
        source: abb('Inspect the PDF export', 'js/services/pdf.js'),
      },
    ],
  },
  shadowops: {
    title: 'Synthetic dispute checks',
    layers: [
      {
        name: 'Match',
        label: 'Test records',
        detail: 'The demo checks a request against a synthetic payment record before it can show a confirmed dispute.',
        points: ['A missing payment and a payment belonging to someone else both fail the match.'],
        proof: 'The test pairs two requests with the same sample payment. Only one matches.',
        stack: [{ name: 'Node test runner', purpose: 'Compares known sample records without contacting a bank.' }],
        source: shadowops('Read the matching tests', 'web/src/demo/syntheticBank.test.ts'),
      },
      {
        name: 'Chat',
        label: 'Case context',
        detail: 'The read-only assistant distinguishes the payment status from the dispute status for the same demo request.',
        points: ['If the conversation switches to another request, the previous screen status no longer applies.'],
        proof: 'In the test, Sam’s payment is settled and his dispute is created. Alex’s dispute status stays unknown.',
        stack: [{ name: 'TypeScript', purpose: 'Represents the current demo request and its on-screen phase.' }],
        source: shadowops('Read the conversation tests', 'web/src/demo/demo-context.test.ts#L61-L87'),
      },
      {
        name: 'Archive',
        label: 'Event order',
        detail: 'The archive checks a recorded demonstration against its expected sequence of events and confirmed outcome.',
        points: ['A correct final amount alone cannot establish that the events are in order.'],
        proof: 'The test reverses the events in a copy of the record. Validation fails.',
        stack: [{ name: 'Archive schema', purpose: 'Checks the saved record without replaying any actions.' }],
        source: shadowops('Inspect the archive tests', 'web/src/demo/archive.test.ts#L8-L31'),
      },
    ],
  },
  nar: {
    title: 'Storefront state',
    layers: [
      {
        name: 'Search',
        label: 'Filter order',
        detail: 'The catalog filters by category and favorites before searching the remaining items by name, taste and ingredients.',
        points: ['A search with only spaces leaves the other filters in place.'],
        proof: 'Compare the results of a word with and without surrounding spaces. The list should be identical.',
        stack: [{ name: 'JavaScript arrays', purpose: 'Sort a working copy without changing the original product order.' }],
        source: nar('Trace the catalog filters', 'src/pages/Catalog.jsx#L8-L46'),
      },
      {
        name: 'Basket',
        label: 'Totals',
        detail: 'The storefront looks up each basket item in the catalog and multiplies the current unit price by the quantity.',
        points: ['If a saved ID no longer exists in the catalog, it contributes neither items nor cost.'],
        proof: 'Two units of the same product occupy one row but add two to the item count.',
        stack: [{ name: 'React state', purpose: 'Keeps the basket above the routes so page changes preserve it.' }],
        source: nar('Inspect the basket totals', 'src/App.jsx'),
      },
      {
        name: 'Saved',
        label: 'ID recovery',
        detail: 'The favorites hook reads a saved list, converts each ID to a number and keeps only finite values.',
        points: ['Malformed JSON or a value that is not a list restores an empty selection.'],
        proof: 'Given ["7", "cake"], the hook keeps only the numeric ID 7.',
        stack: [{ name: 'localStorage', purpose: 'Persists favorite IDs in this browser between visits.' }],
        source: nar('Inspect the favorites hook', 'src/hooks/useFavorites.js'),
      },
    ],
  },
  trendyol: {
    title: 'Inside the scheduled bot',
    layers: [
      {
        name: 'Timing',
        label: 'Quiet hours',
        detail: 'The demo compares sample prices. The actual bot checks quiet hours before fetching a price for that subscription.',
        points: ['It skips that scheduled check rather than queuing an alert for the morning.'],
        proof: 'Follow the early skip in the scheduler before it looks up the product price.',
        stack: [{ name: 'Python', purpose: 'Applies each subscription’s time window before network work begins.' }],
        source: tracker('Trace the scheduled check', 'bot.py#L3304-L3321'),
      },
      {
        name: 'Fetch',
        label: 'Shared lookup',
        detail: 'When several checks request the same product at once, they can share a single lookup already in progress.',
        points: ['The first request is still waiting, so there is no completed result to reuse yet.'],
        proof: 'The test starts five requests together and counts one call to the product reader.',
        stack: [{ name: 'asyncio', purpose: 'Lets concurrent callers wait for the same result.' }],
        source: tracker('Read the concurrency test', 'tests/test_product_fetch_service.py#L90-L115'),
      },
      {
        name: 'Alert',
        label: 'Text fallback',
        detail: 'If sending a photo times out, the notification service tries a text-only Telegram message.',
        points: ['The test checks the fallback attempt, not delivery to someone’s phone.'],
        proof: 'A mock photo timeout triggers a call to send_message.',
        stack: [{ name: 'AsyncMock', purpose: 'Simulates a timeout without sending a real notification.' }],
        source: tracker('Inspect the timeout test', 'tests/test_notification_system.py#L118-L147'),
      },
    ],
  },
  blaster: {
    title: 'The desktop game',
    layers: [
      {
        name: 'Input',
        label: 'Coordinates',
        detail: 'The desktop game scales a 16:9 playfield to fit the window and maps the pointer back to game coordinates.',
        points: ['Clicks in the black bars fall outside the playable area.'],
        proof: 'A click at the center of the window maps to the center of the playfield at any scale.',
        stack: [{ name: 'Pygame Rect', purpose: 'Defines the same visible bounds for drawing and input.' }],
        source: blaster('Trace the coordinate mapping', 'blaster/main.py#L253-L304'),
      },
      {
        name: 'Lives',
        label: 'Hit timing',
        detail: 'After a collision, the game gives the player a short window in which another hit cannot cost a life.',
        points: ['The test sets this window to one second and checks both sides of the deadline.'],
        proof: 'A hit at 10.0 seconds costs one life. A hit at 10.2 does not. At 11.1 the next hit counts.',
        stack: [{ name: 'Python test fixture', purpose: 'Supplies timestamps directly instead of waiting in real time.' }],
        source: blaster('Read the timing test', 'tests/test_combat.py#L47-L67'),
      },
      {
        name: 'Build',
        label: 'File integrity',
        detail: 'The Windows release script runs tests by default, packages the game and calculates separate hashes for the executable and ZIP.',
        points: ['A matching hash checks file contents, not the identity of the publisher.'],
        proof: 'Compare each downloaded file with its own SHA-256 entry, not the other file’s checksum.',
        stack: [{ name: 'PowerShell and PyInstaller', purpose: 'The script coordinates the build. PyInstaller bundles the executable.' }],
        source: blaster('Inspect the release script', 'scripts/build_release.ps1'),
      },
    ],
  },
};

// A translation may describe the source differently, but must still point to
// the same implementation. Keep source URLs owned by the original record.
type LayerCopy = Omit<ProjectBuildLayer, 'source'> & { sourceLabel: string };
function ruLayer(project: DemoId, index: 0 | 1 | 2, { sourceLabel, ...content }: LayerCopy): ProjectBuildLayer {
  return { ...content, source: { label: sourceLabel, href: projectBuilds[project].layers[index].source.href } };
}

const russianBuilds: Record<DemoId, ProjectBuildStory> = {
  raceflow: {
    title: 'Как устроена модель очередей в метро',
    layers: [
      ruLayer('raceflow', 0, {
        name: 'Поток', label: 'Время выхода',
        detail: 'После финиша зрители покидают трассу четырьмя волнами по 15 минут. На первую приходится 55% зрителей, на остальные три — 25%, 15% и 5%.',
        points: ['Это допущение модели, а не замеры на станциях метро.'],
        proof: 'За первые полчаса с трассы уходят 80% зрителей. К очереди они подходят позже: нужно ещё дойти до метро.',
        stack: [{ name: 'Python', purpose: 'Планирует выход каждого зрителя и его путь до станции.' }],
        sourceLabel: 'Посмотреть условия эксперимента',
      }),
      ruLayer('raceflow', 1, {
        name: 'Очередь', label: 'Пропускная способность',
        detail: 'На каждой станции зрители и обычные пассажиры стоят в одной очереди. К освободившемуся турникету проходит первый в очереди.',
        points: ['Если два пассажира пришли одновременно, первым проходит тот, у кого меньше номер.'],
        proof: 'Проследите, как пара «время прибытия, номер пассажира» определяет, кому достанется следующий турникет.',
        stack: [{ name: 'SimPy', purpose: 'Не даёт одновременно пропустить больше людей, чем открыто турникетов.' }],
        sourceLabel: 'Посмотреть очередь в коде',
      }),
      ruLayer('raceflow', 2, {
        name: 'P95', label: 'Время ожидания',
        detail: 'Для каждого прогона берём время ожидания обычных пассажиров, вставших в очередь в первый час. Сортируем значения по возрастанию и берём значение с номером ceil(0,95 × n).',
        points: ['Усредняются процентили отдельных прогонов. Смешивать все наблюдения в одну выборку нельзя.'],
        proof: 'Если наблюдений 21, то 95-й процентиль — 20-е значение по возрастанию.',
        stack: [{ name: 'Метод ближайшего ранга', purpose: 'Берёт одно из значений модели, без интерполяции.' }],
        sourceLabel: 'Прочитать протокол измерений',
      }),
    ],
  },
  abb: {
    title: 'Как устроен прототип заказа выписок',
    layers: [
      ruLayer('abb', 0, {
        name: 'Заказы', label: 'Восстановление выбора',
        detail: 'При загрузке сохранённого заказа прототип восстанавливает настройки выписки отдельно для каждого счёта.',
        points: ['Повторяющийся ID счёта учитывается один раз. Если свой диапазон дат некорректен, период сбрасывается на один месяц.'],
        proof: 'В функции getOrders проследите, какой период останется в настройках счёта после проверки дат.',
        stack: [{ name: 'JavaScript Set', purpose: 'Убирает повторяющиеся ID, сохраняя порядок счетов.' }],
        sourceLabel: 'Посмотреть восстановление заказов',
      }),
      ruLayer('abb', 1, {
        name: 'Проверка', label: 'Поиск статуса',
        detail: 'На экране заказов статус проверки документа ищется по ID заказа. Если записи о проверке нет, заказ всё равно отображается в сохранённом виде.',
        points: ['Успешная оплата в демо ещё не означает, что документ одобрен.'],
        proof: 'Сравните, откуда берутся отметка об оплате и статус документа в двух ветках ordersView.',
        stack: [{ name: 'Array.find', purpose: 'Находит запись о проверке, соответствующую этому заказу.' }],
        sourceLabel: 'Сравнить варианты отображения',
      }),
      ruLayer('abb', 2, {
        name: 'Экспорт', label: 'Вёрстка страниц',
        detail: 'Прототип рисует каждую страницу в браузере и добавляет её в PDF как изображение.',
        points: ['Если строка не помещается до нижнего поля, она переходит на новую страницу. Текст остаётся частью изображения.'],
        proof: 'Изображение 1190 × 1684 пикселя заполняет страницу размером 595 × 842 пункта.',
        stack: [{ name: 'Canvas и pdf-lib', purpose: 'Canvas рисует текст. Библиотека PDF загружается только при скачивании.' }],
        sourceLabel: 'Посмотреть экспорт в PDF',
      }),
    ],
  },
  shadowops: {
    title: 'Проверка спорных операций на тестовых данных',
    layers: [
      ruLayer('shadowops', 0, {
        name: 'Сверка', label: 'Тестовый платёж',
        detail: 'Прежде чем показать подтверждённый спор, демо сверяет обращение с данными вымышленного платежа.',
        points: ['Проверка не пройдёт, если платёж не найден или принадлежит другому клиенту.'],
        proof: 'В тесте есть два обращения по одному платежу. Проверку проходит только одно из них.',
        stack: [{ name: 'Тесты Node.js', purpose: 'Сверяют подготовленные записи без обращения в банк.' }],
        sourceLabel: 'Посмотреть тесты сверки',
      }),
      ruLayer('shadowops', 1, {
        name: 'Чат', label: 'Контекст обращения',
        detail: 'Помощник ничего не меняет в демо. Для одного обращения он отдельно показывает статус платежа и статус спора.',
        points: ['При переходе к другому обращению статус с предыдущего экрана больше не применим.'],
        proof: 'В тесте платёж Сэма проведён, а спор создан. Статус спора Алекса при этом остаётся неизвестным.',
        stack: [{ name: 'TypeScript', purpose: 'Описывает текущее обращение и этап, который виден на экране.' }],
        sourceLabel: 'Посмотреть тесты диалога',
      }),
      ruLayer('shadowops', 2, {
        name: 'Архив', label: 'Порядок событий',
        detail: 'При чтении записи демо проверяются и ожидаемый порядок событий, и подтверждённый результат.',
        points: ['Даже если итоговая сумма верна, события могли произойти в неверном порядке.'],
        proof: 'Тест берёт копию записи и переставляет события в обратном порядке. Такая запись не проходит проверку.',
        stack: [{ name: 'Схема архива', purpose: 'Проверяет сохранённую запись, не запуская действия заново.' }],
        sourceLabel: 'Посмотреть тесты архива',
      }),
    ],
  },
  nar: {
    title: 'Как витрина запоминает выбор',
    layers: [
      ruLayer('nar', 0, {
        name: 'Поиск', label: 'Порядок фильтров',
        detail: 'Сначала каталог отбирает товары по категории и избранному. Только затем он ищет среди них по названию, вкусу и ингредиентам.',
        points: ['Если ввести только пробелы, остальные фильтры продолжат действовать.'],
        proof: 'Введите одно и то же слово с пробелами по краям и без. Список результатов не должен измениться.',
        stack: [{ name: 'Массивы JavaScript', purpose: 'Сортируется копия списка, так что исходный порядок товаров сохраняется.' }],
        sourceLabel: 'Посмотреть фильтры каталога',
      }),
      ruLayer('nar', 1, {
        name: 'Корзина', label: 'Подсчёт суммы',
        detail: 'Для каждой позиции корзина находит товар в каталоге и умножает его текущую цену на количество.',
        points: ['Если сохранённого ID больше нет в каталоге, он не влияет ни на количество товаров, ни на сумму.'],
        proof: 'Две штуки одного товара занимают одну строку, но счётчик товаров увеличивается на два.',
        stack: [{ name: 'Состояние React', purpose: 'Корзина хранится выше компонентов страниц и не сбрасывается при переходах.' }],
        sourceLabel: 'Посмотреть расчёт корзины',
      }),
      ruLayer('nar', 2, {
        name: 'Избранное', label: 'Восстановление ID',
        detail: 'Хук избранного читает сохранённый список, преобразует каждый ID в число и оставляет только конечные числовые значения.',
        points: ['Если JSON повреждён или вместо списка пришло другое значение, избранное откроется пустым.'],
        proof: 'Из списка ["7", "cake"] хук восстановит только числовой ID 7.',
        stack: [{ name: 'localStorage', purpose: 'Хранит ID любимых товаров в этом браузере между посещениями.' }],
        sourceLabel: 'Посмотреть хук избранного',
      }),
    ],
  },
  trendyol: {
    title: 'Как бот проверяет цены по расписанию',
    layers: [
      ruLayer('trendyol', 0, {
        name: 'Время', label: 'Тихие часы',
        detail: 'В демо сравниваются заданные цены. Настоящий бот сначала проверяет, не действуют ли тихие часы для этой подписки, и только потом запрашивает цену.',
        points: ['В тихие часы эта проверка пропускается. Бот не откладывает уведомление до утра.'],
        proof: 'В планировщике ветка пропуска срабатывает до обращения за ценой товара.',
        stack: [{ name: 'Python', purpose: 'Проверяет временное окно каждой подписки до сетевого запроса.' }],
        sourceLabel: 'Проследить проверку по расписанию',
      }),
      ruLayer('trendyol', 1, {
        name: 'Запрос', label: 'Один запрос на всех',
        detail: 'Если несколько проверок одновременно запрашивают один товар, они могут дождаться ответа на один общий запрос.',
        points: ['Первая проверка ещё не закончилась: готового результата, который можно было бы взять из кэша, пока нет.'],
        proof: 'Тест запускает пять одновременных проверок и фиксирует только одно обращение за данными товара.',
        stack: [{ name: 'asyncio', purpose: 'Позволяет нескольким задачам дождаться одного и того же результата.' }],
        sourceLabel: 'Посмотреть тест одновременных запросов',
      }),
      ruLayer('trendyol', 2, {
        name: 'Сигнал', label: 'Если фото не ушло',
        detail: 'Если отправка фотографии в Telegram не укладывается в отведённое время, сервис пытается отправить сообщение без фото.',
        points: ['Тест проверяет попытку отправки текста, а не доставку уведомления на телефон.'],
        proof: 'Имитируем тайм-аут отправки фото и проверяем, что вслед за ним вызван send_message.',
        stack: [{ name: 'AsyncMock', purpose: 'Имитирует тайм-аут без отправки настоящих уведомлений.' }],
        sourceLabel: 'Посмотреть тест тайм-аута',
      }),
    ],
  },
  blaster: {
    title: 'Как устроена игра для ПК',
    layers: [
      ruLayer('blaster', 0, {
        name: 'Ввод', label: 'Координаты курсора',
        detail: 'Игра вписывает поле с пропорциями 16:9 в окно. Затем переводит положение курсора обратно в координаты игрового поля.',
        points: ['Щелчок по чёрной полосе не попадает на игровое поле.'],
        proof: 'При любом масштабе щелчок в центре окна точно соответствует центру игрового поля.',
        stack: [{ name: 'Pygame Rect', purpose: 'Задаёт общие границы для отрисовки и обработки ввода.' }],
        sourceLabel: 'Посмотреть пересчёт координат',
      }),
      ruLayer('blaster', 1, {
        name: 'Жизни', label: 'Повторное попадание',
        detail: 'После столкновения корабль ненадолго неуязвим: ещё одно попадание в этот интервал не отнимет жизнь.',
        points: ['В тесте неуязвимость длится секунду. Проверяются попадания до и после её окончания.'],
        proof: 'На 10-й секунде корабль теряет жизнь. На отметке 10,2 с — нет. На отметке 11,1 с попадание снова засчитывается.',
        stack: [{ name: 'Тестовая фикстура Python', purpose: 'Подставляет нужные отметки времени, чтобы тест не ждал в реальном времени.' }],
        sourceLabel: 'Посмотреть тест неуязвимости',
      }),
      ruLayer('blaster', 2, {
        name: 'Сборка', label: 'Целостность файлов',
        detail: 'Сценарий выпуска для Windows по умолчанию запускает тесты, упаковывает игру и отдельно считает контрольные суммы EXE и ZIP.',
        points: ['Совпадение контрольной суммы подтверждает содержимое файла, но не личность издателя.'],
        proof: 'Сверьте каждый скачанный файл именно с его SHA-256: у исполняемого файла и архива суммы разные.',
        stack: [{ name: 'PowerShell и PyInstaller', purpose: 'Сценарий управляет сборкой, а PyInstaller упаковывает игру в исполняемый файл.' }],
        sourceLabel: 'Посмотреть сценарий выпуска',
      }),
    ],
  },
};

export function getProjectBuild(id: DemoId, locale: Locale = 'en'): ProjectBuildStory {
  return (locale === 'ru' ? russianBuilds : projectBuilds)[id];
}
