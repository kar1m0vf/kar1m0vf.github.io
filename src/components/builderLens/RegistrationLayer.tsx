import { useEffect, useLayoutEffect, useState } from 'react';
import Registration from './Registration';

type Target = { anchor: Element; scene: string; standby?: boolean };
type Mark = Target & { id: number; until?: number };
const exitMs = 180;

// Keep the fade on the old subject, not an overlay at its former viewport
// coordinates. During the flight, the 3D, SVG cut and map share ownership
// and their opacity is controlled by the same scroll sample as the artwork.
export default function RegistrationLayer({ anchor, scene }: {
  anchor: Element | null | undefined; scene: string | undefined;
}) {
  const [state, setState] = useState<{ marks: Mark[]; nextId: number }>({ marks: [], nextId: 0 });
  useLayoutEffect(() => {
    const targets: Target[] = anchor && scene ? [{ anchor, scene }] : [];
    if (scene === 'connections' && anchor instanceof HTMLCanvasElement) {
      const map = document.querySelector('#raceflow .race-demo__diagram');
      const lens = map?.querySelector('.race-demo__lens');
      if (lens) targets.push({ anchor: lens, scene });
      if (map) targets.push({ anchor: map, scene: 'raceflow', standby: true });
    }
    const now = performance.now();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setState(previous => {
      let nextId = previous.nextId;
      const marks: Mark[] = [];
      for (const target of targets) {
        const match = previous.marks.find(mark => mark.anchor === target.anchor && mark.scene === target.scene);
        marks.push({ ...target, id: match?.id ?? nextId++ });
      }
      if (!reduced) {
        const fading = previous.marks.filter(mark => mark.anchor.isConnected && !marks.some(active => active.id === mark.id)
          && (mark.until === undefined || mark.until > now));
        for (const mark of fading.slice(-3)) marks.push({ ...mark, until: mark.until ?? now + exitMs });
      }
      if (!marks.length && !previous.marks.length) return previous;
      return { marks, nextId };
    });
  }, [anchor, scene]);
  useEffect(() => {
    const end = Math.min(...state.marks.map(mark => mark.until ?? Infinity));
    if (!Number.isFinite(end)) return;
    const timer = window.setTimeout(() => {
      const now = performance.now();
      setState(previous => ({ ...previous, marks: previous.marks.filter(mark => mark.until === undefined || mark.until > now) }));
    }, Math.max(0, Math.ceil(end - performance.now())) + 1);
    return () => window.clearTimeout(timer);
  }, [state.marks]);
  return <>{state.marks.filter(mark => mark.anchor.isConnected).map(mark => <Registration
    key={mark.id} anchor={mark.anchor} scene={mark.scene}
    leaving={mark.until !== undefined} standby={mark.standby}
  />)}</>;
}
