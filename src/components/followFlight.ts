import { sceneJumpEvent } from '../utils/sceneNavigation';
import { ramp } from './orbitGate';

const mix = (a: number, b: number, t: number) => a + (b-a)*t;
type Point = { x: number; y: number };
type Pose = Point & { size: number; angle: number };
type Paint = CanvasRenderingContext2D;

function stars() {
  let seed = 1029;
  const rand = () => (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296;
  return Array.from({length: 410}, () => ({
    x: rand(), y: rand(), z: rand(), hot: rand() < .68,
  }));
}

function flare(c: Paint, x: number, y: number, size: number, alpha: number) {
  const glow = c.createRadialGradient(x,y,0,x,y,size);
  glow.addColorStop(0,'#fffce5');
  glow.addColorStop(.06,'#ffdc9f');
  glow.addColorStop(.14,'#ff9c4ca8');
  glow.addColorStop(.5,'#ff782933');
  glow.addColorStop(1,'#ff742800');
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = glow;
  c.fillRect(x-size,y-size,2*size,2*size);
  c.restore();
}

// The nozzles are projected from the Vanguard mesh into the unrotated
// square. Both exhaust plumes turn with the ship as the camera banks away.
function wake(c: Paint, ship: Pose, hand: number, h: number, far: number, dock: number) {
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
  flare(c,x,y,width*6,.98);
  c.restore();
}

function traffic(c: Paint, sun: Point, w: number, h: number, progress: number) {
  const path = ramp(.4,.72,progress);
  const opacity = path*(1-ramp(.71,.9,progress));
  if (!opacity) return;
  const unit = Math.min(w,h);
  for (let i=0;i<3;i++) {
    const {x,y} = sun;
    const dx = unit*(i===0 ? -.46 : .145+i*.089), dy = -unit*(.17+.115*i);
    const at = (t: number) => ({x: x+dx*t, y: y+dy*t - unit*.61*t*(1-t)});
    c.beginPath();
    c.moveTo(x,y);
    const t = Math.min(1,path*1.33-i*.13);
    if(t<=0) continue;
    for(let j=1;j<=72;j++) {
      const point = at(t*j/72);
      c.lineTo(point.x,point.y);
    }
    c.globalAlpha = opacity*.47;
    c.strokeStyle = '#f7ac64';
    c.lineWidth = .65;
    c.stroke();
    c.globalAlpha = opacity;
    const lamp = at(t);
    flare(c,lamp.x,lamp.y,10,1);
  }
  c.globalAlpha = 1;
}

/** Document coordinates drive the approach, close-up and flight home. */
export function followFlight(host: HTMLElement) {
  const frame = host.querySelector<HTMLElement>('.flight__pin')!;
  const canvas = frame.querySelector<HTMLCanvasElement>('.flight__stars')!;
  const craft = frame.querySelector<HTMLElement>('.flight__ship')!;
  const sky = frame.querySelector<HTMLElement>('.flight__sunrise')!;
  const beacon = frame.querySelector<HTMLElement>('.riven-beacon')!;
  const initialShip = frame.querySelector<HTMLElement>('.riven-view .riven-hero-figure')!;
  const signal = frame.querySelector<HTMLElement>('.flight__signal')!;
  const opening = frame.querySelector<HTMLElement>('.riven-rescue')!;
  const chapter = host.parentElement!;
  const c = canvas.getContext('2d');
  const field = stars();
  const still = matchMedia('(prefers-reduced-motion:reduce), (forced-colors:active)');
  let pending = 0, near = false;
  let last = '';
  const draw = () => {
    pending = 0;
    const rect = host.getBoundingClientRect();
    const box = frame.getBoundingClientRect();
    const w = box.width, h = box.height;
    const reduced = still.matches;
    const p = reduced ? .23 : Math.max(0,Math.min(1,-rect.top/Math.max(1,rect.height-h)));
    if(!w || !h) return;
    if(rect.top > .75 && !reduced) {
      last = '';
      host.removeAttribute('data-phase');
      opening.inert = false;
      chapter.style.removeProperty('--landing');
      return;
    }
    // Skip and direct visits open on the close-up. Ordinary scrolling
    // always reproduces the approach at the same document position.
    const approach = reduced || location.hash === '#blaster' ? 1 : ramp(0,.058,p);
    const key = [w,h,p,approach,reduced].join('/');
    if (key === last) return;
    last = key;
    const portrait = w/h < .95;
    const far = ramp(.34,.736,p);
    const dock = ramp(.72,.97,p);
    const land = ramp(.808,.952,p);
    const phase = reduced ? 'still' : p >= .84 ? 'title' : p>=.57 ? 'home' : p>.345 ? 'depart' : approach < .46 ? 'approach' : 'reply';
    const startBox = initialShip.getBoundingClientRect();
    const pin = beacon.getBoundingClientRect();
    const initial = {x:startBox.x+startBox.width/2-box.x,y:startBox.y+startBox.height/2-box.y};
    const origin = {x:pin.x+pin.width/2-box.x,y:pin.y+pin.height/2-box.y};
    const bright = ramp(.1,.89,approach);
    const unit = Math.min(w,h);
    const closeSize = Math.min(portrait ? w*1.08 : w*.58, h*(portrait ? .57 : .811),860);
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
      size:mix(startBox.width*.81,mix(mix(closeSize,unit*.158,far),unit*.049,dock),approach),
      angle:mix(-.31,mix(.254 - lead*.327 + far*.389,.946,dock),approach),
    };
    const target = { x:mix(origin.x,sun.x,bright), y:mix(origin.y,sun.y,bright) };
    const photoW = Math.max(w*1.29,h*1.61)*(1.26-.19*far-.06*dock);
    const roll = mix(mix(-.683,-.14,far),-.028,dock);
    host.dataset.phase = phase;
    opening.inert = approach >= .46;
    opening.style.setProperty('--approach',String(approach));
    chapter.style.setProperty('--landing',String(land));
    chapter.style.setProperty('--remaining',Math.max(0,rect.bottom-h)+'px');
    const values: Record<string, number> = {
      '--world': ramp(0,.67,approach),
      '--voice': ramp(.46,.93,approach)*(1-ramp(.35,.505,p)),
      '--ping': (1-ramp(.365,.5,p))*bright,
      '--station': 1-ramp(.6,.79,p),
      '--shift': far,
      '--home': ramp(.545,.625,p)*(1-ramp(.731,.8,p)),
    };
    for(const [name,value] of Object.entries(values)) frame.style.setProperty(name,String(value));
    signal.style.left = target.x+'px'; signal.style.top = target.y+'px';
    craft.style.width = closeSize+'px';
    craft.style.transform = 'translate3d('+ship.x+'px,'+ship.y+'px,0) translate(-50%,-50%) rotate('+ship.angle+'rad) scale('+ship.size/closeSize+')';
    sky.style.width = photoW+'px';
    sky.style.transform = 'translate3d('+sun.x+'px,'+sun.y+'px,0) translate(-50%,-42%) rotate('+roll+'rad)';
    if(!c) return;
    const dpr = Math.min(devicePixelRatio||1,2,Math.sqrt(2300000/(w*h)));
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)) {
      canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    }
    c.setTransform(dpr,0,0,dpr,0,0);
    c.clearRect(0,0,w,h);
    c.globalCompositeOperation='lighter';
    for(const star of field) {
      const s = star.z;
      const px = ((star.x+.72-p*(.08+.39*s))%1)*w;
      const py = ((star.y+p*(.13+.45*s))%1)*h;
      c.globalAlpha = s*s*.75*(1-ramp(.45,.88,py/h));
      c.fillStyle = star.hot ? '#efa56f' : '#e9edff';
      c.fillRect(px,py,.36+s*s, .36+s*s);
    }
    c.globalAlpha = 1;
    traffic(c,sun,w,h,p);
    flare(c,sun.x,sun.y,unit*(.22+.15*far),.52);
    c.save();
    c.translate(sun.x,sun.y);
    c.scale(1,.012);
    flare(c,0,0,unit*.7,far);
    c.restore();
    wake(c,ship,-1,h,far,dock);
    wake(c,ship,1,h,far,dock);
  };
  const schedule = () => { if (near && !pending) pending = requestAnimationFrame(draw); };
  const refresh = () => { last=''; schedule(); };
  const observer = new IntersectionObserver(([entry]) => {
    near = Boolean(entry?.isIntersecting);
    if(near) refresh();
    else {
      cancelAnimationFrame(pending);
      pending=0;
      if (host.getBoundingClientRect().top>0) draw();
      canvas.width = canvas.height = 1;
    }
  },{rootMargin:'65% 0px'});
  observer.observe(host);
  const observerSize = new ResizeObserver(refresh);
  observerSize.observe(frame);
  observerSize.observe(host);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',refresh,{passive:true});
  window.addEventListener(sceneJumpEvent,refresh);
  window.addEventListener('pageshow',refresh);
  window.addEventListener('hashchange',refresh);
  still.addEventListener('change',refresh);
  return () => {
    cancelAnimationFrame(pending);
    observer.disconnect(); observerSize.disconnect();
    window.removeEventListener('scroll',schedule);
    window.removeEventListener('resize',refresh);
    window.removeEventListener(sceneJumpEvent,refresh);
    window.removeEventListener('pageshow',refresh);
    window.removeEventListener('hashchange',refresh);
    still.removeEventListener('change',refresh);
  };
}
