import { controlOverlayEvent, isSceneRenderingSuspended } from '../../utils/controlOverlay';
import { readEntryHandoff } from '../../utils/entryHandoff';
import { reportSceneFrame, sceneJumpEvent } from '../../utils/sceneNavigation';
import {
  AdditiveBlending, BufferGeometry, Curve, Float32BufferAttribute, PerspectiveCamera,
  PointLight, Points, PointsMaterial, Scene, Vector2,
  Vector3, type Group,
} from 'three';
import { createMonogram } from './sculptureKit';
import { monogramControl } from './monogramControl';
import { createThreadLight } from './threadLight';
import { createThreadComposer, createThreadRenderer } from './threadRenderer';
import { SceneBufferResize } from './SceneBufferResize';
import { mobileGraphicsBudget } from './mobileGraphics';
import { createMobileGlassGauge } from './mobileGlass';

type ThreadShip = {
  root: Group;
  pose: (time: number, x: number, y: number, approach: number, viewWidth: number, viewHeight: number, engagement: number) => void;
  dispose: () => void;
};

interface SceneOptions {
  framing: 'intro' | 'riven' | 'closing';
  shipFactory?: () => ThreadShip;
  getProgress: () => number;
  reduced: boolean;
  onReady: () => void;
  onUnavailable: () => void;
}

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type Shape = 'knot' | 'aperture' | 'thread';

/** All shapes share topology, so the cable opens continuously rather than swapping models. */
export class ThreadCurve extends Curve<Vector3> {
  constructor(private readonly shape: Shape) { super(); }
  getPoint(t: number, target = new Vector3()) {
    const a = t * TAU;
    if (this.shape === 'knot') {
      const r = 1.45 + 0.57 * Math.cos(3 * a);
      return target.set(r * Math.cos(2 * a), r * Math.sin(2 * a), 0.75 * Math.sin(3 * a));
    }
    if (this.shape === 'aperture') {
      return target.set(2.1 * Math.cos(a), 2.1 * Math.sin(a), 0.16 * Math.sin(3 * a));
    }
    return target.set(-8 + 16 * t, 1.5 * Math.sin(a * 1.15) - 1.1, 0.5 * Math.cos(a));
  }
}

export interface ThreadSceneController {
  dispose: () => void;
  setReduced: (value: boolean) => void;
}

export function createThreadScene(host: HTMLElement, options: SceneOptions): ThreadSceneController | null {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  // Both spacecraft already have an authored exhaust and halo. On phones
  // bypass the eleven bloom targets, not the hull, materials, lights or jet.
  const direct = options.framing !== 'intro' && mobileGraphicsBudget().matches;
  const handheldVanguard = direct && options.framing === 'riven';
  const flight = handheldVanguard ? host.closest<HTMLElement>('.flight') : null;
  const renderer = createThreadRenderer(canvas, direct);
  if (!renderer) return null;

  const mobile = () => host.clientWidth < 768;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, direct ? 1.15 : mobile() ? 1.35 : 1.7);
  renderer.setPixelRatio(pixelRatio);
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 70);
  camera.position.set(0, 0, 9.3);
  const environment = createThreadLight(renderer);
  scene.environment = environment.texture;

  const footer = host.closest<HTMLElement>('#contact');
  const ship = options.shipFactory?.();
  if (ship) canvas.dataset.model = options.framing === 'closing' ? 'lancer' : 'vanguard';
  const monogram = options.framing === 'intro' ? createMonogram() : null;
  const handle = host.closest('#top')?.querySelector<HTMLButtonElement>('.entry-rotate');
  const rotation = handle && monogram ? monogramControl(handle) : null;
  if (monogram) scene.add(monogram.root);
  if (ship) scene.add(ship.root);

  const keyLight = new PointLight(0xffffff, 65, 20, 2);
  keyLight.position.set(-2, 5, 6);
  const blueLight = new PointLight(0xffffff, 45, 16, 2);
  if (ship) {
    // Low-key fill: the cockpit is dark jade, and the warm lip should read
    // as a strip of machined metal, not a uniformly self-lit cream hull.
    scene.environmentIntensity = .66;
    keyLight.intensity = 40;
    blueLight.intensity = 21;
  }
  blueLight.position.set(4, -2, 3);
  scene.add(keyLight, blueLight);

  // A sparse, deterministic field gives the camera movement a depth reference.
  const starPositions = new Float32Array(72 * 3);
  for (let i = 0; i < 72; i += 1) {
    starPositions[i * 3] = Math.sin(i * 127.1) * 10;
    starPositions[i * 3 + 1] = Math.cos(i * 311.7) * 6;
    starPositions[i * 3 + 2] = -2 - (i % 7);
  }
  const starsGeometry = new BufferGeometry();
  starsGeometry.setAttribute('position', new Float32BufferAttribute(starPositions, 3));
  const starsMaterial = new PointsMaterial({ color: 0xffffff, size: 0.014, transparent: true, opacity: 0.38, depthWrite: false, blending: AdditiveBlending });
  const stars = new Points(starsGeometry, starsMaterial);
  if (!ship) scene.add(stars);

  const pipeline = direct ? null : createThreadComposer(renderer, scene, camera, !ship);

  let width = 0;
  let height = 0;
  let inView = true;
  let disposed = false;
  let contextAvailable = true;
  let frameId = 0;
  let lastTime = 0;
  let nextShipFrame = 0;
  let lastTravel = -Infinity;
  let quietTimer: number | undefined;
  let elapsed = 0;
  let reduced = options.reduced;
  let firstRender = true;
  let compiled = false;
  let compileTimer: number | undefined;
  let pointerBounds: DOMRect | null = null;
  let inspecting = document.documentElement.dataset.builderMode === 'true';
  let spacing: 'stack' | 'section' | 'explode' = 'section';
  let spread = 0;
  let engagement = 0;
  let footerPointer = false;
  let footerFocus = false;
  let lastSample = -Infinity;
  const pointer = new Vector2();
  const smoothedPointer = new Vector2();

  const render = (time: number) => {
    frameId = 0;
    if (disposed || !contextAvailable || !compiled || (!inView && !firstRender) || document.hidden || isSceneRenderingSuspended()) return;
    // A warm ship from a reversal can remain resident while the visitor
    // passes back through the close-up. Its CSS flight keeps moving, but
    // there's no reason to render until the approach settles again.
    if (flight && !firstRender && !flight.hasAttribute('data-approach-settled')) return;
    if (direct && !firstRender && !reduced && document.documentElement.dataset.sceneTransition !== 'settling') {
      // The ship changes position/scale with the native scroll transform, not
      // through this WebGL pass. Reuse the last completed surface during
      // travel; relight it once at rest instead of competing with the scenery.
      const busyFor = 110 - (performance.now() - lastTravel);
      if (handheldVanguard && busyFor > 0) {
        if (quietTimer === undefined) quietTimer = window.setTimeout(() => {
          quietTimer = undefined; schedule();
        }, busyFor + 1);
        return;
      }
      // Idle roll/exhaust need not submit 60–120 copies of almost the same
      // picture each second. Keep timestamp-based movement, including Lancer's
      // independent jet. Never throttle the containing CSS scroll transform.
      if (time + 1 < nextShipFrame) {
        frameId = requestAnimationFrame(render);
        return;
      }
    }
    const dt = lastTime ? Math.min((time - lastTime) / 1000, direct ? .08 : .04) : .016;
    if (direct) {
      const interval = 1000 / 30;
      nextShipFrame = nextShipFrame && time - nextShipFrame < interval
        ? nextShipFrame + interval : time + interval;
    }
    lastTime = time;
    elapsed += reduced ? 0 : dt;
    const p = reduced ? 0 : clamp(options.getProgress());
    const entry = options.framing === 'intro' && p < .001 && !reduced ? readEntryHandoff(time) : null;
    smoothedPointer.lerp(pointer, 1 - Math.exp(-dt * 3));
    const viewHeight = 2 * 9.3 * Math.tan(19 * Math.PI / 180);
    const viewWidth = viewHeight * camera.aspect;
    if (monogram) {
      const portrait = width / height < .98;
      const reveal = entry?.progress ?? 1;
      const travel = smooth(.04, .9, p);
      // Match the SVG's screen bounds, then pull the physical layers into the landscape.
      const startX = entry ? (entry.x - .5) * viewWidth : 0;
      const startY = entry ? (.5 - entry.y) * viewWidth / camera.aspect : 0;
      monogram.root.position.x = startX * (1 - reveal);
      monogram.root.position.y = mix(startY, (portrait ? .04 : .24) + p * .77, reveal);
      monogram.root.rotation.y = rotation?.update(dt) ?? 0;
      const fullScale = portrait ? Math.min(.63, viewWidth * .18, Math.max(.36, (height - 355) / 660))
        : Math.min(height < 550 ? .57 : .81, viewWidth * .073);
      const entryScale = entry ? entry.width * viewWidth / 3.7 : fullScale;
      // Disassemble the original seven slices, not a second model or camera.
      // Keep the loader silhouette and rejoin the normal scroll trajectory.
      if (inspecting || spread) {
        const target = !inspecting || spacing === 'stack' ? 0 : spacing === 'section' ? 1 : 2;
        spread = reduced || firstRender ? target : mix(spread, target, 1 - Math.exp(-dt * 9));
        if (Math.abs(spread - target) < .001) spread = target;
      }
      const cutaway = spread * reveal * (1 - travel);
      const fit = 1 - cutaway * (portrait ? .085 : .132);
      monogram.root.scale.setScalar(mix(entryScale, fullScale, reveal) * fit);
      monogram.pose(elapsed, smoothedPointer.x, smoothedPointer.y, travel, reveal, cutaway);
      camera.position.set(0, 0, 9.3 - travel * 5.4);
      keyLight.position.x = -2.5 + smoothedPointer.x * 2 + Math.sin(elapsed * .49);
      stars.rotation.z = -p * .32;
      if (pipeline) pipeline.bloom.strength = .14;
    } else if (ship) {
      if (footer && !reduced) {
        engagement = mix(engagement, Number(footerPointer || footerFocus), 1 - Math.exp(-dt * 4));
      }
      ship.pose(elapsed, smoothedPointer.x, smoothedPointer.y, smooth(.03, .98, p), viewWidth, viewHeight, engagement);
      keyLight.position.x = -1.8 + smoothedPointer.x * 2 + Math.sin(elapsed * .54);
      blueLight.position.y = -1 + Math.sin(elapsed * .51) * 2;
      stars.rotation.z = p * .23 - elapsed * .009;
      if (pipeline) pipeline.bloom.strength = .14;
    }
    const phase = monogram ? (p < .29 ? 'monogram' : p < .68 ? 'unfold' : 'passage') : options.framing === 'riven' ? 'riven-vanguard' : 'riven-departure';
    if (canvas.dataset.phase !== phase) canvas.dataset.phase = phase;
    try {
      bufferResize.flush((nextWidth, nextHeight) => {
        renderer.setSize(nextWidth, nextHeight, false);
        pipeline?.composer.setSize(nextWidth, nextHeight);
      });
      if (pipeline) pipeline.composer.render(dt); else renderer.render(scene,camera);
    }
    catch {
      contextAvailable = false;
      options.onUnavailable();
      return;
    }
    if (monogram && inspecting && (reduced || time - lastSample >= 1000 / 12)) {
      lastSample = time;
      emitMonogram();
    }
    reportSceneFrame(host);
    if (firstRender) { firstRender = false; options.onReady(); }
    // One prepared frame is sufficient behind the opaque loader. The handoff
    // event wakes the same canvas as the loader releases its monogram.
    if (inView && !reduced && (document.documentElement.dataset.siteLoading !== 'true' || entry)) frameId = requestAnimationFrame(render);
  };

  const schedule = () => {
    if (!disposed && contextAvailable && compiled && (inView || firstRender) && !document.hidden && !isSceneRenderingSuspended() && !frameId) {
      lastTime = 0;
      nextShipFrame = 0;
      frameId = requestAnimationFrame(render);
    }
  };
  const flightBoundary = flight && new MutationObserver(() => {
    if (flight.hasAttribute('data-approach-settled')) schedule();
  });
  if (flightBoundary && flight) flightBoundary.observe(flight, { attributes: true, attributeFilter: ['data-approach-settled'] });
  // Samples are extracted only from completed frames, including the single
  // frame rendered per change in reduced-motion mode.
  const emitMonogram = () => {
    if (!monogram || !contextAvailable || !inspecting) return;
    window.dispatchEvent(new CustomEvent('builder:monogram', { detail: {
      spacing, angle: monogram.root.rotation.y * 360 / TAU, gap: monogram.gap, layers: monogram.layerCount,
    } }));
  };
  const replay = () => { if (!firstRender) emitMonogram(); };
  const setSpacing = (event: Event) => {
    if (!inspecting) return;
    const value = (event as CustomEvent<unknown>).detail;
    if (value !== 'stack' && value !== 'section' && value !== 'explode') return;
    spacing = value;
    lastSample = -Infinity;
    schedule();
  };
  const mode = monogram && new MutationObserver(() => {
    inspecting = document.documentElement.dataset.builderMode === 'true';
    if (!inspecting) spacing = 'section';
    lastSample = -Infinity;
    schedule();
  });
  if (mode) {
    mode.observe(document.documentElement, { attributes: true, attributeFilter: ['data-builder-mode'] });
    window.addEventListener('builder:spacing', setSpacing);
    window.addEventListener('builder:request', replay);
  }
  const bufferResize = new SceneBufferResize(schedule);
  // The K and the Lancer remain in their *current* full-height compositions.
  // CSS sizes their canvas to its visible box; the projection uses that same
  // box, so the hull isn't squeezed when the sampling grid is taller. Reuse
  // that grid over a phone toolbar gesture rather than rebuilding the depth
  // buffer and (for the K) the bloom framebuffer chain for every settled stop.
  // Vanguard is already sized by its own flight mount, not the contact grid.
  const glass = options.framing !== 'riven' && matchMedia('(pointer: coarse)').matches
    ? createMobileGlassGauge() : null;
  let reserveWidth = -1, reserveHeight = 0, reserveSpan = 0;
  const resize = () => {
    pointerBounds = null;
    const nextWidth = host.clientWidth, nextHeight = host.clientHeight;
    if (!nextWidth || !nextHeight) return;
    if (width !== nextWidth || height !== nextHeight) {
      width = nextWidth; height = nextHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (glass) {
        const { minimum, maximum, visible } = glass.read();
        // Some viewport updates arrive in stages. A temporarily larger svh
        // isn't evidence that the previously observed toolbar range vanished.
        reserveSpan = Math.max(width === reserveWidth ? reserveSpan : 0, maximum - minimum);
        // A different width is a real rotation / responsive breakpoint.
        // Escaping the old band (e.g. split view or larger text) also refits.
        if (reserveWidth !== width || height > reserveHeight || height < reserveHeight - reserveSpan - 2) {
          reserveWidth = width;
          reserveHeight = Math.ceil(height + Math.max(0, maximum - visible));
        }
        bufferResize.request(width, reserveHeight);
      } else {
        bufferResize.request(width, height);
      }
    }
    schedule();
  };
  const scroll = () => { pointerBounds = null; if (handheldVanguard && inView) lastTravel = performance.now(); };
  const pointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || options.reduced) return;
    const bounds = pointerBounds ??= host.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) {
      pointer.set(0, 0);
      return;
    }
    pointer.set(((event.clientX - bounds.left) / width - 0.5) * 2, ((event.clientY - bounds.top) / height - 0.5) * 2);
  };
  const pointerLeave = () => { pointer.set(0, 0); footerPointer = false; };
  const isFooterControl = (candidate: EventTarget | null) => {
    const control = candidate instanceof Element ? candidate.closest('a, button') : null;
    return !!control && !!footer?.contains(control);
  };
  const footerPointerOver = (event: PointerEvent) => {
    footerPointer = event.pointerType === 'mouse' && isFooterControl(event.target);
  };
  const footerFocusIn = (event: FocusEvent) => { footerFocus = isFooterControl(event.target); };
  const footerFocusOut = (event: FocusEvent) => { footerFocus = isFooterControl(event.relatedTarget); };
  const visibility = () => {
    if (document.hidden || isSceneRenderingSuspended()) {
      cancelAnimationFrame(frameId); frameId = 0;
      clearTimeout(quietTimer); quietTimer = undefined;
    }
    else schedule();
  };
  const contextLost = (event: Event) => {
    event.preventDefault();
    contextAvailable = false;
    window.clearTimeout(compileTimer);
    cancelAnimationFrame(frameId);
    frameId = 0;
    options.onUnavailable();
  };
  const contextRestored = () => options.onUnavailable();
  const container = host.closest('.thread-story__sticky') ?? footer ?? host;
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const observer = new IntersectionObserver((entries) => {
    // Mobile resizing can queue an exit and re-entry together for the footer.
    const entry = entries.at(-1);
    inView = entry?.isIntersecting ?? false;
    if (inView) schedule();
    else if (!firstRender) {
      cancelAnimationFrame(frameId); frameId = 0;
      clearTimeout(quietTimer); quietTimer = undefined;
    }
  }, { rootMargin: '-2px 0px' });
  observer.observe(host);
  container.addEventListener('pointermove', pointerMove as EventListener, { passive: true });
  container.addEventListener('pointerleave', pointerLeave);
  if (footer && ship) {
    footerFocus = isFooterControl(document.activeElement);
    footer.addEventListener('pointerover', footerPointerOver, { passive: true });
    footer.addEventListener('focusin', footerFocusIn);
    footer.addEventListener('focusout', footerFocusOut);
  }
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener(controlOverlayEvent, visibility);
  window.addEventListener(sceneJumpEvent, schedule);
  canvas.addEventListener('webglcontextlost', contextLost);
  canvas.addEventListener('webglcontextrestored', contextRestored);
  resize();
  // Warm model programs before the first composed frame. Three's compileAsync
  // polls even after a renderer is disposed; that callback can read a program
  // the outgoing chapter has already freed. Own the poll so unmounting the
  // chapter or losing its context cancels it before releasing resources.
  const compileFailed = () => {
    contextAvailable = false;
    options.onUnavailable();
  };
  try {
    const materials = renderer.compile(scene, camera);
    const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
    const ready = () => {
      if (disposed || !contextAvailable) return;
      try {
        if (parallel) {
          for (const material of materials) {
            const { currentProgram } = renderer.properties.get(material) as
              { currentProgram?: { isReady?: () => boolean } };
            if (currentProgram?.isReady?.() === false) {
              compileTimer = window.setTimeout(ready, 10);
              return;
            }
          }
        }
        compiled = true;
        schedule();
      } catch { compileFailed(); }
    };
    ready();
  } catch { compileFailed(); }

  // Contact listens for OS motion changes while mounted. Keep the live buffer
  // and update the same renderer instead of flashing a different poster.
  const setReduced = (value: boolean) => {
    if (disposed || reduced === value) return;
    reduced = value;
    cancelAnimationFrame(frameId);
    frameId = 0;
    if (value) {
      elapsed = 0;
      pointer.set(0, 0);
      smoothedPointer.set(0, 0);
      engagement = 0;
      footerPointer = false;
    }
    schedule();
  };

  const dispose = () => {
    disposed = true;
    clearTimeout(quietTimer);
    window.clearTimeout(compileTimer);
    bufferResize.dispose();
    glass?.dispose();
    cancelAnimationFrame(frameId);
    observer.disconnect(); flightBoundary?.disconnect();
    resizeObserver.disconnect();
    container.removeEventListener('pointermove', pointerMove as EventListener);
    container.removeEventListener('pointerleave', pointerLeave);
    footer?.removeEventListener('pointerover', footerPointerOver);
    footer?.removeEventListener('focusin', footerFocusIn);
    footer?.removeEventListener('focusout', footerFocusOut);
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('scroll', scroll);
    window.removeEventListener(controlOverlayEvent, visibility);
    window.removeEventListener(sceneJumpEvent, schedule);
    canvas.removeEventListener('webglcontextlost', contextLost);
    canvas.removeEventListener('webglcontextrestored', contextRestored);
    if (mode) {
      mode.disconnect();
      window.removeEventListener('builder:spacing', setSpacing);
      window.removeEventListener('builder:request', replay);
    }
    monogram?.dispose();
    rotation?.dispose();
    ship?.dispose();
    starsGeometry.dispose(); starsMaterial.dispose();
    environment.dispose(); pipeline?.bloom.dispose(); pipeline?.output.dispose(); pipeline?.composer.dispose();
    renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
  };
  return { dispose, setReduced };
}
