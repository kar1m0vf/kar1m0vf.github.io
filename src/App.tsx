import { useCallback, useEffect, useMemo, useState } from 'react';
import { BuilderModeHud } from './components/BuilderMode';
import { Contact } from './components/Contact';
import { CaseStudy } from './components/CaseStudy';
import { ExperienceRail } from './components/ExperienceRail';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Journey } from './components/Journey';
import { KControl } from './components/KControl';
import { WorkIndex } from './components/WorkIndex';
import './components/PersonalStory.css';
import { Profile } from './components/Profile';
import { SiteLoader } from './components/SiteLoader';
import { SceneNavigation } from './components/SceneNavigation';
import { WorkSequence } from './components/WorkSequence';
import { MiddleThread } from './components/thread/MiddleThread';
import { useActiveSection } from './hooks/useActiveSection';
import { useOrientationAnchor } from './hooks/useOrientationAnchor';
import { usePortfolioRoute } from './hooks/usePortfolioRoute';

const builderPreferenceKey = 'portfolio:builder:v1';

function readBuilderPreference() {
  try { return window.localStorage.getItem(builderPreferenceKey) === 'true'; }
  catch { return false; }
}

export default function App() {
  const { project, hasHome, headingRef, handleLink, openCaseStudy } = usePortfolioRoute();
  const [isLoading, setIsLoading] = useState(!project);
  const [mediaFailed, setMediaFailed] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const [middleReady, setMiddleReady] = useState(false);
  const [closingReady, setClosingReady] = useState(false);
  const [builderMode, setBuilderMode] = useState(readBuilderPreference);
  const homeSection = useActiveSection(isLoading || Boolean(project));
  const activeSectionId = project ? 'work' : homeSection;
  useOrientationAnchor(isLoading || Boolean(project));
  const handleHeroReady = useCallback(() => setHeroReady(true), []);
  const handleMiddleReady = useCallback(() => setMiddleReady(true), []);
  const handleClosingReady = useCallback(() => setClosingReady(true), []);
  const handleUnavailable = useCallback(() => setMediaFailed(true), []);
  const handleLoaded = useCallback(() => setIsLoading(false), []);
  const scenesReady = Number(heroReady) + Number(middleReady) + Number(closingReady);

  useEffect(() => {
    if (!isLoading) window.dispatchEvent(new Event('portfolio:ready'));
  }, [isLoading]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.builderMode = builderMode ? 'true' : 'false';
    try { window.localStorage.setItem(builderPreferenceKey, String(builderMode)); }
    catch { /* The setting still works when storage is unavailable. */ }
    return () => { delete root.dataset.builderMode; };
  }, [builderMode]);

  // Navigation and loader updates can reuse all of the mounted demos and their
  // dialogs. Each scene still receives its own interaction and context updates.
  const story = useMemo(() => (
    <main id="main-content">
      <Hero onReady={handleHeroReady} />
      <MiddleThread onReady={handleMiddleReady}>
        <WorkIndex />
        <Journey />
        <WorkSequence builderMode={builderMode} onCaseStudy={openCaseStudy} />
      </MiddleThread>
      <Contact onReady={handleClosingReady} />
    </main>
  ), [builderMode, handleHeroReady, handleMiddleReady, handleClosingReady, openCaseStudy]);

  if (mediaFailed) return <Profile retry />;

  return (
    <>
      {isLoading ? <SiteLoader scenesReady={scenesReady} onComplete={handleLoaded} onUnavailable={handleUnavailable} /> : null}
      <SceneNavigation enabled={!project} />
      <div aria-busy={isLoading} aria-hidden={isLoading} className="site" inert={isLoading ? true : undefined} onClick={handleLink}>
        <Header activeSection={activeSectionId} project={project} />
        {!project && <ExperienceRail activeId={activeSectionId} />}
        <KControl
          activeSection={activeSectionId}
          builderMode={builderMode}
          disabled={isLoading}
          onBuilderModeChange={setBuilderMode}
          project={project}
        />
        {!project && <BuilderModeHud
          activeSection={activeSectionId}
          enabled={builderMode}
          onDisable={() => setBuilderMode(false)}
        />}
        {hasHome && <div className="portfolio-home" hidden={Boolean(project)}>{story}</div>}
        {project && <CaseStudy key={project.slug} work={project} headingRef={headingRef} />}
      </div>
    </>
  );
}
