import type { ProjectBuildStory } from '../types';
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
