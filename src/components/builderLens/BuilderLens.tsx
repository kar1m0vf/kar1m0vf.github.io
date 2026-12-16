import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Work } from '../../data/work';
import type { Probe } from './probes';
import RaceExperiment from './RaceExperiment';
import RegistrationLayer from './RegistrationLayer';
import { raceRuns } from './RaceFixture';
import { useSiteProbe, type Spacing } from './siteProbe';
import './BuilderLens.css';

type Values = Probe['values'];
interface Props {
  enabled: boolean;
  activeSection?: string | undefined;
  project?: Work | undefined;
  onDisable: () => void;
}

// Use the mean of paired differences for the simulation. The demo itself
// subtracts two rounded readouts, which introduces a 0.01 min discrepancy.
const pairedMinutes = raceRuns.reduce((sum, row) => sum + row.nearest - row.signs, 0) / raceRuns.length;

function compare(scene: string, values: Values, baseline: Values | undefined) {
  return values.map(({ value, label }, i) => {
    const previous = baseline?.[i];
    if (!previous || previous.label !== label) return '';
    if (scene === 'raceflow' && label === 'Mean p95' && previous.value !== value &&
      previous.value.endsWith(' min') && value.endsWith(' min')) {
      return (parseFloat(value) > parseFloat(previous.value) ? '+' : '−') + pairedMinutes.toFixed(2) + ' min';
    }
    return difference(previous.value, value);
  });
}

// Preserve both endpoints for categorical changes. Never coerce IDs or timestamps.
function difference(before: string | undefined, now: string) {
  if (!before || before === now) return '';
  const pattern = /^(-?\d+(?:\.\d+)?)(°| u| min| days)?$/;
  const a = before.match(pattern), b = now.match(pattern);
  if (!a || !b || a[2] !== b[2]) return before + ' → ' + now;
  const delta = Number(b[1]) - Number(a[1]);
  const decimals = Math.max(...[a, b].map(match => match[1]?.split('.')[1]?.length ?? 0));
  return (delta > 0 ? '+' : '−') + Math.abs(delta).toFixed(decimals) + (a[2] || '');
}

function SpacingControl({ value }: { value: Spacing }) {
  return (
    <div role="group" aria-label="K sculpture layer spacing" className="builder-lens__spacing">
      {(['stack', 'section', 'explode'] as const).map(mode => (
        <button key={mode} type="button" aria-pressed={value === mode}
          onClick={() => window.dispatchEvent(new CustomEvent('builder:spacing', { detail: mode }))}>
          <svg aria-hidden="true" viewBox="0 0 28 16" fill="none" stroke="currentColor">
            {[0,1,2,3,4,5,6].map(i => (
              <path key={i} d="M-3 14L3 2" transform={'translate(' + (14 + (i - 3) * (mode === 'stack' ? 1 : mode === 'section' ? 2 : 3.4)) + ')'} />
            ))}
          </svg>
          {mode[0]!.toUpperCase() + mode.slice(1)}
        </button>
      ))}
    </div>
  );
}

function StateLine({ values, deltas }: { values: Values; deltas: string[] }) {
  return (
    <span className="builder-lens__reading">
      {values.map(({ label, value }, i) => {
        const delta = deltas[i];
        return <span key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
          {delta && delta.indexOf('→') < 0 && <span className="builder-lens__delta">{delta}</span>}
        </span>;
      })}
    </span>
  );
}

export default function BuilderLens({ project, activeSection = 'top', onDisable, enabled }: Props) {
  const current = useSiteProbe(activeSection, project, enabled);
  const key = project?.slug ?? current?.scene ?? '';
  const [pinned, setPinned] = useState<Record<string, Values | undefined>>({});
  const [panel, setPanel] = useState<{ key: string; closing: boolean }>();
  const inScene = panel?.key === key;
  const expanded = inScene && !panel.closing;
  const closing = inScene && panel.closing;
  const panelId = useId();
  const dock = useRef<HTMLElement>(null);
  const detailButton = useRef<HTMLButtonElement>(null);
  const panelElement = useRef<HTMLElement>(null);
  const focusWasInPanel = useRef(false);
  const closePanel = useCallback(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPanel(old => old && !old.closing ? (reduced ? undefined : { ...old, closing: true }) : old);
  }, []);
  useLayoutEffect(() => {
    // A freshly selected chapter must never animate the previous chapter's panel.
    if (panel && panel.key !== key) {
      if (focusWasInPanel.current && document.activeElement === document.body && !document.querySelector('dialog[open]')) {
        detailButton.current?.focus({ preventScroll: true });
      }
      focusWasInPanel.current = false;
      setPanel(undefined);
    }
  }, [key, panel]);
  useEffect(() => {
    if (!panel?.closing) return;
    const finish = () => setPanel(old => old === panel ? undefined : old);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    // The transition can be skipped when the browser hasn't painted the
    // opening state yet or the document is hidden. Never keep inert UI around.
    const fallback = window.setTimeout(finish, 200);
    reduced.addEventListener('change', finish);
    return () => {
      window.clearTimeout(fallback);
      reduced.removeEventListener('change', finish);
    };
  }, [panel]);
  useEffect(() => {
    if (!expanded) return;
    const away = (event: Event) => {
      if (!(event.target instanceof Node) || dock.current?.contains(event.target)) return;
      closePanel();
      if (event.type === 'pointerdown' && panelElement.current?.contains(document.activeElement) &&
        !(event.target instanceof Element && event.target.closest('a[href],button,input,select,textarea,summary,label,[tabindex],[contenteditable=true]'))) {
        detailButton.current?.focus({ preventScroll: true });
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      closePanel();
      detailButton.current?.focus({ preventScroll: true });
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
    };
  }, [expanded, closePanel]);
  useLayoutEffect(() => {
    if (enabled) return;
    setPanel(undefined);
    setPinned(old => Object.keys(old).length ? {} : old);
  }, [enabled]);
  const registration = <RegistrationLayer
    anchor={enabled ? current?.anchor : null}
    scene={enabled ? current?.scene : undefined}
  />;
  if (!enabled || !current) return <>{registration}</>;
  const { scene, title, provenance, values, pixels, slot, spacing, detail, source } = current;
  const baseline = pinned[key];
  const deltas = compare(scene, values, baseline);
  const summary = scene === 'raceflow' || scene === 'trendyol' ? 2 : 0;
  const change = deltas[summary] || deltas.find(Boolean);
  const now = values[summary]!;
  const label = spacing ? '7 slices' : scene === 'raceflow' ? '32 runs' : title;
  const live = spacing ? values[1]!.value + ' / ' + now.value : now.value;
  const compact = baseline ? change || 'Pinned' : live;
  const pin = baseline ? 'Clear baseline' : 'Pin baseline';
  return (
    <>{registration}<aside aria-label="Builder mode controls" className="builder-lens" data-scene={scene}
      ref={dock}>
      <div className="builder-lens__trace">
        <button className="builder-lens__details" ref={detailButton} type="button"
          aria-expanded={expanded} aria-controls={expanded ? panelId : undefined}
          aria-label={(expanded ? 'Hide' : 'Show') + ' details: ' + title}
          title={expanded ? 'Hide details' : scene === 'raceflow' ? 'Explore 32 recorded runs' : 'Show details and source'}
          onClick={() => expanded ? closePanel() : setPanel({ key, closing: false })}>
          <small>{label}</small>
          <strong className={change ? 'builder-lens__delta' : ''}>{spacing && !baseline ? <><span className="builder-lens__spin">{values[1]!.value} / </span>{now.value}</> : compact}</strong>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
        </button>
      </div>
      {inScene && <section className="builder-lens__panel" id={panelId} aria-label={title}
        data-state={closing ? 'closing' : 'open'} aria-hidden={closing || undefined} inert={closing || undefined}
        ref={panelElement}
        onFocusCapture={() => { focusWasInPanel.current = true; }}
        onBlurCapture={event => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) focusWasInPanel.current = false;
        }}
        onTransitionEnd={event => {
          if (closing && event.target === event.currentTarget && event.propertyName === 'opacity') {
            setPanel(old => old === panel ? undefined : old);
          }
        }}>
        <div className="builder-lens__heading">
          <div><small>{provenance}</small><h2>{title}</h2></div>
          <div className="builder-lens__panel-tools">
            <button type="button" className="builder-lens__pin" aria-label={pin} title={pin}
              aria-pressed={Boolean(baseline)} onClick={() => setPinned(snapshot => ({ ...snapshot, [key]: baseline ? undefined : values }))}>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2h10m-8 0v6l-3 4h12l-3-4V2m-3 10v6"/></svg>
              <span>{baseline ? 'Clear' : 'Pin'}</span>
            </button>
            <button type="button" className="builder-lens__close" aria-label="Close details" onClick={() => { closePanel(); detailButton.current?.focus({ preventScroll: true }); }}>−</button>
          </div>
        </div>
        <div className="builder-lens__scroll" role="region" aria-label={title + " details"} tabIndex={0}>
          <table>
            <thead><tr><th>Signal</th>{baseline && <th>Pinned</th>}<th>Now</th></tr></thead>
            <tbody>{values.map(({label, value}, i) => (
              <tr key={label}><th scope="row">{label}</th>
                {baseline && <td>{baseline[i]?.value || '—'}</td>}
                <td>{value}{deltas[i] && !deltas[i]?.includes('→') && <span className="builder-lens__delta"> ({deltas[i]})</span>}</td>
              </tr>
            ))}</tbody>
          </table>
          {pixels && <div className="builder-lens__pixels">{pixels}</div>}
          {scene === 'raceflow' && <RaceExperiment />}
          <p className="builder-lens__note">{detail}{scene === 'raceflow' &&
            ' The paired change is 6.23 min before rounding the endpoints. Subtracting the two displayed scores gives 6.24 min.'}</p>
          <div className="builder-lens__actions">
            <a href={source.href} target="_blank" rel="noreferrer">{source.label} ↗</a>
            <button type="button" aria-label="Turn off Builder mode" onClick={() => { document.querySelector<HTMLElement>('.k-control__trigger')?.focus({ preventScroll: true }); onDisable(); }}>Exit mode</button>
          </div>
        </div>
      </section>}
      {slot && createPortal(spacing ? <SpacingControl value={spacing} /> : <StateLine values={values} deltas={deltas} />, slot)}
    </aside></>
  );
}
