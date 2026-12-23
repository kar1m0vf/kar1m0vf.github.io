import { useCallback, useState } from 'react';
import { useLocale } from '../../i18n';
import { projectWorldsFor } from '../../data/projects';
import type { ProjectTheme, TrackerHandoffState, TrackerSignalResult } from '../../types';
import { ProjectVisual } from '../ProjectVisuals';

const storageKey = 'portfolio:tracker-blaster:v1';
const idle: TrackerHandoffState = { status: 'idle' };

function readHandoff(): TrackerHandoffState {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    if ((value?.status === 'settled' || value?.status === 'pending')
      && Number.isFinite(value.currentPrice)
      && ['held', 'memory', 'released'].includes(value.outcome)) {
      return { status: 'settled', currentPrice: value.currentPrice, outcome: value.outcome };
    }
  } catch { /* Private browsing can block session storage. */ }
  return idle;
}

export function useTrackerHandoff() {
  const [state, setState] = useState(readHandoff);
  const reset = useCallback(() => {
    setState(idle);
    try { sessionStorage.removeItem(storageKey); } catch { /* The page still shares state. */ }
  }, []);
  const resolve = useCallback((result: TrackerSignalResult) => {
    const next = { status: 'settled' as const, ...result };
    setState(next);
    try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* In memory only. */ }
  }, []);
  return { state, reset, resolve };
}

interface DemoProps { handoff?: ReturnType<typeof useTrackerHandoff>; showDesktopMedia?: boolean }

function Exhibit({ theme, handoff, showDesktopMedia = true }: DemoProps & { theme: ProjectTheme }) {
  const { locale } = useLocale();
  const project = projectWorldsFor(locale).find(item => item.theme === theme);
  if (!project) return null;
  return (
    <div className="demo-instrument">
      <ProjectVisual project={project} trackerHandoff={handoff?.state ?? null} showDesktopMedia={showDesktopMedia}
        onHandoffReset={handoff?.reset ?? null} onHandoffResolved={handoff?.resolve ?? null} />
    </div>
  );
}

export function NarDemo() { return <Exhibit theme="nar" />; }
export function PriceDemo(props: DemoProps) { return <Exhibit theme="trendyol" {...props} />; }
export function GameDemo(props: DemoProps) { return <Exhibit theme="blaster" {...props} />; }
