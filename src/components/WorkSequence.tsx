import { projectWorlds } from '../data/projects';
import { selectedWork, repositoryUrl, type DemoId } from '../data/work';
import { ArrowDownIcon, ArrowIcon } from './Icons';
import { BuilderLayerPanel } from './BuilderMode';
import { ProjectBuildDetails } from './ProjectBuildDetails';
import { ThreadPassage } from './thread/ThreadPassage';
import { RaceDemo } from './lab/RaceDemo';
import { DocumentDemo } from './lab/DocumentDemo';
import { WorkflowDemo } from './lab/WorkflowDemo';
import { NarDemo, PriceDemo, GameDemo, useTrackerHandoff } from './lab/LegacyDemos';

const prompts: Record<DemoId, string> = {
  raceflow: 'Direct 3,000 race fans to the metro. See how the route changes the wait for regular passengers.',
  abb: 'Request a statement and review it from the other side of the desk. A team prototype for Baku Design Academy.',
  shadowops: 'Review a proposed automation. If the browser loses the result, decide what to do next.',
  nar: 'Follow a cake from the storefront to its ingredients. Save it to your favourites.',
  trendyol: 'Set a target. Should a midnight price drop wake you up?',
  blaster: 'Try a 15-second round of my desktop game. Drag to move or use the arrow keys.',
};

const number = (value: number) => String(value).padStart(2, '0');

export function WorkSequence({ builderMode }: { builderMode: boolean }) {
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
                <ProjectBuildDetails project={project} />
                <a href={repositoryUrl(work)} target="_blank" rel="noreferrer">GitHub <ArrowIcon /></a>
                {work.demo && <a href={work.demo} target="_blank" rel="noreferrer">
                  {id === 'trendyol' ? 'Open live bot' : id === 'nar' ? 'View live demo' : 'Full demo'} <ArrowIcon />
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
