import { useRef, useState, type MouseEvent, type Ref } from 'react';
import { selectedWork, repositoryUrl, workIndexPath, workPath, type Work } from '../data/work';
import { galleryFor } from '../data/projects';
import { caseNotes } from '../data/caseNotes';
import { ResponsiveImage } from './ResponsiveImage';
import { ArrowIcon, ChevronLeftIcon } from './Icons';
import { ContactLinks } from './ContactLinks';
import { MediaLightbox } from './MediaLightbox';

function RaceComparison() {
  return (
    <figure className="comparison">
      <figcaption>Regular passengers’ wait in the simulation</figcaption>
      <p>95th percentile · Four turnstiles at Sahil and two at Icherisheher</p>
      {[['Nearest entrance', 8.69], ['Fixed signs', 2.45]].map(([label, value]) => (
        <div key={label}>
          <span>{label}</span><b>{value} min</b>
          <i aria-hidden="true" style={{ width: `${Number(value) * 10}%` }} />
        </div>
      ))}
      <p>Mean across runs. The 95th percentile is the wait that 95% of regular passengers stayed within in a run.</p>
    </figure>
  );
}

function CaseStudyArticle({ work, headingRef, interactive = false, openPhoto }: {
  work: Work;
  headingRef?: Ref<HTMLHeadingElement>;
  interactive?: boolean;
  openPhoto?: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const notes = caseNotes[work.slug]!;
  const cover = galleryFor(work)[0]!;
  const index = selectedWork.indexOf(work);
  const previous = selectedWork[(index + selectedWork.length - 1) % selectedWork.length]!;
  const next = selectedWork[(index + 1) % selectedWork.length]!;
  return (
    <div className="case-page" id="case-study-top">
      <main className="case-main" id="case-content" aria-labelledby="case-study-title">
        <article className="case-article">
          <div className="case-intro">
            <div className="case-heading">
              <span className="label">{work.field}　/　{work.tech}</span>
              <div className="case-title-row">
                <a aria-label="Back" className="case-back" data-case-back="" href={workIndexPath(work)} title="Back">
                  <ChevronLeftIcon />
                </a>
                <h1 id="case-study-title" ref={headingRef}>{work.title}</h1>
              </div>
            </div>
            <p className="lead">{work.description}</p>
            <nav aria-label="Project links" className="case-project-links">
              {work.scene === 'raceflow' && work.demo && <a href={work.demo}>
                {work.demoLabel} <ArrowIcon width="1em" height="1em" style={{ verticalAlign: '-.12em' }} />
              </a>}
              <a href={`/#${work.scene}`}>{work.scene === 'raceflow' ? 'Try mini demo' : 'Try it on my site'} ↓</a>
              {work.scene !== 'raceflow' && work.demo && <a href={work.demo}>{work.scene === 'trendyol' ? 'Open Telegram' : 'Open demo'} ↗</a>}
              <a href={repositoryUrl(work)}>GitHub ↗</a>
            </nav>
          </div>
          <figure className="cover">
            <button type="button" onClick={openPhoto} aria-haspopup="dialog" aria-label={'Open full view of ' + work.title} disabled={!interactive}>
              <ResponsiveImage media={cover} alt={work.alt} />
            </button>
            <figcaption>
              {work.slug === 'baku-raceflow' ? <span>Map © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></span> : <span>{work.field}</span>}
              <button type="button" onClick={openPhoto} aria-haspopup="dialog" disabled={!interactive}>Full size <span aria-hidden="true">⤢</span></button>
            </figcaption>
          </figure>
          <section className="reading">
            <div>
              <h2>{work.question}</h2>
              <p className="label">My role</p>
              <p>{notes.role}</p>
            </div>
            <div>
              <h3>What I built</h3><p>{notes.approach}</p>
              <h3>What changed</h3><p>{notes.result}</p>
              <h3>Scope</h3><p>{notes.scope}</p>
              {work.slug === 'baku-raceflow' && <RaceComparison />}
              <a className="proof" href={notes.proof.href}>{notes.proof.label} ↗</a>
            </div>
          </section>
        </article>
        <div className="adjacent">
          <a href={workPath(previous)} rel="prev" className="next"><span className="label">Previous project</span><span>← {previous.title}</span></a>
          <a href={workPath(next)} rel="next" className="next"><span className="label">Next project</span><span>{next.title} →</span></a>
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
  const [media] = useState(() => galleryFor(work));
  const [photo, setPhoto] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <>
      <CaseStudyArticle work={work} headingRef={headingRef} interactive openPhoto={(event) => {
        opener.current = event.currentTarget;
        setPhoto(0);
      }} />
      <MediaLightbox activeIndex={photo} media={media} onChange={setPhoto} returnFocusRef={opener} />
    </>
  );
}
