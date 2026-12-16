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
