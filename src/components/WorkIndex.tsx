import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useSound } from '../audio/SoundProvider';
import { selectedWork, workPath, repositoryUrl } from '../data/work';
import { ArrowIcon, ArrowRightIcon, ArrowDownIcon } from './Icons';
import './WorkIndex.css';

const count = selectedWork.length;
const wrap = (value: number) => (value % count + count) % count;
const number = (index: number) => String(index + 1).padStart(2, '0');

export function WorkIndex() {
  const [position, setPosition] = useState(0);
  const active = wrap(position);
  const preview = selectedWork[active]!;
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const { playSound } = useSound();
  const drag = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  // Accumulate the shortest rotation. Going from the last to the first
  // advances one face, even after several revolutions.
  const select = (index: number, focus = false) => {
    const next = wrap(index);
    const distance = wrap(next - active);
    if (distance) {
      setPosition(position + (distance > count / 2 ? distance - count : distance));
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
    swiped.current = false;
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const finishDrag = (event: PointerEvent<HTMLAnchorElement>) => {
    if (!drag.current || !event.isPrimary) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current = null;
    if (Math.abs(dx) > Math.max(38, Math.abs(dy) * 1.25)) {
      swiped.current = true;
      select(active + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <section className="work-index" id="work" aria-labelledby="work-heading" data-selection={active}>
      <div className="section-shell work-index__layout">
        <div className="work-index__head">
          <h2 id="work-heading">Selected <em>work</em></h2>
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
        <div className="work-index__panel" id="project-preview" role="tabpanel" aria-labelledby={'tab-' + preview.slug}>
          <a className="work-index__stage" href={workPath(preview)} aria-label={'Read about ' + preview.title}
            draggable={false} tabIndex={-1} onPointerDown={startDrag} onPointerUp={finishDrag}
            onPointerCancel={() => { drag.current = null; }}
            onClick={event => { if (swiped.current && event.detail) event.preventDefault(); }}>
            <div className="work-index__wheel" style={{ transform: 'rotateX(' + (position * 360 / count) + 'deg)' }}>
              {selectedWork.map((work, i) => (
                <div key={work.slug} className="work-index__face" data-active={active === i}
                  aria-hidden={active !== i} data-project={work.scene}
                  style={{ transform: 'rotateX(' + (-i * 360 / count) + 'deg) translateZ(var(--radius))' }}>
                  <img loading="eager" decoding="async" draggable={false}
                    src={work.cover} srcSet={work.small + ' 680w, ' + work.cover + ' 1400w'}
                    sizes="(min-width: 960px) 45vw, 90vw" alt={work.alt} />
                </div>
              ))}
            </div>
          </a>
          <div className="work-index__caption" aria-live="polite" aria-atomic="true">
            <span>{preview.field}　/　{preview.tech}</span>
            <h3>{preview.question}</h3>
          </div>
          <div className="work-index__links">
            {selectedWork.map((work, i) => (
              <a key={work.slug} href={workPath(work)} hidden={active !== i} className="button button--primary">
                Case study <ArrowIcon />
              </a>
            ))}
            {preview.scene
              ? <a className="story-link" href={'#' + preview.scene}>Try it here <ArrowDownIcon /></a>
              : <a className="story-link" href={preview.demo ?? repositoryUrl(preview)}>{preview.demo ? 'Open demo' : 'GitHub'} <ArrowIcon /></a>}
            {preview.slug === 'baku-raceflow' && <a className="work-index__credit" href="https://www.openstreetmap.org/copyright">Map © OpenStreetMap</a>}
          </div>
        </div>
      </div>
    </section>
  );
}
