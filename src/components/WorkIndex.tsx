import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useSound } from '../audio/SoundProvider';
import { selectedWork, workPath } from '../data/work';
import { ArrowIcon, ArrowRightIcon, ArrowDownIcon } from './Icons';
import { readSelectedWork, rememberSelection, restoreSelection } from '../utils/portfolioHistory';
import './WorkIndex.css';

const count = selectedWork.length;
const wrap = (value: number) => (value % count + count) % count;
const number = (index: number) => String(index + 1).padStart(2, '0');

export function WorkIndex() {
  const [active, setActive] = useState(readSelectedWork);
  useEffect(() => {
    const restore = () => setActive(readSelectedWork());
    window.addEventListener(restoreSelection, restore);
    return () => window.removeEventListener(restoreSelection, restore);
  }, []);
  const preview = selectedWork[active]!;
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const { playSound } = useSound();
  const drag = useRef<{ x: number; y: number } | null>(null);
  const dragTime = useRef(0);
  const swiped = useRef(false);

  const select = (index: number, focus = false) => {
    const next = wrap(index);
    if (next !== active) {
      rememberSelection({ portfolioWork: selectedWork[next]!.slug });
      setActive(next);
      playSound('select');
    }
    if (focus) tabs.current[next]?.focus();
  };

  const navigate = (event: KeyboardEvent) => {
    const keys: Record<string, number> = {
      ArrowUp: active - 1, ArrowLeft: active - 1,
      ArrowDown: active + 1, ArrowRight: active + 1,
      Home: 0, End: count - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next, true);
  };

  const startDrag = (event: PointerEvent<HTMLAnchorElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragTime.current = event.timeStamp;
    swiped.current = false;
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const finishDrag = (event: PointerEvent<HTMLAnchorElement>) => {
    if (!drag.current || !event.isPrimary) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current = null;
    // Chromium may suppress a tap immediately after a fast swipe.
    if (event.pointerType === 'touch' && Math.hypot(dx, dy) < 8 && event.timeStamp - dragTime.current < 550) {
      event.preventDefault();
      event.currentTarget.click();
      swiped.current = true;
      return;
    }
    if (Math.abs(dx) > Math.max(38, Math.abs(dy) * 1.25)) {
      swiped.current = true;
      select(active + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <section className="work-index" id="work" aria-labelledby="work-heading" data-selection={active}>
      <div className="section-shell work-index__layout">
        <div className="work-index__head">
          <h2 id="work-heading">Selected work</h2>
          <div className="work-index__controls">
            <button type="button" aria-label="Previous project" onClick={() => select(active - 1)}><ArrowRightIcon /></button>
            <span aria-hidden="true">{number(active)} <i>/</i> {number(count - 1)}</span>
            <button type="button" aria-label="Next project" onClick={() => select(active + 1)}><ArrowRightIcon /></button>
          </div>
        </div>
        <div className="work-index__tabs" role="tablist" aria-label="Projects" onKeyDown={navigate}>
          {selectedWork.map((work, i) => (
            <button type="button" key={work.slug} id={'tab-' + work.slug} role="tab"
              aria-selected={i === active} tabIndex={i === active ? 0 : -1} aria-controls="project-preview"
              ref={element => { tabs.current[i] = element; }} onClick={() => select(i)}>
              <span aria-hidden="true">{number(i)}</span>
              <strong>{work.title}</strong>
              <ArrowRightIcon />
            </button>
          ))}
        </div>

        <a className="work-index__stage" href={workPath(preview)} aria-label={'Read about ' + preview.title}
          draggable={false} tabIndex={-1} onPointerDown={startDrag} onPointerUp={finishDrag}
          onPointerCancel={() => { drag.current = null; }}
          onClick={event => { if (swiped.current && event.detail) event.preventDefault(); }}>
          <span className="exhibit-brackets" aria-hidden="true" />
          <span className="exhibit-image">
            {selectedWork.map((work, i) => (
              <img key={work.slug} loading="eager" decoding="async" draggable={false} aria-hidden={active !== i}
                src={work.cover} srcSet={work.small + ' 680w, ' + work.cover + ' 1400w'}
                sizes="(min-width: 960px) 42vw, 90vw" alt={work.alt} />
            ))}
          </span>
          <span key={preview.slug} className="exhibit-id" aria-hidden="true">FIG. {number(active)}　—　{preview.field}</span>
        </a>
        <div className="work-index__panel" id="project-preview" role="tabpanel" aria-labelledby={'tab-' + preview.slug}>
          <div key={preview.slug} className="work-index__caption" aria-live="polite" aria-atomic="true">
            <span>{preview.tech}</span>
            <h3>{preview.title}</h3>
            <p>{preview.summary}</p>
          </div>
          <div className="work-index__links">
            {selectedWork.map((work, i) => (
              <a key={work.slug} href={workPath(work)} hidden={active !== i} className="button button--primary">
                Case study <ArrowIcon />
              </a>
            ))}
            <a className="story-link" href={'#' + preview.scene}>Try it here <ArrowDownIcon /></a>
            {preview.slug === 'baku-raceflow' && <a className="work-index__credit" href="https://www.openstreetmap.org/copyright">Map © OpenStreetMap</a>}
          </div>
        </div>
      </div>
    </section>
  );
}
