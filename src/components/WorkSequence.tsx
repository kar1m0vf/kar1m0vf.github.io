import { Fragment, useLayoutEffect, useRef } from 'react';
import { RivenChapter } from './RivenChapter';
import { RivenHeroShip } from './RivenHeroShip';
import { RivenHomeEcho } from './RivenHomeEcho';
import { RivenSeam } from './RivenSeam';
import './RivenIntegration.css';
import { projectWorlds } from '../data/projects';
import { selectedWork, repositoryUrl, type DemoId, type Work } from '../data/work';
import { ArrowDownIcon, ArrowIcon } from './Icons';
import { ProjectBuildDetails } from './ProjectBuildDetails';
import { ThreadPassage } from './thread/ThreadPassage';
import { RaceDemo } from './lab/RaceDemo';
import { DocumentDemo } from './lab/DocumentDemo';
import { WorkflowDemo } from './lab/WorkflowDemo';
import { NarDemo, PriceDemo, GameDemo, useTrackerHandoff } from './lab/LegacyDemos';

const prompts: Record<DemoId, string> = {
  raceflow: 'After the race, 3,000 fans head for the metro. Can signs cut the wait for regular passengers?',
  abb: 'Order a bank statement, then switch seats to approve it. A team prototype for Baku Design Academy.',
  shadowops: 'ShadowOps learns browser tasks. Review its plan to flag a duplicate payment.',
  nar: 'Pick a cake from my bakery storefront, change the quantity or save it for later.',
  trendyol: 'My Telegram bot tracks prices. Set a target and test a midnight discount.',
  blaster: 'Drag or use the arrow keys to dodge the drones. Your ship fires automatically.',
};

const number = (value: number) => String(value).padStart(2, '0');

export function WorkSequence({ onCaseStudy }: {
  onCaseStudy: (work: Work, opener: HTMLButtonElement | null) => void;
}) {
  const handoff = useTrackerHandoff();
  const layoutRuler = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const ruler = layoutRuler.current, host = ruler?.parentElement;
    if (!ruler || !host) return;
    // A toolbar is not a new device layout. Expanding all five *preceding*
    // cards together across a density breakpoint can jump the Blaster camera
    // several hundred pixels. This only selects the original card spacing;
    // visible glass, camera, actions and overlays are still responsive.
    const size = () => {
      const h = ruler.offsetHeight;
      const density = h <= 740 ? 'short' : h <= 780 ? 'compact' : 'regular';
      if (host.dataset.labDensity !== density) host.dataset.labDensity = density;
    };
    size();
    const observer = new ResizeObserver(size);
    observer.observe(ruler);
    return () => observer.disconnect();
  }, []);
  const demos = {
    raceflow: <RaceDemo />,
    abb: <DocumentDemo />,
    shadowops: <WorkflowDemo />,
    nar: <NarDemo />,
    trendyol: <PriceDemo handoff={handoff} />,
    blaster: null,
  };
  return (
    <div className="lab-sequence">
      <span className="lab-layout-ruler" ref={layoutRuler} aria-hidden="true" />
      <ThreadPassage />
      {selectedWork.map((work, index) => {
        const id = work.scene;
        const next = selectedWork[index + 1];
        const project = {
          id, index: number(index + 1), title: work.title,
          stack: projectWorlds.find(item => item.id === id)?.stack ?? work.tech.split(' · '),
        };
        if (id === 'blaster') {
          return (
            <Fragment key={id}>
              <RivenHomeEcho />
              <RivenSeam />
              <section className="riven-world" id="blaster" aria-labelledby="blaster-title">
                <RivenChapter
                  renderShip={<RivenHeroShip />}
                  game={<GameDemo handoff={handoff} showDesktopMedia={false} />}
                  links={<>
                    <ProjectBuildDetails project={project} onCaseStudy={onCaseStudy} />
                    <a href={repositoryUrl(work)} target="_blank" rel="noreferrer">GitHub <ArrowIcon /></a>
                    <a className="lab__next" href="#contact" data-riven-jump="" aria-label="Contact Kamil">Contact <ArrowDownIcon /></a>
                  </>}
                />
              </section>
            </Fragment>
          );
        }
        return (
          <section className="lab" id={id} key={id} aria-labelledby={id + '-title'}>
            <div className="section-shell lab__shell">
              <div className="lab__head">
                <span>Demo　{project.index} / {number(selectedWork.length)}</span>
                <span>{work.field}</span>
                <a data-work={work.slug} href="#work">All projects <ArrowIcon /></a>
              </div>
              <div className="lab__body">
                <div className="lab__intro">
                  <div className="lab__object" aria-hidden="true" />
                  <div className="lab__info">
                    <span>{work.tech}</span>
                    <h2 id={id + '-title'}>{work.title}</h2>
                  </div>
                  <p>{prompts[id]}</p>
                </div>
                <div className="lab__stage">
                  <span className="exhibit-brackets" aria-hidden="true" />
                  {demos[id]}
                </div>
              </div>
              <div className="lab__foot">
                <ProjectBuildDetails project={project} onCaseStudy={onCaseStudy} />
                <a href={repositoryUrl(work)} target="_blank" rel="noreferrer">GitHub <ArrowIcon /></a>
                {work.demo && <a href={work.demo} target="_blank" rel="noreferrer">
                  {id === 'trendyol' ? 'Open live bot' : id === 'nar' ? 'View live demo' : 'Full demo'} <ArrowIcon />
                </a>}
                <a href={id === 'trendyol' && next?.scene === 'blaster' ? '#blaster-passage' : next ? '#' + next.scene : '#contact'} className="lab__next" data-riven-passage={id === 'trendyol' && next?.scene === 'blaster' ? '' : undefined} aria-label={next ? undefined : 'Contact Kamil'}>
                  <span>{next ? 'Next' : 'Contact'}</span>
                  {next && <strong>{next.title}</strong>} <ArrowDownIcon />
                </a>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
