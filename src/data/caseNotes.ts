import type { Locale } from '../i18n';

interface Notes {
  role: string;
  approach: string;
  result: string;
  scope: string;
  proof: { label: string; href: string };
}

// The static article and its React counterpart share this copy. Evidence links
// belong to the case, not to the order of the optional Builder Mode tabs.
export const caseNotes: Record<string, Notes> = {
  'baku-raceflow': {
    role: 'Simulation, data analysis and interactive map',
    approach: 'I mapped the walk from the circuit to Sahil and Icherisheher and simulated 3,000 spectators joining regular passengers at the metro gates.',
    result: 'In the simulation, directing some fans to the farther station cut long waits for regular passengers without opening another turnstile.',
    scope: 'An academic study, not a measurement of race day in Baku. The chart shows the experiment. The interactive map illustrates crowd movement with sample data.',
    proof: { label: 'Read the experiment report (RU)', href: 'https://github.com/kar1m0vf/baku-raceflow/blob/main/reports/lw10.md' },
  },
  'abb-digital-documents': {
    role: 'Frontend developer on a Baku Design Academy team',
    approach: 'I connected the customer’s statement request to the reviewer’s desk. A single request can cover several accounts, each with its own language and currency.',
    result: 'Our team could follow the same request in two browser tabs. When the reviewer approved it in one, the customer could see the new status in their order history in the other.',
    scope: 'A browser prototype with simulated payments. Use only the sample records. No request goes to the bank.',
    proof: { label: 'See the sample records', href: 'https://github.com/kar1m0vf/abb-digital-documents-demo/blob/main/DEMO_DATA.md' },
  },
  shadowops: {
    role: 'Product development, browser automation and testing',
    approach: 'I built a review desk where an operator can compare a payment complaint with the transaction on file and see a record of the outcome.',
    result: 'In the public demo, Sam Rivera’s $48.50 book order has a matching payment. An operator can confirm a simulated dispute. Jordan Lee’s reference has no match, so the desk blocks the dispute.',
    scope: 'All public records are fictional. The chat explains them. Recording a task and replaying approved steps require the local app.',
    proof: { label: 'Read the project notes', href: 'https://github.com/kar1m0vf/shadowops/blob/main/docs/PRODUCT_FOUNDATION.md' },
  },
  'nar-patisserie': {
    role: 'React frontend · IT Brains Academy final project',
    approach: 'I built a catalogue that lets someone search for chocolate without knowing the name of a cake. They can narrow the results to favourites and sort by price.',
    result: 'The shop keeps the basket in the same browser between visits. The gallery shows four items on three lines: a cheesecake, a box of macarons and two iced lattes, totalling 41.20 AZN.',
    scope: 'A storefront demo. Checkout shows a confirmation without taking payment or sending an order to a bakery.',
    proof: { label: 'See how the basket works', href: 'https://github.com/kar1m0vf/nar-patisserie/blob/main/src/App.jsx' },
  },
  'trendyol-price-tracker': {
    role: 'Python service, Telegram interface and automated tests',
    approach: 'I turned product links into a personal watchlist in Telegram. Each item has a price history and its own alert settings.',
    result: 'One message lists the whole watchlist. Shoppers can open a product in that message, compare its current and previous prices and change the alert without reopening the store.',
    scope: 'An independent bot in Azerbaijani, English, Russian and Turkish. The portfolio demo uses sample prices and never sends a message.',
    proof: { label: 'Read the Telegram user guide', href: 'https://github.com/kar1m0vf/trendyol-price-tracker/blob/refactor-bot-structure/docs/guides/USER_GUIDE.md' },
  },
  blaster: {
    role: 'Game development, testing and Windows release',
    approach: 'I built an offline arcade game with three ships, eight waves and boss fights. The desktop game saves high scores between sessions.',
    result: 'I released a Windows build where players can watch the last five seconds of a lost run or skip the replay and try again.',
    scope: 'Mini Blaster on this site is a separate 15-second game. The screenshots and replay feature belong to the desktop version.',
    proof: { label: 'See Windows releases', href: 'https://github.com/kar1m0vf/blaster-game/releases' },
  },
};

// Evidence URLs are canonical in every language.
type NotesCopy = Omit<Notes, 'proof'> & { proofLabel: string };
const ru: Record<string, NotesCopy> = {
  'baku-raceflow': {
    role: 'Я построил имитационную модель и интерактивную карту, а затем сравнил результаты прогонов.',
    approach: 'Я нанёс на карту маршруты от трассы до станций «Сахил» и «Ичеришехер» и смоделировал, как 3 000 зрителей встают в очередь к турникетам вместе с обычными пассажирами.',
    result: 'Когда я направил часть зрителей к дальней станции, в модели сократилось ожидание для тех пассажиров, которым приходилось стоять дольше всего. Открывать ещё один турникет не понадобилось.',
    scope: 'Это учебная модель, а не замеры в Баку в день гонки. На диаграмме показан результат эксперимента, на интерактивной карте движение людей проиллюстрировано на примере.',
    proofLabel: 'Отчёт об эксперименте',
  },
  'abb-digital-documents': {
    role: 'Я отвечал за фронтенд в команде Baku Design Academy.',
    approach: 'Я связал форму заказа выписки с рабочим местом сотрудника банка. В один запрос можно включить несколько счетов и для каждого выбрать язык и валюту.',
    result: 'Мы открывали одну заявку в двух вкладках: в первой сотрудник её одобрял, а во второй клиент уже видел новый статус в истории заказов.',
    scope: 'Это браузерный прототип: платёж имитируется, в банк ничего не отправляется. Для проверки используйте только тестовые записи.',
    proofLabel: 'Примеры тестовых записей',
  },
  shadowops: {
    role: 'Я разработал приложение, автоматизировал действия в браузере и написал тесты.',
    approach: 'Я сделал рабочее место оператора: в нём можно сверить обращение клиента с платёжной записью и увидеть в журнале, чем закончилась проверка.',
    result: 'В демо для заказа книг Сэма Риверы находится платёж на 48,50 доллара, поэтому оператор может подтвердить учебный спор. Для обращения Джордана Ли подходящего платежа нет, и открыть спор не получится.',
    scope: 'Все записи в публичном демо вымышлены. Чат поясняет, что в них указано. Записать действия и повторить одобренные шаги можно только в локальном приложении.',
    proofLabel: 'Документация проекта',
  },
  'nar-patisserie': {
    role: 'Я разработал фронтенд на React для выпускного проекта в IT Brains Academy.',
    approach: 'В каталоге можно найти шоколадный торт, не зная его названия. Поиск работает по ингредиентам; результаты можно отсортировать по цене или оставить только избранное.',
    result: 'Корзина сохраняется между посещениями в том же браузере. На снимке четыре товара в трёх строках: чизкейк, коробка макарон и два айс-латте. Вместе 41,20 маната.',
    scope: 'Это демо витрины. После оформления появляется подтверждение, но деньги не списываются и заказ не уходит в кондитерскую.',
    proofLabel: 'Как устроена корзина',
  },
  'trendyol-price-tracker': {
    role: 'Я написал сервис на Python, сделал интерфейс в Telegram и добавил автотесты.',
    approach: 'Бот собирает присланные ссылки в один список. У каждого товара своя история цен и свои настройки уведомлений.',
    result: 'Весь список помещается в одном сообщении. Прямо из него можно выбрать товар, сравнить нынешнюю цену с предыдущей и изменить уведомление, не возвращаясь в магазин.',
    scope: 'Независимый бот работает на азербайджанском, английском, русском и турецком. Демо в портфолио использует условные цены и не отправляет сообщений.',
    proofLabel: 'Как пользоваться ботом в Telegram',
  },
  blaster: {
    role: 'Я разработал и протестировал игру, а затем собрал версию для Windows.',
    approach: 'Я сделал офлайн-аркаду: три корабля, восемь волн и бои с боссами. В настольной версии рекорды сохраняются между запусками.',
    result: 'В версии для Windows после поражения можно посмотреть последние пять секунд боя или сразу начать новую попытку.',
    scope: 'Mini Blaster в портфолио — отдельная браузерная игра на 15 секунд. Кадры в галерее и повтор последних секунд относятся к настольной версии.',
    proofLabel: 'Сборки игры для Windows',
  },
};
export function caseNotesFor(slug: string, locale: Locale): Notes {
  const original = caseNotes[slug]!;
  const copy = ru[slug];
  if (locale === 'en' || !copy) return original;
  const { proofLabel, ...content } = copy;
  return { ...content, proof: { ...original.proof, label: proofLabel } };
}
