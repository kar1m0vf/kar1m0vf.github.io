import type { DemoId } from '../../data/work';

export interface Probe {
  title: string;
  provenance: string;
  values: Array<{ label: string; value: string }>;
  detail: string;
  source: { label: string; href: string };
  anchor: Element | null;
  watch: Element | null;
}

// Subscribe to one state carrier, not the animated children or the whole page.
export const probeAttributes = [
  'data-signs', 'data-p95', 'data-phase', 'data-days', 'data-transactions', 'data-stage',
  'data-step', 'data-quantity', 'data-saved', 'data-match', 'data-quiet', 'data-outcome',
  'data-signal-position', 'data-wave', 'data-hull',
];

const targets = {
  raceflow: ['.race-demo__diagram', null],
  abb: ['.statement', null],
  shadowops: ['.dispute', null],
  nar: ['.nar-world', '.nar-world__screen'],
  trendyol: ['.signal-world', '.price-history-chart__plot'],
  blaster: ['.mini-blaster', '.mini-blaster__arena'],
} as const;

// The browser exhibits have different rules from the standalone projects.
// Pin the actual implementation, so annotated lines survive later refactors.
const sourceBase = 'https://github.com/kar1m0vf/kar1m0vf.github.io/blob/ea6b08d7876261b132fda5073969642468b9b444/src/components/';
const code = (label: string, file: string) => ({ label, href: sourceBase + file });
const field = (label: string, value: string) => ({ label, value });
const unknown = '—';

const disputes = {
  draft: ['pending', 'untouched', 'Human approval gates the first change. Reject the proposal to take the zero-write branch.'],
  rejected: ['rejected', 'untouched', 'Rejection ends this branch before the first write. Start over to test a lost confirmation.'],
  paused: ['approved', 'unknown', 'A missing acknowledgement is not a failed write. Read the record before retrying.'],
  verified: ['approved', '1 flag', 'The read found the flag already set. A blind retry could repeat the change.'],
} as const;

/** Read bounded demo state only. Never scrape text, form fields, storage or network requests. */
export function readProbe(project: DemoId, root: HTMLElement): Probe {
  const [selector, focus] = targets[project];
  const watch = root.matches(selector) ? root : root.querySelector(selector);
  const anchor = focus ? watch?.querySelector(focus) ?? watch : watch;
  const attr = (key: string) => watch?.getAttribute('data-' + key) ?? '';
  const oneOf = (key: string, ...allowed: string[]) => allowed.includes(attr(key)) ? attr(key) : unknown;
  const flag = (key: string, on: string, off: string) => {
    const value = attr(key);
    return value === 'true' ? on : value === 'false' ? off : unknown;
  };
  const state = { watch, anchor };

  switch (project) {
    case 'raceflow':
      return {
        ...state, title: 'Queue pressure', provenance: 'Precomputed simulation',
        values: [
          field('Routing', flag('signs', 'Fixed signs', 'Nearest')),
          field('Gates', '4 + 2'),
          field('Mean p95', /^\d{1,3}\.\d{2}$/.test(attr('p95')) ? attr('p95') + ' min' : unknown),
        ],
        detail: 'Only routing changes. Rank regular riders’ waits inside each run, then average the 32 p95s. Pooling riders would weight busier runs more.',
        source: { label: 'Measurement protocol', href: 'https://github.com/kar1m0vf/baku-raceflow/blob/main/reports/lw10_protocol.md' },
      };
    case 'abb': {
      const phase = oneOf('phase', 'draft', 'review', 'issued');
      const days = oneOf('days', '30', '90', '180');
      return {
        ...state, title: 'Statement lifecycle', provenance: 'Synthetic account',
        values: [
          field('Phase', phase), field('Period', days === unknown ? unknown : days + ' days'),
          field('Transactions', oneOf('transactions', '14', '39', '78')),
        ],
        detail: phase === 'issued'
          ? 'Approval kept the period intact. Start over resets both the phase and the period to the 30-day draft.'
          : 'The state is a pair: phase and period. Edit period returns to draft without losing the selected range or its transaction count.',
        source: code('State transitions', 'lab/DocumentDemo.tsx#L93-L104'),
      };
    }
    case 'shadowops': {
      const stage = oneOf('stage', 'draft', 'paused', 'verified', 'rejected');
      const snapshot = stage === unknown ? null : disputes[stage as keyof typeof disputes];
      return {
        ...state, title: 'Approval gate', provenance: 'Synthetic dispute',
        values: [
          field('Stage', stage), field('Human', snapshot?.[0] ?? unknown), field('Record', snapshot?.[1] ?? unknown),
        ],
        detail: snapshot?.[2] ?? 'Waiting for the dispute demo.',
        source: code('Dispute states', 'lab/WorkflowDemo.tsx#L5-L11'),
      };
    }
    case 'nar':
      return {
        ...state, title: 'State lifetime', provenance: 'Browser demo',
        values: [
          field('Route', ({ 0: 'Shop', 1: 'Menu', 2: 'Cake' } as Record<string, string>)[oneOf('step', '0', '1', '2')] ?? unknown),
          field('Quantity', /^[1-9]$/.test(attr('quantity')) ? attr('quantity') : unknown),
          field('Favorite', flag('saved', 'saved', 'off')),
        ],
        detail: 'Returning to Shop resets quantity to 1. The favorite uses localStorage when available; otherwise it lives only in React state.',
        source: code('State & storage', 'ProjectVisuals.tsx#L46-L72'),
      };
    case 'trendyol': {
      const outcome = oneOf('outcome', 'idle', 'checking', 'held', 'memory', 'released');
      const step = oneOf('signal-position', '0', '1', '2', '3');
      const progress = ['read', 'compare', 'quiet gate', 'preview'][Number(step)];
      const result = outcome === 'checking' ? progress ?? 'checking' : outcome;
      return {
        ...state, title: 'Alert predicate', provenance: 'Sample prices',
        values: [
          field('Price ≤ target', flag('match', 'true', 'false')), field('Quiet', flag('quiet', 'on', 'off')),
          field('Check', result),
        ],
        detail: outcome === 'memory' || attr('match') === 'false'
          ? 'Above target, the sample stops at comparison. The quiet-hours gate is never reached and no alert is sent.'
          : 'This sample checks price before quiet hours. The real scheduler skips the fetch during quiet hours instead of queuing an alert.',
        source: code('Sample decision tree', 'PriceObservatory.tsx#L58-L71'),
      };
    }
    case 'blaster':
      return {
        ...state, title: 'Collision window', provenance: 'Browser game · 15 s',
        values: [
          field('Phase', oneOf('phase', 'ready', 'loading', 'running', 'paused', 'complete', 'failed', 'error')),
          field('Wave', oneOf('wave', 'WAVE 01', 'WAVE 02', 'BOSS').replace('WAVE ', '')),
          field('Hull', oneOf('hull', '0', '1', '2', '3')),
        ],
        detail: 'In the browser build, losing one hull point blocks further damage for 850 ms of simulation time. Overlapping hits cannot drain the hull in one tick.',
        source: code('Collision guards', 'blaster/engine.ts#L245-L265'),
      };
  }
}
