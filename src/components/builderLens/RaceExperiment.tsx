import { useLocale } from '../../i18n';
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
  const { t, locale } = useLocale();
  const number = (n: number, digits: number) => {
    const value = n.toFixed(digits);
    return locale === 'ru' ? value.replace('.', ',') : value;
  };
  const [selection, setSelection] = useState(0);
  const pointer = useRef<{ id: number; x: number; y: number; scrub: boolean } | undefined>(undefined);
  const run = raceRuns[selection - 1];
  const selectionLabel = run ? t(`Seed ${run.seed}`, `Зерно: ${run.seed}`) : t(`Mean of ${raceRuns.length}`, `Среднее по ${raceRuns.length} прогонам`);
  const { nearest, signs } = run ?? mean;
  const delta = signs - nearest;

  function runAt(plot: HTMLElement, x: number) {
    const { left, width } = plot.getBoundingClientRect();
    const index = Math.floor((x - left) / width * raceRuns.length);
    return Math.max(0, Math.min(index, raceRuns.length - 1)) + 1;
  }

  return (
    <section className="race-experiment" aria-label={t('Recorded RaceFlow simulation', 'Результаты симуляции RaceFlow')}>
      <div className="race-experiment__header">
        <div>
          <strong>{t('Queue wait', 'Время в очереди')}</strong>
          <span>{t('p95 · minutes', 'p95 · минуты')}</span>
        </div>
        <strong className="race-experiment__selection">{selectionLabel}</strong>
      </div>
      <div className="race-experiment__seek">
        <input
          className="race-experiment__range"
          type="range"
          aria-label={t('Recorded simulation run', 'Выбор прогона симуляции')}
          aria-valuetext={selectionLabel}
          min={0}
          max={raceRuns.length}
          step={1}
          value={selection}
          onChange={event => setSelection(event.currentTarget.valueAsNumber)}
          style={{ '--seek-progress': `${selection / raceRuns.length * 100}%` } as CSSProperties}
        />
        <div className="race-experiment__ends" aria-hidden="true">
          <span>{t('Mean', 'Среднее')}</span><span>{t('Run ', 'Прогон ')}{raceRuns.length}</span>
        </div>
      </div>
      <div className="race-experiment__chart" aria-hidden="true">
        <div className="race-experiment__scale">
          <span>{maxMinutes}</span><span>{String(maxMinutes / 2).replace('.', t('.', ','))}</span><span>0</span>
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
          <span><i />{t('Nearest', 'Ближайший')}<span className="sr-only">{t(' entrance', ' вход')}</span><strong>{number(nearest, 2)}</strong></span>
          <span><i />{t('Fixed signs', 'По указателям')}<strong>{number(signs, 2)}</strong></span>
          <span>{t('Δ min', 'Δ мин')}<span className="sr-only">{t(' vs nearest entrance', ' относительно ближайшего входа')}</span><strong>{number(delta, 2)}</strong></span>
          <span>Δ %<span className="sr-only">{t(' vs nearest entrance', ' относительно ближайшего входа')}</span><strong>{number(100 * delta / nearest, 1)}%</strong></span>
        </div>
        <div className="race-experiment__sample">
          {run ? `n = ${run.n} · ${t('rank', 'ранг')} = ${Math.ceil(0.95 * run.n)}` : t(`${raceRuns.length} paired seeds`, `${raceRuns.length} пары прогонов`)}
          <span>{run ? t('Tap again for mean', 'Ещё раз, чтобы вернуться к среднему') : t('Tap a run to inspect', 'Выберите прогон на графике')}</span>
        </div>
      </div>
      <p className="race-experiment__method">
        {t('Recorded simulation, not live metro data. Same arrivals and six gates. Sort regular riders’ waits; p95 is rank ⌈0.95 × n⌉. Average per-run p95s. Compute Δ before rounding.', 'Это симуляция, а не данные метро в реальном времени. В каждой паре одинаковый поток пассажиров и шесть турникетов. Время ожидания обычных пассажиров сортируется: p95 берётся на позиции ⌈0,95 × n⌉. Затем значения p95 усредняются по прогонам. Разница Δ считается до округления.')}
      </p>
      <div className="race-experiment__sources">
        <a href={`${source}/reports/lw10_protocol.md`} target="_blank" rel="noreferrer">{t('Protocol', 'Методика')} ↗</a>
        <a href={`${source}/experiments/lw10/search_runs.csv.gz`} target="_blank" rel="noreferrer">{t('Raw runs', 'Данные прогонов')} ↗</a>
        <a href={`${source}/experiments/lw10/search.json#L792-L873`} target="_blank" rel="noreferrer">{t('Results', 'Результаты')} ↗</a>
      </div>
    </section>
  );
}
