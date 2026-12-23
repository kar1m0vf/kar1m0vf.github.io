import { localizedHref, useLocale } from '../i18n';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useSound } from '../audio/SoundProvider';
import { galleryFor } from '../data/projects';
import { ResponsiveImage } from './ResponsiveImage';
import { selectedWork, workCopy, workPath } from '../data/work';
import { ArrowIcon, ArrowRightIcon, ArrowDownIcon } from './Icons';
import { readSelectedWork, rememberSelection, restoreSelection } from '../utils/portfolioHistory';
import './WorkIndex.css';

const count = selectedWork.length;
const wrap = (value: number) => (value % count + count) % count;
const number = (index: number) => String(index + 1).padStart(2, '0');

export function WorkIndex() {
  const { locale, t } = useLocale();
  const [active, setActive] = useState(readSelectedWork);
  useEffect(() => {
    const restore = () => setActive(readSelectedWork());
    window.addEventListener(restoreSelection, restore);
    return () => window.removeEventListener(restoreSelection, restore);
  }, []);
  const preview = selectedWork[active]!;
  const copy = workCopy(preview, locale);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const { playSound } = useSound();
  const drag = useRef<{ x: number; y: number } | null>(null);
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
    swiped.current = false;
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const finishDrag = (event: PointerEvent<HTMLAnchorElement>) => {
    if (!drag.current || !event.isPrimary) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    drag.current = null;
    // Let a tap activate the link natively. Only suppress the click after a swipe.
    if (Math.abs(dx) > Math.max(38, Math.abs(dy) * 1.25)) {
      swiped.current = true;
      select(active + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <section className="work-index" id="work" aria-labelledby="work-heading" data-selection={active}>
      <div className="section-shell work-index__layout">
        <div className="work-index__head">
          <h2 id="work-heading">{t('Selected work', 'Проекты')}</h2>
          <div className="work-index__controls">
            <button type="button" aria-label={t('Previous project', 'Предыдущий проект')} onClick={() => select(active - 1)}><ArrowRightIcon /></button>
            <span aria-hidden="true">{number(active)} <i>/</i> {number(count - 1)}</span>
            <button type="button" aria-label={t('Next project', 'Следующий проект')} onClick={() => select(active + 1)}><ArrowRightIcon /></button>
          </div>
        </div>
        <div className="work-index__tabs" role="tablist" aria-label={t('Projects', 'Проекты')} onKeyDown={navigate}>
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

        <a className="work-index__stage" href={localizedHref(workPath(preview), locale)} aria-label={t('Read about ', 'О проекте ') + preview.title}
          draggable={false} tabIndex={-1} onPointerDown={startDrag} onPointerUp={finishDrag}
          onPointerCancel={() => { drag.current = null; }}
          onClick={event => { if (swiped.current && event.detail) event.preventDefault(); }}>
          <span className="exhibit-brackets" aria-hidden="true" />
          <span className="exhibit-image">
            {selectedWork.map((work, i) => (
              <ResponsiveImage key={work.slug} media={galleryFor(work, locale)[0]!} hidden={active !== i} alt={workCopy(work, locale).alt} />
            ))}
          </span>
          <span key={preview.slug} className="exhibit-id" aria-hidden="true">{t('FIG.', 'РИС.')} {number(active)}　—　{copy.field}</span>
        </a>
        <div className="work-index__panel" id="project-preview" role="tabpanel" aria-labelledby={'tab-' + preview.slug}>
          <div key={preview.slug} className="work-index__caption" aria-live="polite" aria-atomic="true">
            <span>{preview.tech}</span>
            <h3>{preview.title}</h3>
            <p>{copy.summary}</p>
          </div>
          <div className="work-index__links">
            {selectedWork.map((work, i) => (
              <a key={work.slug} href={localizedHref(workPath(work), locale)} hidden={active !== i} className="button button--primary">
                {t('Case study', 'О проекте')} <ArrowIcon />
              </a>
            ))}
            <a className="story-link" href={'#' + preview.scene}>{t('Try it here', 'Попробовать')} <ArrowDownIcon /></a>
            {preview.slug === 'baku-raceflow' && <a className="work-index__credit" href="https://www.openstreetmap.org/copyright">{t('Map', 'Карта')} © OpenStreetMap</a>}
          </div>
        </div>
      </div>
    </section>
  );
}
