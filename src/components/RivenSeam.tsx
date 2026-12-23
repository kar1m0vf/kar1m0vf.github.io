import { Fragment, useEffect, useLayoutEffect, useRef } from 'react';
import { getLocale, useLocale, type Locale } from '../i18n';
import { prepareRussianFonts } from '../i18n/fonts';
import { controlOverlayEvent, isSceneRenderingSuspended } from '../utils/controlOverlay';
import { focusWithoutScrolling, sceneJumpEvent } from '../utils/sceneNavigation';
import { ExistingWreckage } from './ExistingWreckage';
import { ArrowIcon } from './Icons';
import { afterGlassResize } from './flightRaster';
import { makeGate, ramp as ease } from './orbitGate';
import { passageWords, russianPassageWords, registerPassageType, transmissionEnd, transmissionStart } from './passageType';
import './RivenSeam.css';

function PassageWords({words}:{words:readonly string[]}) {
  return <>{words.map((text, i) =>
    <Fragment key={text}>{i > 0 ? ' ' : null}<span data-riven-token={text}>{text}</span></Fragment>
  )}</>;
}
let prewarmed = false;
function preparePassage(locale:Locale) {
  if(locale==='ru') void prepareRussianFonts();
  else void document.fonts?.load('28px "Riven Display"').catch(() => undefined);
  if (prewarmed) return;
  prewarmed = true;
  ['game-orbit.webp', 'game-debris.webp', 'game-dawn.webp'].forEach(file => {
    const image = new Image();
    image.decoding = 'async';
    image.src = '/riven-orbit/' + file;
    void image.decode?.().catch(() => undefined);
  });
}
const traceParts = ['grid', 'area', 'target', 'line', 'endpoint-outline', 'endpoint-fill'] as const;
const unit = (n: number) => Math.max(0, Math.min(1, n));
const blend = (a: number, b: number, t: number) => a + (b - a) * t;

function passagePhase(p: number) {
  if (p < .19) return 'trace';
  if (p < .30) return 'hold';
  if (p < .585) return 'line';
  if (p < .75) return 'recover';
  if (p < .89) return 'orbit';
  return 'reveal';
}

/** A native-scroll cut: every CSS value is sampled from this section's document position. */
export function RivenSeam() {
  const {locale,t}=useLocale();
  const words=locale==='ru' ? russianPassageWords : passageWords;
  const changeType=useRef<((next:Locale)=>void) | null>(null);
  useLayoutEffect(()=>{ changeType.current?.(locale); },[locale]);
  const section = useRef<HTMLElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const graph = useRef<SVGSVGElement>(null);
  const field = useRef<HTMLCanvasElement>(null);
  const aft = useRef<HTMLCanvasElement>(null);
  const struts = useRef<HTMLDivElement>(null);
  const fore = useRef<HTMLCanvasElement>(null);
  const skip = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const host = section.current, stage = sticky.current, plate = graph.current;
    const source = document.querySelector<SVGSVGElement>('#trendyol .price-history-chart__plot');
    const hero = document.querySelector<HTMLElement>('#blaster .riven-rescue');
    if (!host || !stage || !plate || !field.current || !aft.current || !fore.current || !struts.current || !('IntersectionObserver' in window)) return;

    const liveDemo = source?.closest<HTMLElement>('.lab__shell');
    const phrase = host.querySelector<HTMLElement>('.riven-passage__phrase')!;
    let language=getLocale();
    let type = registerPassageType(phrase,language);
    const emitter = host.querySelector<HTMLElement>('[data-riven-receiver]');
    const beacon = hero?.querySelector<HTMLElement>('.riven-beacon');
    const gate = makeGate(field.current, aft.current, fore.current, struts.current);
    const reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
    const portrait = matchMedia('(max-width: 740px), (max-aspect-ratio: 9/11)');
    const captured = traceParts.map(part => ({
      name: part,
      original: source?.querySelector<SVGPathElement>('.price-history-chart__' + part),
      snapshot: plate.querySelector<SVGPathElement>('[data-trace="' + part + '"]'),
    }));
    // The spiral also separates camera progress from the local rotation of
    // its blades. When resting, the browser clocks each local transform, not another loop
    // over the 530 stars, graph, flare and the deck's baked armor surfaces.
    let exposed=false;
    const syncClock=()=>{
      const active=typeof Element.prototype.animate==='function' && exposed && !reduced.matches && !document.hidden && !isSceneRenderingSuspended();
      host.toggleAttribute('data-riven-ambient',active); gate.setAwake(active);
    };
    const glass=new IntersectionObserver(entries=>{
      const e=entries.at(-1);
      exposed=Boolean(e?.isIntersecting && e.intersectionRect.height>0);
      syncClock();
    },{threshold:[0,.001]});
    glass.observe(stage);
    window.addEventListener(controlOverlayEvent,syncClock);
    let close = false;
    let pending = 0;
    let dirty = true;
    let geometryDirty = true;
    let register: {x: number; y: number; width: number; height: number} | null = null;
    let heldOffset = 0;
    let previous = Number.NaN;
    let stageHeight = 0, typeGlassWidth=0;
    const painted = new Map<string, string>();
    let shade = '';
    const draw = (force = false) => {
      pending = 0;
      if ((!close && !force) || reduced.matches || document.hidden) return;

      const bounds = host.getBoundingClientRect();
      // The stage is sticky and the observer deliberately spans the first
      // playable screen. Once the last frame was committed it is transparent:
      // there is nothing to repaint, even while that screen keeps scrolling.
      if (!dirty && !geometryDirty && previous >= 1 && -bounds.top >= bounds.height - stageHeight) return;
      const frame = stage.getBoundingClientRect();
      stageHeight = frame.height;
      if (typeGlassWidth !== frame.width) { type.invalidate(); typeGlassWidth=frame.width; }
      const travel = bounds.height - stageHeight;
      if (travel < 1 || stageHeight < 1) return;
      const raw = -bounds.top / travel;
      const p = unit(raw);
      host.toggleAttribute('data-riven-parked', p === 1);
      const showSkip = p >= .055 && p < .88;
      const entry = raw >= -.012 && p < .055;
      const offeredSkip = host.hasAttribute('data-riven-pinned') || host.hasAttribute('data-riven-at-entry');
      if (!showSkip && !entry && offeredSkip && document.activeElement === skip.current) {
        const focusTarget = p >= .88
          ? hero?.querySelector<HTMLElement>('#blaster-title')
          : document.querySelector<HTMLElement>('#trendyol [data-riven-passage]');
        if (focusTarget) focusWithoutScrolling(focusTarget);
      }
      host.toggleAttribute('data-riven-pinned', showSkip);
      host.toggleAttribute('data-riven-at-entry', entry);
      hero?.toggleAttribute('data-riven-in-passage', raw >= 0 && p < .996);
      hero?.toggleAttribute('data-riven-plate-handoff',p >= .876 && p < 1);
      // Hold the live demo in place while its controls disappear. Only the
      // price trace breaks away. The document keeps scrolling underneath.
      const sourceBox = (raw < 0 || geometryDirty || !register) ? source?.getBoundingClientRect() : null;
      if (sourceBox) {
        register = { x: sourceBox.left - frame.left, y: sourceBox.top - bounds.top - heldOffset, width: sourceBox.width, height: sourceBox.height };
        geometryDirty = false;
      }
      const heroBox = hero?.getBoundingClientRect();
      type.sample(p);
      const handoff = p >= .579 && p < .972 && type.canSignal();
      const from = handoff && emitter?.getBoundingClientRect();
      const to = handoff && beacon?.getBoundingClientRect();
      const signal = from && to && heroBox ? {
        start: { x: from.left + from.width/2 - frame.left, y: from.top + from.height/2 - frame.top },
        end: { x: to.left + to.width/2 - frame.left, y: to.top + to.height/2 - heroBox.top },
      } : null;
      const offset = raw > 0 && p < .15 ? -bounds.top : 0;
      if (liveDemo && heldOffset !== offset) {
        liveDemo.style.translate = offset ? '0 '+offset+'px' : '';
        heldOffset = offset;
      }
      const chapterShade = hero?.dataset.rivenRescue === 'rescued' ? 'dawn' : 'night';
      // The source remains the actual chart until the pinned frame. At that
      // exact frame its registered trace takes over; the two never double up.
      source?.toggleAttribute('data-riven-frozen-at-seam', raw >= 0 && p < .28 && (register?.width ?? 0) > 0);

      if (dirty) {
        if (source) {
          for (const { name, original, snapshot } of captured) {
            if (!original || !snapshot) continue;
            snapshot.setAttribute('d', original.getAttribute('d') ?? '');
            const css = getComputedStyle(original);
            if (name !== 'area') {
              snapshot.style.stroke = css.stroke;
              snapshot.style.strokeWidth = css.strokeWidth;
              snapshot.style.strokeLinecap = css.strokeLinecap;
              snapshot.style.strokeDasharray = css.strokeDasharray;
            }
          }
          gate.readTrace(captured.find(part => part.name === 'line')?.original);
          for (const key of ['start', 'end']) {
            const original = source.querySelector('.price-history-chart__fill-' + key);
            const stop = plate.querySelector<SVGStopElement>('[data-trace-ink="' + key + '"]');
            if (original && stop) {
              const css = getComputedStyle(original);
              stop.style.stopColor = css.stopColor;
              stop.style.stopOpacity = css.stopOpacity;
            }
          }
        }
        dirty = false;
        previous = Number.NaN;
      }
      if (previous === raw && shade === chapterShade) return;
      previous = raw;
      shade = chapterShade;

      // One continuous move from the captured price plot into the game.
      // Follow the same planet from a crescent inside the ring to the actual
      // CSS cover crop of the rescue scene, including its final scroll offset.
      const w = frame.width, h = frame.height;
      const heroHeight = heroBox?.height ?? h;
      const push = ease(.598,.858,p);
      const reach = ease(.774,.915,p);
      const scale = Math.max(w/1280,heroHeight/720);
      const planet = Math.min(w*.57,h*.434);
      const imageH = blend(.695*planet,720*scale,push);
      const imageW = imageH * 1280/720;
      const x = blend(w*.5+.17*planet-.135*imageW, (w-1280*scale)*(portrait.matches ? .34 : .62),push);
      const y = blend(h*.49-.334*planet-.412*imageH, (heroHeight-720*scale)*(portrait.matches ? .39 : .45),push);
      const strike = ease(.60,.651,p)*(1-ease(.65,.717,p));
      const props: Record<string, number> = {
        '--riven-black': ease(.005, .139,p),
        '--riven-trace': raw >= 0 ? 1 - ease(.054,.094,p) : 0,
        '--riven-latin': p < transmissionEnd ? ease(.336,.416,p) : 0,
        '--riven-inscription': p > transmissionStart ? 1-ease(.793,.88,p) : 0,
        '--riven-charge': strike,
        '--riven-burst': ease(.615,.741,p),
        '--riven-heat': ease(.421,.618,p)*(1-ease(.717,.783,p)),
        '--riven-sky': ease(.298,.513,p),
        '--riven-daylight': ease(.61,.879,p),
        '--riven-edges': ease(.833,.907,p),
        '--riven-moon-x': x, '--riven-moon-y': y, '--riven-moon-width': imageW,
        '--riven-orbit-scale': 1.38-.38*reach,
        '--riven-exit': 1-ease(.876,.996,p),
        '--riven-controls': .85 * (1-ease(.821,.88,p)),
      };
      const trace = register && { ...register, y: blend(register.y,
        Math.max(h*.157, register.y),ease(.002,.073,p)) };
      if (trace) {
        props['--riven-trace-x'] = trace.x;
        props['--riven-trace-y'] = trace.y;
        props['--riven-trace-width'] = trace.width;
        props['--riven-trace-height'] = trace.height;
      }
      props['--riven-plate-y'] = Math.max(0,(heroBox?.top ?? frame.top)-frame.top) * ease(.861,.957,p);
      props['--riven-plate-height'] = heroHeight;
      // Match the scroll offset of the first playable frame at contact.
      if (signal) signal.end.y += props['--riven-plate-y'];
      gate.draw(p, w, h, trace, signal);
      for (const [key, value] of Object.entries(props)) {
        const css = value.toFixed(5);
        if (painted.get(key) === css) continue;
        painted.set(key, css);
        host.style.setProperty(key, css);
      }
      const progress = p.toFixed(5), phase = passagePhase(p);
      if (host.dataset.rivenProgress !== progress) host.dataset.rivenProgress = progress;
      if (host.dataset.rivenPhase !== phase) host.dataset.rivenPhase = phase;
      if (host.dataset.rivenSky !== shade) host.dataset.rivenSky = shade;
    };
    const queue = () => { if (close && !pending && !reduced.matches) pending = requestAnimationFrame(() => draw()); };
    const changed = () => { dirty = true; queue(); };
    const typeChanged = () => { type.invalidate(); previous=Number.NaN; queue(); };
    const resized = () => {
      // Reproject into the new glass. Its dimensions do not change the SVG
      // path, cached deck artwork, or chart paint; those have own observers.
      geometryDirty=true; previous=Number.NaN; queue();
    };
    const stop = () => {
      cancelAnimationFrame(pending); pending = 0;
      if (liveDemo && heldOffset) liveDemo.style.translate = '';
      heldOffset = 0;
      source?.removeAttribute('data-riven-frozen-at-seam');
      hero?.removeAttribute('data-riven-in-passage');
      hero?.removeAttribute('data-riven-plate-handoff');
      host.removeAttribute('data-riven-pinned');
      host.removeAttribute('data-riven-at-entry');
      if (!close || reduced.matches) gate.release();
    };
    const sync = () => {
      syncClock();
      window.removeEventListener('scroll', queue);
      stop();
      if (close && !reduced.matches && !document.hidden) {
        preparePassage(language); type.warm();
        // Warm the detailed deck plates on the approach, not when the
        // observer wakes below the completed cut or on a restored fragment.
        if (host.getBoundingClientRect().top >= 0) gate.prepare();
        window.addEventListener('scroll', queue, { passive: true });
        dirty = true;
        queue();
      }
    };
    const onPositionChange = () => {
      // Safari may deliver a restored fragment before issuing a scroll event.
      // A stale pinned plate would then cover the destination and hold the ship.
      // Paint this committed position now; defer only one correction frame.
      const frame = host.getBoundingClientRect();
      if (frame.bottom < -innerHeight || frame.top > innerHeight * 2) return;
      cancelAnimationFrame(pending);
      draw(true);
      queue();
    };
    changeType.current=(next)=>{
      if(next===language) return;
      type.dispose(); language=next; type=registerPassageType(phrase,language);
      if(close && !reduced.matches && !document.hidden) {
        preparePassage(language); type.warm();
        // Sample the committed scroll position, not an opening frame. The
        // camera, existing gate scene, scroll observers and light are retained.
        previous=Number.NaN; cancelAnimationFrame(pending); draw(true);
      }
    };
    const unwatchGlass = afterGlassResize(onPositionChange);
    const proximity = new IntersectionObserver(([entry]) => {
      if (entry && close !== entry.isIntersecting) { close = entry.isIntersecting; sync(); }
    }, { rootMargin: '80% 0px' });
    proximity.observe(host);
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(resized) : null;
    resize?.observe(host);
    resize?.observe(stage);
    if (source) resize?.observe(source);
    if (hero) resize?.observe(hero);
    document.fonts?.addEventListener('loadingdone', typeChanged);
    document.fonts?.addEventListener('loadingerror', typeChanged);
    const sourceShapes = new MutationObserver(changed);
    if (source) sourceShapes.observe(source, { subtree: true, attributes: true, attributeFilter: ['d'] });
    if (hero) sourceShapes.observe(hero, { attributes: true, attributeFilter: ['data-riven-rescue'] });
    window.addEventListener(sceneJumpEvent, onPositionChange);
    window.addEventListener('pageshow', onPositionChange);
    window.addEventListener('hashchange', onPositionChange);
    // The actual host, stage and source sizes are authoritative. A raw
    // mobile resize can be only the URL bar, not a change to any of them.
    if (!resize) window.addEventListener('resize', resized, { passive: true });
    portrait.addEventListener('change', resized);
    document.addEventListener('visibilitychange', sync);
    if (typeof reduced.addEventListener === 'function') reduced.addEventListener('change', sync);
    else reduced.addListener?.(sync);
    return () => {
      stop(); changeType.current=null; type.dispose();
      glass.disconnect(); host.removeAttribute('data-riven-ambient');
      window.removeEventListener(controlOverlayEvent,syncClock);
      unwatchGlass(); gate.dispose();
      proximity.disconnect(); resize?.disconnect(); sourceShapes.disconnect();
      document.fonts?.removeEventListener('loadingdone', typeChanged);
      document.fonts?.removeEventListener('loadingerror', typeChanged);
      window.removeEventListener('scroll', queue);
      window.removeEventListener(sceneJumpEvent, onPositionChange);
      window.removeEventListener('pageshow', onPositionChange);
      window.removeEventListener('hashchange', onPositionChange);
      window.removeEventListener('resize', resized);
      portrait.removeEventListener('change', resized);
      document.removeEventListener('visibilitychange', sync);
      if (typeof reduced.removeEventListener === 'function') reduced.removeEventListener('change', sync);
      else reduced.removeListener?.(sync);
    };
  }, []);

  return <section className="riven-passage" id="blaster-passage" ref={section} aria-labelledby="riven-passage-heading">
    <h2 className="riven-passage__sr" id="riven-passage-heading">{t('Riven Orbit passage','Переход в Riven Orbit')}</h2>
    <div className="riven-passage__stage" ref={sticky}>
      <div className="riven-passage__art" aria-hidden="true">
        <div className="riven-passage__black" />
        <svg className="riven-passage__chart" viewBox="0 0 320 104" preserveAspectRatio="none" focusable="false" ref={graph}>
          <defs>
            <linearGradient id="riven-live-trace-ink" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff7a1a" stopOpacity=".3" data-trace-ink="start" />
              <stop offset="100%" stopColor="#ff7a1a" stopOpacity=".025" data-trace-ink="end" />
            </linearGradient>
          </defs>
          {traceParts.map(part => <path key={part} data-trace={part} vectorEffect="non-scaling-stroke"
            fill={part === 'area' ? 'url(#riven-live-trace-ink)' : 'none'} />)}
        </svg>
        <div className="riven-passage__sky">
          <div className="riven-passage__plate">
            <div className="riven-passage__space" />
            <div className="riven-passage__dawn" />
            <div className="riven-passage__wash" />
            <ExistingWreckage className="riven-passage__debris" />
          </div>
        </div>
        <div className="riven-passage__deck"><canvas ref={aft} width="0" height="0" /></div>
        <div className="riven-passage__deck"><canvas ref={fore} width="0" height="0" /></div>
        <canvas className="riven-passage__field" ref={field} width="0" height="0" />
        <div className="riven-passage__struts" hidden ref={struts} />
        <div className="riven-passage__phrase" data-inscription-lang={locale}>
          <p className="riven-passage__words riven-passage__words--human" data-riven-words="human"><PassageWords words={words} /><span data-lens-baseline="" /></p>
          <p className="riven-passage__words riven-passage__words--orbit" data-riven-words="orbit"><PassageWords words={words} /></p>
          <svg className="riven-passage__lens" viewBox="0 -120 1000 155" focusable="false" aria-hidden="true">
</svg>
          <div className="riven-passage__receiver" data-riven-receiver=""></div>
        </div>
      </div>
      <p className="riven-passage__still">{words.join(' ')}</p>
      <a ref={skip} className="story-link riven-passage__skip" href="#blaster" data-riven-skip-passage="" data-riven-jump="">
        {t('Next · Blaster','Далее · Blaster')} <ArrowIcon />
      </a>
    </div>
  </section>;
}
