import { projectBuilds } from './projectBuilds';

interface Notes {
  role: string;
  approach: string;
  result: string;
  scope: string;
  proof: { label: string; href: string };
}

// Used at build time. The six articles don't add their text to the client bundle.
export const caseNotes: Record<string, Notes> = {
  'baku-raceflow': {
    role: 'Modelling, data analysis and map prototype',
    approach: 'Sahil and Icherisheher share their entrances with everyday passengers. I used Python and SimPy to follow both groups from their arrival to the turnstile. I varied the number of open gates and the advice people received about which way to walk.',
    result: 'With 3,000 simulated spectators, fixed signs directing some of them to the farther station met the targets with six gates open. Four at Sahil and two at Icherisheher worked better for regular passengers than splitting the same six gates evenly.',
    scope: 'An academic simulation. The Baku data gives daily station totals. Minute-by-minute demand is hypothetical, with background traffic and gate timings informed by studies in Boston and Beijing. The figures below describe the model only.',
    proof: { label: 'Read the experiment report (RU)', href: 'https://github.com/kar1m0vf/baku-raceflow/blob/main/reports/lw10.md' },
  },
  'abb-digital-documents': {
    role: 'Frontend development · Baku Design Academy',
    approach: 'A customer can request statements for several accounts, each with a different language or currency. I kept those choices when someone goes back a step. The preview and downloadable PDF use the same selection, right down to the date range.',
    result: 'The customer and reviewer can open their respective screens in separate tabs. When the reviewer changes a request’s status, the customer sees the change in their order history. That gave our team a way to test both sides of the handoff.',
    scope: 'A team prototype for Baku Design Academy using sample data and simulated payments. The public demo runs in the browser. The optional local backend adapts an existing Spring Boot project. Use only the sample records.',
    proof: { label: 'See sample data', href: 'https://github.com/kar1m0vf/abb-digital-documents-demo/blob/main/DEMO_DATA.md' },
  },
  shadowops: {
    role: 'Product development, browser automation and testing',
    approach: 'Imagine reviewing a payment dispute. You show the browser what you do once. ShadowOps records those steps, uses AI to draft a repeatable sequence and lets you inspect the plan before approving it.',
    result: 'I separated drafting a plan from running it. If the result of an action is uncertain, the local workflow stops. A person checks what happened before trying again, so the tool doesn’t blindly repeat a change.',
    scope: 'The public demo uses fictional transactions. You can review a dispute and ask the chat about the sample records. Recording, approval and Playwright replay run in the local version.',
    proof: { label: 'Read the implementation notes', href: 'https://github.com/kar1m0vf/shadowops/blob/main/docs/PRODUCT_FOUNDATION.md' },
  },
  'nar-patisserie': {
    role: 'React frontend · IT Brains Academy final project',
    approach: 'Someone looking for chocolate may have no idea what the cake is called. I made the catalogue search ingredients and flavours as well as names. Price sorting and the favourites filter work on the same set of results.',
    result: 'I kept cart state above the React routes and stored product IDs and quantities in the browser. Adding the same cake twice raises the quantity on a single line. Refreshing the page brings the selection back.',
    scope: 'A storefront demo with local checkout confirmation. It accepts no real payments or orders. The interactive favourite on the portfolio is a separate example of the same behaviour.',
    proof: projectBuilds.nar.layers[2].source,
  },
  'trendyol-price-tracker': {
    role: 'Python service, Telegram interface and automated tests',
    approach: 'A price changing and a person wanting to hear about it are two separate events. I store the price in SQLite, evaluate each watchlist rule and check delivery preferences. A late-night change can appear in the history without interrupting anyone.',
    result: 'Several people can watch the same product. I made concurrent checks share the work and wrote a test that requests one product five times at once. Only one fetch is needed. Another fallback sends text if the notification image times out.',
    scope: 'An independent Telegram bot with Azerbaijani, English, Russian and Turkish interfaces. The portfolio’s price sliders use sample numbers and never send a message.',
    proof: projectBuilds.trendyol.layers[0].source,
  },
  blaster: {
    role: 'Game development, testing and Windows packaging',
    approach: 'A fast game can be hard to learn from. I added a short replay so players can see the last five seconds or skip straight to another attempt. The desktop game keeps a 16:9 playfield as the window changes size.',
    result: 'I gave the player a brief recovery window after a hit. A regression test checks that a second collision during that window can’t take another life. I packaged the Windows build with PyInstaller and generated checksums for the release.',
    scope: 'The desktop version has three ships, eight waves and boss fights. Mini Blaster is a separate 15-second browser adaptation with a local best score.',
    proof: { label: 'See Windows releases', href: 'https://github.com/kar1m0vf/blaster-game/releases' },
  },
};
