import { useCallback, useEffect, useState } from 'react';
import { BuilderModeHud } from './components/BuilderMode';
import { Contact } from './components/Contact';
import { ExperienceRail } from './components/ExperienceRail';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Journey } from './components/Journey';
import { KControl } from './components/KControl';
import { WorkIndex } from './components/WorkIndex';
import './components/PersonalStory.css';
import { SiteLoader } from './components/SiteLoader';
import { SceneNavigation } from './components/SceneNavigation';
import { WorkSequence } from './components/WorkSequence';
import { MiddleThread } from './components/thread/MiddleThread';
import { siteSections } from './data/siteSections';
import { useActiveSection } from './hooks/useActiveSection';
import { useOrientationAnchor } from './hooks/useOrientationAnchor';

const builderPreferenceKey = 'portfolio:builder:v1';

function readBuilderPreference() {
  try { return window.localStorage.getItem(builderPreferenceKey) === 'true'; }
  catch { return false; }
}

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [heroReady, setHeroReady] = useState(false);
  const [middleReady, setMiddleReady] = useState(false);
  const [closingReady, setClosingReady] = useState(false);
  const [builderMode, setBuilderMode] = useState(readBuilderPreference);
  const activeSectionId = useActiveSection(isLoading);
  useOrientationAnchor(isLoading);
  const activeSection = siteSections.find((section) => section.id === activeSectionId) ?? siteSections[0];
  const handleHeroReady = useCallback(() => setHeroReady(true), []);
  const handleMiddleReady = useCallback(() => setMiddleReady(true), []);
  const handleClosingReady = useCallback(() => setClosingReady(true), []);
  const handleLoaded = useCallback(() => setIsLoading(false), []);
  const scenesReady = Number(heroReady) + Number(middleReady) + Number(closingReady);

  useEffect(() => {
    if (!isLoading) window.dispatchEvent(new Event('portfolio:ready'));
  }, [isLoading]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.experienceSection = activeSection.id;

    return () => {
      delete root.dataset.experienceSection;
    };
  }, [activeSection]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.builderMode = builderMode ? 'true' : 'false';
    try { window.localStorage.setItem(builderPreferenceKey, String(builderMode)); }
    catch { /* The setting still works when storage is unavailable. */ }
    return () => { delete root.dataset.builderMode; };
  }, [builderMode]);

  return (
    <>
      {isLoading ? <SiteLoader scenesReady={scenesReady} onComplete={handleLoaded} /> : null}
      <SceneNavigation />
      <div aria-busy={isLoading} aria-hidden={isLoading} className="site" inert={isLoading ? true : undefined}>
        <Header activeSection={activeSectionId} />
        <ExperienceRail activeId={activeSectionId} />
        <KControl
          activeSection={activeSectionId}
          builderMode={builderMode}
          disabled={isLoading}
          onBuilderModeChange={setBuilderMode}
        />
        <BuilderModeHud
          activeSection={activeSectionId}
          enabled={builderMode}
          onDisable={() => setBuilderMode(false)}
        />
        <main id="main-content">
          <Hero onReady={handleHeroReady} />
          <MiddleThread onReady={handleMiddleReady}>
            <WorkIndex />
            <Journey />
            <WorkSequence builderMode={builderMode} />
          </MiddleThread>
          <Contact onReady={handleClosingReady} />
        </main>
      </div>
    </>
  );
}
