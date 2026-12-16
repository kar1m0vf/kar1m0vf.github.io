import { projectWorlds } from '../data/projects';
import { selectedWork, repositoryUrl, type DemoId, type Work } from '../data/work';
import { ArrowDownIcon, ArrowIcon } from './Icons';
import { BuilderLayerPanel } from './BuilderMode';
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

export function WorkSequence({ builderMode, onCaseStudy }: {
  builderMode: boolean;
  onCaseStudy: (work: Work, opener: HTMLButtonElement | null) => void;
}) {
  const handoff = useTrackerHandoff();
  const demos = {
    raceflow: <RaceDemo />,
    abb: <DocumentDemo />,
    shadowops: <WorkflowDemo />,
    nar: <NarDemo />,
    trendyol: <PriceDemo handoff={handoff} />,
    blaster: <GameDemo handoff={handoff} />,
  };
  return (
    <div className="lab-sequence">
      <ThreadPassage />
      {selectedWork.map((work, index) => {
        const id = work.scene;
        const next = selectedWork[index + 1];
        const project = {
          id, index: number(index + 1), title: work.title,
          stack: projectWorlds.find(item => item.id === id)?.stack ?? work.tech.split(' · '),
        };
        return (
          <section className="lab" id={id} key={id} aria-labelledby={id + '-title'} data-builder-world={id}>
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
                  {work.demoLabel ?? (id === 'trendyol' ? 'Open live bot' : id === 'nar' ? 'View live demo' : 'Full demo')} <ArrowIcon />
                </a>}
                <a href={next ? '#' + next.scene : '#contact'} className="lab__next" aria-label={next ? undefined : 'Contact Kamil'}>
                  <span>{next ? 'Next' : 'Contact'}</span>
                  {next && <strong>{next.title}</strong>} <ArrowDownIcon />
                </a>
              </div>
              {builderMode && <BuilderLayerPanel project={project} />}
            </div>
          </section>
        );
      })}
    </div>
  );
}
