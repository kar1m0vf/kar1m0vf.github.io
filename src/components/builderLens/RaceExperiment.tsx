import { useRef, useState, type CSSProperties } from 'react';
import { raceRuns } from './RaceFixture';
import './RaceExperiment.css';

const source = 'https://github.com/kar1m0vf/baku-raceflow/blob/main';
const mean = {
  nearest: raceRuns.reduce((sum, run) => sum + run.nearest, 0) / raceRuns.length,
  signs: raceRuns.reduce((sum, run) => sum + run.signs, 0) / raceRuns.length,
};
const maxMinutes = Math.ceil(Math.max(...raceRuns.flatMap(run => [run.nearest, run.signs])));

export default function RaceExperiment() {
  const [selection, setSelection] = useState(0);
  const pointer = useRef<{ id: number; x: number; y: number; scrub: boolean } | undefined>(undefined);
  const run = raceRuns[selection - 1];
  const selectionLabel = run ? `Seed ${run.seed}` : `Mean of ${raceRuns.length}`;
  const { nearest, signs } = run ?? mean;
  const delta = signs - nearest;

  function runAt(plot: HTMLElement, x: number) {
    const { left, width } = plot.getBoundingClientRect();
    const index = Math.floor((x - left) / width * raceRuns.length);
    return Math.max(0, Math.min(index, raceRuns.length - 1)) + 1;
  }

  return (
    <section className="race-experiment" aria-label="Recorded RaceFlow simulation">
      <div className="race-experiment__header">
        <div>
          <strong>Queue wait</strong>
          <span>p95 · minutes</span>
        </div>
        <strong className="race-experiment__selection">{selectionLabel}</strong>
      </div>
      <div className="race-experiment__seek">
        <input
          className="race-experiment__range"
          type="range"
          aria-label="Recorded simulation run"
          aria-valuetext={selectionLabel}
          min={0}
          max={raceRuns.length}
          step={1}
          value={selection}
          onChange={event => setSelection(event.currentTarget.valueAsNumber)}
          style={{ '--seek-progress': `${selection / raceRuns.length * 100}%` } as CSSProperties}
        />
        <div className="race-experiment__ends" aria-hidden="true">
          <span>Mean</span><span>Run {raceRuns.length}</span>
        </div>
      </div>
      <div className="race-experiment__chart" aria-hidden="true">
        <div className="race-experiment__scale">
          <span>{maxMinutes}</span><span>{maxMinutes / 2}</span><span>0</span>
        </div>
        <div
          className="race-experiment__plot"
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, scrub: false };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            const gesture = pointer.current;
            if (!gesture || gesture.id !== event.pointerId) return;
            const dx = Math.abs(event.clientX - gesture.x);
            const dy = Math.abs(event.clientY - gesture.y);
            if (dx >= 5 && dx > dy) gesture.scrub = true;
            if (gesture.scrub) setSelection(runAt(event.currentTarget, event.clientX));
          }}
          onPointerUp={event => {
            const gesture = pointer.current;
            if (!gesture || gesture.id !== event.pointerId) return;
            pointer.current = undefined;
            const next = runAt(event.currentTarget, event.clientX);
            if (gesture.scrub) setSelection(next);
            else if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 5) {
              setSelection(previous => previous === next ? 0 : next);
            }
          }}
          onLostPointerCapture={event => {
            if (pointer.current?.id === event.pointerId) pointer.current = undefined;
          }}
        >
          {raceRuns.map(item => (
            <span
              key={item.seed}
              className="race-experiment__pair"
              data-active={run ? run === item : undefined}
              style={{ top: `${100 - item.nearest / maxMinutes * 100}%`, height: `${(item.nearest - item.signs) / maxMinutes * 100}%` }}
            />
          ))}
        </div>
      </div>
      <div className="race-experiment__results" role="status" aria-atomic="true">
        <div className="race-experiment__numbers">
          <span><i />Nearest<span className="sr-only"> entrance</span><strong>{nearest.toFixed(2)}</strong></span>
          <span><i />Fixed signs<strong>{signs.toFixed(2)}</strong></span>
          <span>Δ min<span className="sr-only"> vs nearest entrance</span><strong>{delta.toFixed(2)}</strong></span>
          <span>Δ %<span className="sr-only"> vs nearest entrance</span><strong>{(100 * delta / nearest).toFixed(1)}%</strong></span>
        </div>
        <div className="race-experiment__sample">
          {run ? `n = ${run.n} · rank = ${Math.ceil(0.95 * run.n)}` : `${raceRuns.length} paired seeds`}
          <span>{run ? 'Tap again for mean' : 'Tap a run to inspect'}</span>
        </div>
      </div>
      <p className="race-experiment__method">
        Recorded simulation, not live metro data. Same arrivals and six gates. Sort regular riders’ waits;
        p95 is rank ⌈0.95 × n⌉. Average per-run p95s. Compute Δ before rounding.
      </p>
      <div className="race-experiment__sources">
        <a href={`${source}/reports/lw10_protocol.md`} target="_blank" rel="noreferrer">Protocol ↗</a>
        <a href={`${source}/experiments/lw10/search_runs.csv.gz`} target="_blank" rel="noreferrer">Raw runs ↗</a>
        <a href={`${source}/experiments/lw10/search.json#L792-L873`} target="_blank" rel="noreferrer">Results ↗</a>
      </div>
    </section>
  );
}
