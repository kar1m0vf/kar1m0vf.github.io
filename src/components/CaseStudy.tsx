import { useMemo, useRef, useState, type MouseEvent, type Ref } from 'react';
import { selectedWork, repositoryUrl, liveDemoHref, workCopy, workIndexPath, workPath, type Work } from '../data/work';
import { galleryFor } from '../data/projects';
import { caseNotesFor } from '../data/caseNotes';
import { localizedHref, useLocale } from '../i18n';
import { ResponsiveImage } from './ResponsiveImage';
import { ChevronLeftIcon } from './Icons';
import { ContactLinks } from './ContactLinks';
import { MediaLightbox } from './MediaLightbox';

function RaceComparison() {
  const { t } = useLocale();
  return (
    <figure className="comparison">
      <figcaption>{t('Regular passengers’ wait in the simulation', 'Сколько обычные пассажиры ждут в очереди')}</figcaption>
      <p>{t('95th percentile · Four turnstiles at Sahil and two at Icherisheher', '95-й процентиль · Четыре турникета на «Сахиле» и два на «Ичеришехер»')}</p>
      {[[t('Nearest entrance', 'Ближайший вход'), 8.69], [t('Fixed signs', 'По указателям'), 2.45]].map(([label, value]) => (
        <div key={label}>
          <span>{label}</span><b>{t(String(value) + ' min', String(value).replace('.', ',') + ' мин')}</b>
          <i aria-hidden="true" style={{ width: `${Number(value) * 10}%` }} />
        </div>
      ))}
      <p>{t('Mean across runs. The 95th percentile is the wait that 95% of regular passengers stayed within in a run.', 'В каждом прогоне 95% обычных пассажиров ждали не дольше указанного порога. На диаграмме показано среднее этих порогов по всем прогонам.')}</p>
    </figure>
  );
}

function CaseStudyArticle({ work, headingRef, interactive = false, openPhoto }: {
  work: Work;
  headingRef?: Ref<HTMLHeadingElement>;
  interactive?: boolean;
  openPhoto?: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const { locale, t } = useLocale();
  const copy = workCopy(work, locale);
  const notes = caseNotesFor(work.slug, locale);
  const cover = galleryFor(work, locale)[0]!;
  const index = selectedWork.indexOf(work);
  const previous = selectedWork[(index + selectedWork.length - 1) % selectedWork.length]!;
  const next = selectedWork[(index + 1) % selectedWork.length]!;
  return (
    <div className="case-page" id="case-study-top">
      <main className="case-main" id="case-content" aria-labelledby="case-study-title">
        <article className="case-article">
          <div className="case-intro">
            <div className="case-heading">
              <span className="label">{copy.field}　/　{work.tech}</span>
              <div className="case-title-row">
                <a aria-label={t('Back', 'Назад')} className="case-back" data-case-back="" href={localizedHref(workIndexPath(work), locale)} title={t('Back', 'Назад')}>
                  <ChevronLeftIcon />
                </a>
                <h1 id="case-study-title" ref={headingRef}>{work.title}</h1>
              </div>
            </div>
            <p className="lead">{copy.description}</p>
            <nav aria-label={t('Project links', 'Ссылки проекта')} className="case-project-links">
              {work.scene && <a href={localizedHref(`/#${work.scene}`, locale)}>{t('Try it on my site', 'Попробовать в портфолио')} ↓</a>}
              {work.demo && <a href={liveDemoHref(work, locale)}>{work.scene === 'trendyol' ? t('Open Telegram', 'Открыть Telegram') : t('Open demo', 'Открыть демо')} ↗</a>}
              <a href={repositoryUrl(work)}>GitHub ↗</a>
            </nav>
          </div>
          <figure className={work.scene === 'trendyol' ? 'cover cover--trendyol' : 'cover'}>
            <button type="button" onClick={openPhoto} aria-haspopup="dialog" aria-label={t('Open full view of ' + work.title, 'Открыть галерею: ' + work.title)} disabled={!interactive}>
              <ResponsiveImage media={cover} alt={copy.alt} />
            </button>
            <figcaption>
              {work.slug === 'baku-raceflow' ? <span>{t('Map', 'Карта')} © <a href="https://www.openstreetmap.org/copyright">{t('OpenStreetMap contributors', 'участники OpenStreetMap')}</a></span> : <span>{copy.field}</span>}
              <button type="button" onClick={openPhoto} aria-haspopup="dialog" disabled={!interactive}>{t('Full size', 'Во весь экран')} <span aria-hidden="true">⤢</span></button>
            </figcaption>
          </figure>
          <section className="reading">
            <div>
              <h2>{copy.question}</h2>
              <p className="label">{t('My role', 'Моя роль')}</p>
              <p>{notes.role}</p>
            </div>
            <div>
              <h3>{t('What I built', 'Что я сделал')}</h3><p>{notes.approach}</p>
              <h3>{t('Result', 'Результат')}</h3><p>{notes.result}</p>
              <h3>{t('Scope', 'Границы проекта')}</h3><p>{notes.scope}</p>
              {work.slug === 'baku-raceflow' && <RaceComparison />}
              <a className="proof" href={notes.proof.href}>{notes.proof.label} ↗</a>
            </div>
          </section>
        </article>
        <div className="adjacent">
          <a href={localizedHref(workPath(previous), locale)} rel="prev" className="next"><span className="label">{t('Previous project', 'Предыдущий проект')}</span><span>← {previous.title}</span></a>
          <a href={localizedHref(workPath(next), locale)} rel="next" className="next"><span className="label">{t('Next project', 'Следующий проект')}</span><span>{next.title} →</span></a>
        </div>
      </main>
      <footer className="case-footer"><ContactLinks topHref="#case-study-top" /></footer>
    </div>
  );
}

export function StaticCaseStudy({ work }: { work: Work }) {
  return <CaseStudyArticle work={work} />;
}

export function CaseStudy({ work, headingRef }: { work: Work; headingRef: Ref<HTMLHeadingElement> }) {
  const { locale } = useLocale();
  const media = useMemo(() => galleryFor(work, locale), [work, locale]);
  const [photo, setPhoto] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <CaseStudyArticle work={work} headingRef={headingRef} interactive openPhoto={(event) => {
        opener.current = event.currentTarget;
        setPhoto(0);
      }} />
      <MediaLightbox galleryId={work.cover} activeIndex={photo} media={media} onChange={setPhoto} returnFocusRef={opener} />
    </>
  );
}
