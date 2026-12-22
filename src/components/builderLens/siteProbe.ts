import { useLayoutEffect, useState } from 'react';
import { selectedWork, type Work } from '../../data/work';
import { probeAttributes, readProbe, type Probe } from './probes';

export type Spacing = 'stack' | 'section' | 'explode';
interface Monogram { spacing: Spacing; angle: number; gap: number; layers: number }
interface Reading extends Probe {
  scene: string;
  pixels?: string | undefined;
  spacing?: Spacing | undefined;
  slot?: HTMLElement | null | undefined;
}

const path = 'https://github.com/kar1m0vf/kar1m0vf.github.io/blob/ea6b08d7876261b132fda5073969642468b9b444/src/components/';
const code = (file: string) => ({ label: file.split('/').pop()!, href: path + file });
const field = (label: string, value: string) => ({ label, value });
const box = (width: number, height: number) => Math.round(width) + ' × ' + Math.round(height);

// Canvas backing size is observable without requesting a drawing context, reading
// pixels, or waking the GPU. It isn't the screen's device-pixel ratio or FPS.
function dimensions(canvas: HTMLCanvasElement | null) {
  if (!canvas?.clientWidth || !canvas.clientHeight) return;
  return box(canvas.clientWidth, canvas.clientHeight) + ' CSS → ' + box(canvas.width, canvas.height) + ' buffer px';
}

function inspect(root: HTMLElement, project: Work | undefined, monogram: Monogram | undefined): Reading {
  const scene = root.id;
  if (project) {
    const image = root.querySelector<HTMLImageElement>('.cover img');
    const rendered = image?.clientWidth && image.clientHeight ? box(image.clientWidth, image.clientHeight) : '—';
    const file = image?.currentSrc.split('/').pop() || 'Selecting…';
    return {
      scene: 'case', title: 'Image selection', provenance: project.title,
      values: [field('CSS px', rendered), field('Candidate', file)],
      detail: 'Resize the window. The browser picks a source from the responsive image set, and may reuse a larger file it has already cached.',
      source: code('ResponsiveImage.tsx'), anchor: image, watch: image,
    };
  }

  const demo = selectedWork.find(work => work.scene === scene);
  const single = scene === 'top' || scene === 'contact';
  const host = single ? root.querySelector('.thread-sculpture') : document.querySelector('.continuous-story');
  const canvas = host?.querySelector<HTMLCanvasElement>(single ? 'canvas' : '.continuity-canvas canvas') ?? null;
  const renderer = host?.getAttribute('data-renderer');
  const live = renderer === 'ready' && !!canvas;
  const pixels = live ? dimensions(canvas) : undefined;
  const phase = live ? canvas.dataset.phase || '—' : renderer || '—';
  if (demo) return { ...readProbe(demo.scene, root), scene, pixels, slot: root.querySelector<HTMLElement>('.lab__intro > p') };

  if (scene === 'journey') {
    const tab = root.querySelector('[role=tab][aria-selected=true]');
    const panel = root.querySelector<HTMLElement>('[role=tabpanel][aria-hidden=false]');
    return {
      scene, title: 'Tab state', provenance: 'React · History API',
      values: [field('Active', tab?.id.replace('journey-tab-', 'index ') || '—'),
        field('Panels', String(root.querySelectorAll('[role=tabpanel]').length)),
        field('Inert', String(root.querySelectorAll('[role=tabpanel][inert]').length))],
      detail: 'Switch tabs. The selected panel stays in the accessibility tree. The other panels keep their layout but cannot receive focus. The selection is saved on the current history entry.',
      source: code('Journey.tsx'), anchor: panel, watch: root.querySelector('.life-story__tabs'),
    };
  }
  if (scene === 'work') {
    const selection = Number(root.dataset.selection);
    return {
      scene, pixels, title: 'Scene selection', provenance: live ? 'Shared WebGL surface' : 'Project index',
      values: [field('Index', String(selection)), field('Project', selectedWork[selection]?.scene || '—'), field('Phase', phase)],
      detail: live ? 'Switch projects. The selected index drives both the caption and the model. A single cropped canvas follows the page, so the last rendered frame still scrolls with the text.' :
        'The selected index drives the image and the caption together.',
      source: code('thread/createMiddleScene.ts'), anchor: root.querySelector('.work-index__stage'), watch: root,
    };
  }
  if (scene === 'connections') {
    const map = document.getElementById('raceflow');
    const projected = live && map?.matches('[data-landing]:not(:has(:focus-visible:not([data-scene-focus])))');
    const passage = live && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const trace = projected ? Math.round(Number(map!.style.getPropertyValue('--landing-trace')) * 100) + '%' : '—';
    return {
      scene, pixels, title: passage ? 'Match cut' : 'Passage preview',
      provenance: passage ? 'Scroll · 3D to SVG' : 'Static chapter',
      values: [field('Phase', passage ? phase : 'still'),
        field('Camera Z', passage ? canvas.dataset.cameraZ || '—' : '—'), field('Path reveal', trace)],
      detail: passage
        ? 'Scroll through the tunnel, then reverse. The bracket tracks the projected light, not the whole tunnel. On tall screens the final aperture aligns with the SVG origin (346, 149).'
        : 'The static passage skips the camera flight. Its text and onward link remain available.',
      source: code(passage ? 'thread/raceLanding.ts' : 'thread/ThreadPassage.tsx'),
      anchor: passage ? canvas : root.querySelector('.thread-passage__copy'), watch: map,
    };
  }
  if (scene === 'contact') {
    const active = !!root.querySelector('a:is(:hover,:focus), button:is(:hover,:focus)');
    return {
      scene, pixels, title: 'Lancer departure', provenance: live ? 'Three.js · input' : 'Contact',
      values: [field('Model', 'Lancer'), field('Link focus / hover', active ? 'on' : 'off'), field('Phase', phase)],
      detail: live
        ? 'Hover or focus a contact link with motion enabled. The Lancer banks gently toward the input. A bevelled center rail, swept fins and one amber engine come from the original game’s ship.'
        : 'A still rendered from the same Lancer model preserves the departure silhouette without WebGL.',
      source: { label: 'Original Lancer sprite', href: 'https://github.com/kar1m0vf/blaster-game/blob/v1.3.0/blaster/orbit_sprites.py#L82-L98' },
      anchor: root.querySelector('.letter-art'),
      watch: host ?? null,
    };
  }
  const ready = live ? monogram : undefined;
  const hitArea = root.querySelector<HTMLElement>('.entry-rotate');
  return {
    scene, pixels, title: 'Monogram', provenance: ready ? 'Three.js · local coordinates' : 'Entry renderer',
    values: ready ? [field('Gap', ready.gap.toFixed(3) + ' u'), field('Spin', Math.round(ready.angle) + '°'), field('Phase', phase)] :
      [field('Phase', phase)],
    detail: ready ? 'Separate the seven slices of the K. Gap is measured in scene units between layer origins. Spin tracks horizontal input. Scroll to see how the entry changes phase.' :
      'The cutaway controls require the active 3D renderer. A static vector is used if the canvas is unavailable.',
    spacing: ready?.spacing, source: code('thread/sculptureKit.ts'),
    anchor: live ? (hitArea?.offsetWidth ? hitArea : root.querySelector('.thread-story__sticky'))
      : renderer === 'fallback' ? root.querySelector('.thread-sculpture__fallback') : null,
    watch: host ?? null, slot: ready ? root.querySelector<HTMLElement>('.entry-credit') : null,
  };
}

// Follow the site's own chapter marker. The pinned tunnel is the one stop
// between navigable sections; never let the hidden home win on case routes.
export function useSiteProbe(activeSection: string, project: Work | undefined, enabled: boolean) {
  const [reading, setReading] = useState<Reading>();
  useLayoutEffect(() => {
    if (!enabled) return;
    const base = document.getElementById(project ? 'case-content' : activeSection);
    if (!base) return;
    const tunnel = !project && (activeSection === 'journey' || activeSection === 'raceflow')
      ? document.getElementById('connections') : null;
    const race = tunnel ? document.getElementById('raceflow') : null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let monogram: Monogram | undefined;
    let frame = 0;
    let last = '';
    let previous: Reading | undefined;
    const schedule = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(sample);
    };
    const observer = new MutationObserver(schedule);
    const resize = new ResizeObserver(schedule);
    const sample = () => {
      frame = 0;
      const rect = tunnel?.getBoundingClientRect();
      const marker = window.innerHeight * .42;
      const flight = !reduced.matches && tunnel?.closest('.continuous-story[data-renderer=ready]');
      const landing = flight && race?.matches('[data-landing]:not(:has(:focus-visible:not([data-scene-focus])))');
      // The tunnel's outer block extends an extra viewport into RaceFlow.
      // Only its sticky travel and actual SVG handoff own the instrument.
      const end = flight ? window.innerHeight : marker;
      const insidePassage = rect && rect.top <= marker && rect.bottom > end;
      const current = tunnel && (insidePassage || landing) ? tunnel : base;
      const next = inspect(current, project, monogram);
      if (next.watch !== previous?.watch || next.scene !== previous?.scene || next.anchor !== previous?.anchor) {
        observer.disconnect();
        resize.disconnect();
        if (next.watch) {
          const isSite = !next.slot || current.id === 'top';
          const attributes = isSite ? ['data-selection', 'aria-selected', 'data-renderer', 'data-landing'] : probeAttributes;
          if (current === tunnel) attributes.push('style');
          observer.observe(next.watch, { attributes: true, subtree: current.id === 'journey', attributeFilter: attributes });
        }
        if (next.anchor) resize.observe(next.anchor);
        if (!project && current.id !== 'journey') {
          const host = current.matches('#top,#contact') ? current.querySelector('.thread-sculpture') : document.querySelector('.continuity-canvas');
          if (host) observer.observe(host, { subtree: true, childList: true, attributes: true,
            attributeFilter: ['width', 'height', 'data-renderer', 'data-phase', 'data-camera-z'] });
        }
      }
      const key = JSON.stringify([next.scene, next.values, next.pixels, next.spacing, next.detail]);
      if (last !== key || previous?.anchor !== next.anchor || previous?.slot !== next.slot) setReading(next);
      previous = next;
      last = key;
    };
    const receive = (event: Event) => {
      monogram = (event as CustomEvent<Monogram>).detail;
      schedule();
    };
    const controller = new AbortController();
    const signal = controller.signal;
    if (!project && base.id === 'top') {
      window.addEventListener('builder:monogram', receive, { signal });
      window.dispatchEvent(new Event('builder:request'));
    }
    if (tunnel) {
      window.addEventListener('scroll', schedule, { passive: true, signal });
      race?.addEventListener('focusin', schedule, { signal });
      race?.addEventListener('focusout', schedule, { signal });
      reduced.addEventListener('change', schedule, { signal });
    }
    if (base.id === 'contact') for (const name of ['pointerover','pointerleave','focusin','focusout']) base.addEventListener(name, schedule, { signal });
    if (project) base.addEventListener('load', schedule, { capture: true, signal });
    document.addEventListener('visibilitychange', schedule, { signal });
    window.addEventListener('resize', schedule, { signal });
    sample();
    return () => {
      controller.abort();
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [activeSection, project, enabled]);
  return reading;
}
