import { parkPassedViewportSection } from '../utils/parkViewportSection';
import { sceneJumpEvent } from '../utils/sceneNavigation';
import { afterGlassResize, reserveFlightRaster } from './flightRaster';
import { featherTexture, flightStars, lightTexture } from './flightPaint';
import { ramp } from './orbitGate';
import { watchFlightLamps } from './flightLamps';
import { mobileGraphicsBudget } from './thread/mobileGraphics';

const mix = (a: number, b: number, t: number) => a + (b-a)*t;
type Point = { x: number; y: number };
type Pose = Point & { size: number; angle: number };
type Paint = CanvasRenderingContext2D;

function flare(c: Paint, stamp: HTMLCanvasElement, x: number, y: number, size: number, alpha: number) {
  if(!alpha) return;
  const prev = c.globalAlpha;
  c.globalAlpha = prev * alpha;
  c.drawImage(stamp,x-size,y-size,2*size,2*size);
  c.globalAlpha = prev;
}

// The nozzles are projected from the Vanguard mesh into the unrotated
// square. Both exhaust plumes turn with the ship as the camera banks away.
type Lamp = (x:number,y:number,rx:number,ry:number,alpha:number) => void;
function wake(c: Paint, stamp: HTMLCanvasElement, ship: Pose, hand: number, h: number, far: number, dock: number, lamp?: Lamp) {
  const a = ship.angle, d = ship.size;
  const dx = hand < 0 ? -.283 : .087;
  const dy = hand < 0 ? .148 : .275;
  const x = ship.x + d*(Math.cos(a)*dx - Math.sin(a)*dy);
  const y = ship.y + d*(Math.sin(a)*dx + Math.cos(a)*dy);
  const length = mix(h*.7,h*.91,far)*(1-.84*dock);
  const turn = a+.31;
  const ax = x - Math.sin(turn)*length*.34, ay = y + Math.cos(turn)*length*.34;
  const bx = x - length*(.54+.12*far), by = y + length*(.56-.12*dock);
  const ex = bx+length*(.15+.29*far-.83*dock), ey = y + length*(1-.54*dock);
  const beam = c.createLinearGradient(x,y,ex,ey);
  beam.addColorStop(0,'#ffffdf');
  beam.addColorStop(.08,'#ffb566');
  beam.addColorStop(.45,'#ff732695');
  beam.addColorStop(1,'#f96c2200');
  c.save();
  c.beginPath();
  c.moveTo(x,y);
  c.bezierCurveTo(ax,ay,bx,by,ex,ey);
  c.strokeStyle = beam;
  const width = Math.max(1.4,d*.016);
  for (const [factor,alpha] of [[9,.05],[4,.16],[2,.25],[1,.94],[.43,1]] as const) {
    c.globalAlpha = alpha;
    c.lineWidth = width*factor;
    c.stroke();
  }
  if (lamp) lamp(x,y,width*6,width*6,.98);
  else flare(c,stamp,x,y,width*6,.98);
  c.restore();
}

function traffic(c: Paint, stamp: HTMLCanvasElement, sun: Point, w: number, h: number, progress: number, lamps?: Lamp[]) {
  const path = ramp(.4,.72,progress);
  const opacity = path*(1-ramp(.71,.9,progress));
  if (!opacity) { lamps?.forEach(lamp => lamp(0,0,0,0,0)); return; }
  const unit = Math.min(w,h);
  for (let i=0;i<3;i++) {
    const {x,y} = sun;
    const dx = unit*(i===0 ? -.46 : .145+i*.089), dy = -unit*(.17+.115*i);
    c.beginPath();
    c.moveTo(x,y);
    const t = Math.min(1,path*1.33-i*.13);
    if(t<=0) { lamps?.[i]?.(0,0,0,0,0); continue; }
    // Exact prefix of the old parabolic trajectory, one native curve
    // rather than 72 line segments and temporary points per route.
    const endX=x+dx*t, endY=y+dy*t-unit*.61*t*(1-t);
    c.quadraticCurveTo(x+dx*t*.5,y+(dy-unit*.61)*t*.5,endX,endY);
    c.globalAlpha = opacity*.47;
    c.strokeStyle = '#f7ac64';
    c.lineWidth = .65;
    c.stroke();
    c.globalAlpha = opacity;
    if (lamps) lamps[i]!(endX,endY,10,10,opacity);
    else flare(c,stamp,endX,endY,10,1);
  }
  c.globalAlpha = 1;
}

// Safari should never rasterize the rotated panorama into an oversized CSS
// compositing surface (over 5,000 physical pixels wide on a 3x iPhone).
// Paint the very same crop, rotation and feathering inside the existing
// viewport-sized canvas. Gantry brightness and masks are baked into its image.
function paintMobileWorld(c: Paint, feather: HTMLCanvasElement, photo: HTMLImageElement, gantry: HTMLImageElement,
  w: number, h: number, sun: Point, photoW: number, roll: number, far: number, station: number, portrait: boolean) {
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.fillStyle = '#06080c';
  c.fillRect(0,0,w,h);
  if (photo.complete && photo.naturalWidth) {
    const ph = photoW * 9 / 16;
    c.save();
    c.translate(sun.x,sun.y); c.rotate(roll);
    c.drawImage(photo,-photoW/2,-ph*.42,photoW,ph);
    c.drawImage(feather,-photoW/2,-ph*.42,photoW,ph);
    c.restore();
  }
  if (station > 0 && gantry.complete && gantry.naturalWidth) {
    const gw=h*.68,gh=h*1.1;
    const left=w+(portrait?h*.15:w*.06)-gw, top=h*(portrait?.31:.19);
    c.save(); c.globalAlpha=station;
    c.translate(left+gw*.5-far*gw*(portrait?.24:.34),top+gh*.5+far*gh*(portrait?-.11:.06));
    c.rotate(((portrait?19:7)+far*(portrait?28:31))*Math.PI/180);
    c.drawImage(gantry,-gw/2,-gh/2,gw,gh); c.restore();
  }
}

/** Document coordinates drive the approach, close-up and flight home. */
export function followFlight(host: HTMLElement) {
  const frame = host.querySelector<HTMLElement>('.flight__pin')!;
  const canvas = frame.querySelector<HTMLCanvasElement>('.flight__stars')!;
  const craft = frame.querySelector<HTMLElement>('.flight__ship')!;
  const sky = frame.querySelector<HTMLElement>('.flight__sunrise')!;
  const photo = frame.querySelector<HTMLImageElement>('[data-flight-sky]')!;
  const gantry = frame.querySelector<HTMLImageElement>('[data-flight-gantry]')!;
  const mobileBudget = mobileGraphicsBudget();
  const beacon = frame.querySelector<HTMLElement>('.riven-beacon')!;
  const initialShip = frame.querySelector<HTMLElement>('.riven-view .riven-hero-figure')!;
  const signal = frame.querySelector<HTMLElement>('.flight__signal')!;
  const opening = frame.querySelector<HTMLElement>('.riven-rescue')!;
  const chapter = host.parentElement!;
  const c = canvas.getContext('2d');
  const world = frame.querySelector<HTMLElement>('.flight__world')!;
  const vignette = frame.querySelector<HTMLElement>('.flight__vignette')!;
  const reply = frame.querySelector<HTMLElement>('.flight__reply')!;
  const home = frame.querySelector<HTMLElement>('.flight__home')!;
  const stationArt = frame.querySelector<HTMLElement>('.flight__gantry')!;
  const arcade = chapter.querySelector<HTMLElement>('.riven-arcade')!;
  const title = arcade.querySelector<HTMLElement>('.afterlight-title')!;
  const drawStars = flightStars();
  const lamps = watchFlightLamps(frame);
  const reserveRasterHeight = reserveFlightRaster();
  // Independent viewport-sized scenery: the camera (and station) are parked
  // through the entire 0–34% approach. Ship, exhaust and parallax keep moving.
  let backdrop: HTMLCanvasElement | null = null, bg: Paint | null = null;
  let stamp: HTMLCanvasElement | null = null, feather: HTMLCanvasElement | null = null;
  let bgFar = -1, bgDock = -1, bgStation = -1;
  const clearSurfaces = () => {
    if(canvas.width!==1 || canvas.height!==1) canvas.width=canvas.height=1;
    if(backdrop && (backdrop.width!==1 || backdrop.height!==1)) backdrop.width=backdrop.height=1;
    bgFar=-1;
  };
  const measure = () => {
    const box = frame.getBoundingClientRect(), startBox = initialShip.getBoundingClientRect();
    const pin = beacon.getBoundingClientRect();
    return { w:box.width, h:box.height, startSize:startBox.width,
      initial:{x:startBox.x+startBox.width/2-box.x,y:startBox.y+startBox.height/2-box.y},
      origin:{x:pin.x+pin.width/2-box.x,y:pin.y+pin.height/2-box.y} };
  };
  let geometry: ReturnType<typeof measure> | undefined;
  let active=false;
  const set = (el: HTMLElement, key: string, value: string) => {
    if(el.style.getPropertyValue(key)!==value) el.style.setProperty(key,value);
  };
  const still = matchMedia('(prefers-reduced-motion:reduce), (forced-colors:active)');
  let pending = 0, near = false;
  let last = '';
  const draw = () => {
    pending = 0;
    const rect = host.getBoundingClientRect();
    geometry ??= measure();
    const {w,h,initial,origin,startSize} = geometry;
    const reduced = still.matches;
    const p = reduced ? .23 : Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-h)));
    if(!w || !h) return;
    if(rect.top > .75 && !reduced) {
      if(!active) return;
      active=false; last=''; clearSurfaces();
      host.removeAttribute('data-phase');
      host.removeAttribute('data-approach-settled');
      host.removeAttribute('data-mobile-canvas');
      opening.inert = false;
      arcade.style.removeProperty('--landing');
      return;
    }
    // The approach now uses roughly half a viewport of native scroll instead
    // of the old ~110px snap, even when entering via a direct fragment.
    const mobile = mobileBudget.matches;
    active=true;
    if(mobile && c && !backdrop) {
      backdrop = document.createElement('canvas');
      backdrop.className='flight__scenery'; backdrop.width=backdrop.height=1;
      canvas.before(backdrop);
      bg=backdrop.getContext('2d',{alpha:false});
      backdrop.hidden=!bg;
      backdrop.addEventListener('contextrestored',refresh);
    }
    // If Safari declines a second 2D context, keep v2's bounded single-plane
    // rendering. Do not fall through to the desktop's large masked CSS scene.
    const flatWorld = Boolean(mobile && c);
    const splitWorld = Boolean(flatWorld && bg && backdrop);
    if(!flatWorld && backdrop && backdrop.width!==1) { backdrop.width=backdrop.height=1; bgFar=-1; }
    const approach = reduced ? 1 : ramp(0,.20,p);
    const key = [w,h,p,approach,reduced,flatWorld].join('/');
    if (key === last) return;
    last = key;
    const portrait = w/h < .95;
    const far = ramp(.34,.736,p);
    const dock = ramp(.72,.97,p);
    const land = ramp(.808,.952,p);
    const phase = reduced ? 'still' : p >= .84 ? 'title' : p>=.57 ? 'home' : p>.345 ? 'depart' : approach < .46 ? 'approach' : 'reply';
    const bright = ramp(.1,.89,approach);
    const unit = Math.min(w,h);
    const allocationH=reserveRasterHeight.height(w,h,mobile);
    const closeSize = Math.min(portrait ? w*1.08 : w*.58, h*(portrait ? .57 : .811),860);
    // Reserve the mesh layout box as well: a 30px toolbar gesture must not
    // resize the live WebGL renderer. Its CSS transform sets the real pose.
    const meshBox = Math.min(portrait ? w*1.08 : w*.58,allocationH*(portrait ? .57 : .811),860);
    const sun = {
      x:w*mix(mix(portrait ? .845 : .882,portrait ? .58 : .62,far),.5,dock),
      y:h*mix(mix(portrait ? .219 : .25,portrait ? .328 : .39,far),.52,dock),
    };
    const lead = ramp(.08,.45,p);
    const x = w*(portrait ? .526 : .665) - lead*unit*.095;
    const y = h*(portrait ? .424 : .486)+lead*unit*.05;
    const ship: Pose = {
      x:mix(initial.x, mix(mix(x,sun.x-unit*.053,far),w*.794,dock),approach),
      y:mix(initial.y, mix(mix(y,sun.y+unit*.126,far),h*.378,dock),approach),
      size:mix(startSize*.81,mix(mix(closeSize,unit*.158,far),unit*.049,dock),approach),
      angle:mix(-.31,mix(.254 - lead*.327 + far*.389,.946,dock),approach),
    };
    const target = { x:mix(origin.x,sun.x,bright), y:mix(origin.y,sun.y,bright) };
    const photoW = Math.max(w*1.29,h*1.61)*(1.26-.19*far-.06*dock);
    const roll = mix(mix(-.683,-.14,far),-.028,dock);
    if(host.dataset.phase!==phase) host.dataset.phase=phase;
    if(host.hasAttribute('data-approach-settled')!==(approach>=1)) host.toggleAttribute('data-approach-settled',approach>=1);
    if(host.hasAttribute('data-mobile-canvas')!==flatWorld) host.toggleAttribute('data-mobile-canvas',flatWorld);
    if(opening.inert!==(approach>=.46)) opening.inert=approach>=.46;
    const visibility=ramp(0,.67,approach), station=1-ramp(.6,.79,p);
    // Local properties avoid invalidating the entire project subtree (including
    // the embedded game) on every pixel of scroll. Preserve CSS focus overrides.
    set(opening,'--approach',String(approach));
    set(arcade,'--landing',String(land));
    // Never scroll the invisible title through thousands of pixels. Set it
    // before first paint when it becomes visible (including keyboard focus).
    if(land>0 || arcade.contains(document.activeElement)) set(title,'--remaining',Math.max(0,rect.bottom-h)+'px');
    set(world,'--world',String(visibility));
    set(vignette,'--world',String(visibility));
    set(craft,'--world',String(visibility));
    set(reply,'--voice',String(ramp(.46,.93,approach)*(1-ramp(.35,.505,p))));
    set(home,'--home',String(ramp(.545,.625,p)*(1-ramp(.731,.8,p))));
    set(signal,'--ping',String((1-ramp(.365,.5,p))*bright));
    if(!flatWorld) { set(stationArt,'--shift',String(far)); set(stationArt,'--station',String(station)); }
    set(signal,'transform','translate3d('+target.x+'px,'+target.y+'px,0)');
    set(craft,'width',meshBox+'px');
    craft.style.transform = 'translate3d('+ship.x+'px,'+ship.y+'px,0) translate(-50%,-50%) rotate('+ship.angle+'rad) scale('+ship.size/meshBox+')';
    if (!flatWorld) {
      sky.style.width = photoW+'px';
      sky.style.transform = 'translate3d('+sun.x+'px,'+sun.y+'px,0) translate(-50%,-42%) rotate('+roll+'rad)';
    }
    if(!c || visibility===0) return;
    // Share the old 1.05 MP mobile canvas budget between the two planes,
    // leaving the ship, typography and interactive elements entirely native.
    const dpr = Math.min(devicePixelRatio||1,splitWorld ? .95 : mobile ? 1.5 : 2,Math.sqrt((splitWorld ? 415000 : mobile ? 1050000 : 2300000)/(w*allocationH)));
    const cw=Math.max(1,Math.round(w*dpr)),ch=Math.max(1,Math.round(allocationH*dpr));
    if(canvas.width!==cw) canvas.width=cw;
    if(canvas.height!==ch) canvas.height=ch;
    c.setTransform(cw/w,0,0,ch/h,0,0);
    c.clearRect(0,0,w,h);
    if(splitWorld && backdrop && bg) {
      const scale=Math.min(devicePixelRatio||1,1.14,Math.sqrt(590000/(w*allocationH)));
      const bw=Math.max(1,Math.round(w*scale)), bh=Math.max(1,Math.round(allocationH*scale));
      if(backdrop.width!==bw) { backdrop.width=bw; bgFar=-1; }
      if(backdrop.height!==bh) { backdrop.height=bh; bgFar=-1; }
      if(bgFar!==far || bgDock!==dock || bgStation!==station) {
        bg.setTransform(bw/w,0,0,bh/h,0,0);
        paintMobileWorld(bg,feather??=featherTexture(),photo,gantry,w,h,sun,photoW,roll,far,station,portrait);
        bgFar=far; bgDock=dock; bgStation=station;
      }
    } else if(flatWorld) {
      paintMobileWorld(c,feather??=featherTexture(),photo,gantry,w,h,sun,photoW,roll,far,station,portrait);
    }
    c.globalCompositeOperation='lighter';
    drawStars(c,w,h,p);
    stamp??=lightTexture();
    traffic(c,stamp,sun,w,h,p,reduced ? undefined : lamps.routes);
    flare(c,stamp,sun.x,sun.y,unit*(.22+.15*far),.52);
    if (!reduced) lamps.horizon(sun.x,sun.y,unit*.7,unit*.7*.012,far);
    else if(far>0) {
      c.save(); c.translate(sun.x,sun.y); c.scale(1,.012);
      flare(c,stamp,0,0,unit*.7,far);
      c.restore();
    }
    wake(c,stamp,ship,-1,h,far,dock,reduced ? undefined : lamps.port);
    wake(c,stamp,ship,1,h,far,dock,reduced ? undefined : lamps.starboard);
  };
  const schedule = () => { if (near && !pending) pending = requestAnimationFrame(draw); };
  const refresh = () => { last=''; geometry=undefined; bgFar=-1; schedule(); };
  const observer = new IntersectionObserver(([entry]) => {
    near = Boolean(entry?.isIntersecting);
    if(near) refresh();
    else {
      cancelAnimationFrame(pending);
      pending=0;
      if (host.getBoundingClientRect().top>0) draw();
      clearSurfaces();
    }
  },{rootMargin:'65% 0px'});
  observer.observe(host);
  const unwatchGlass = afterGlassResize(() => {
    const bounds=host.getBoundingClientRect();
    if(bounds.bottom<=0 || bounds.top>=window.innerHeight) return;
    // A position-only correction need not emit a fresh intersection event.
    near=true; geometry=undefined;
    cancelAnimationFrame(pending); draw();
  });
  // Like the entry scene: preserve the following chapter's position only
  // while the arcade is past; keep the visible or partially visible game live.
  const unparkArcade = parkPassedViewportSection(arcade,arcade,'--arcade-vh');
  const observerSize = new ResizeObserver(refresh);
  observerSize.observe(frame);
  observerSize.observe(host);
  window.addEventListener('scroll',schedule,{passive:true});
  // Actual glass geometry (not a raw window resize) changes the projection
  // and registration; retained backing stores stay at their reserved sizes.
  observerSize.observe(initialShip); observerSize.observe(beacon);
  window.addEventListener(sceneJumpEvent,refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('hashchange',refresh);
  still.addEventListener('change',refresh);
  mobileBudget.addEventListener('change',refresh);
  canvas.addEventListener('contextrestored',refresh);
  photo.addEventListener('load',refresh); gantry.addEventListener('load',refresh);
  return () => {
    cancelAnimationFrame(pending);
    unwatchGlass(); reserveRasterHeight.dispose(); lamps.dispose();
    clearSurfaces(); backdrop?.removeEventListener('contextrestored',refresh); backdrop?.remove();
    canvas.removeEventListener('contextrestored',refresh);
    observer.disconnect(); observerSize.disconnect();
    unparkArcade?.();
    window.removeEventListener('scroll',schedule);
    window.removeEventListener(sceneJumpEvent,refresh);
    window.removeEventListener('pageshow',refresh);
    window.removeEventListener('hashchange',refresh);
    still.removeEventListener('change',refresh);
    mobileBudget.removeEventListener('change',refresh);
    photo.removeEventListener('load',refresh); gantry.removeEventListener('load',refresh);
  };
}
