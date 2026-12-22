/** Geometry for the passage is measured in inner radii. Two counter-rotating
 * decks share a perspective camera with the graph, rail and debris. Scroll controls camera travel; clock motion stays local to the paint. */
import { gateStruts, poseStrut, type Quad } from './gateStruts';
import { reserveFlightRaster } from './flightRaster';
import { mobileGraphicsBudget } from './thread/mobileGraphics';

const tau = 2 * Math.PI;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function ramp(a: number, b: number, p: number) {
  const x = Math.max(0, Math.min(1, (p - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

// Fixed surface details and fixed positions in space, including on re-entry.
function noise(seed: number) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
}

type Context = CanvasRenderingContext2D;
type Rect = { x: number; y: number; width: number; height: number };
type Point = { x: number; y: number };
type Signal = { start: Point; end: Point };

function light(c: Context, x: number, y: number, radius: number, intensity: number) {
  const glow = c.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0, '#fffde8');
  glow.addColorStop(.055, '#ffe1b0f0');
  glow.addColorStop(.18, '#ff944798');
  glow.addColorStop(.45, '#fe752539');
  glow.addColorStop(1, '#ed550000');
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= intensity;
  c.fillStyle = glow;
  c.fillRect(x-radius, y-radius, 2*radius, 2*radius);
  c.restore();
}

// The point above the i detaches from the transmission and lands on the
// rescue beacon. Sample a short section of its flight for the luminous tail.
function transmit(c: Context, path: Signal, p: number, unit: number) {
  const {start,end} = path;
  const t = ramp(.647,.941,p);
  const position = (u: number) => ({
    x:mix(start.x,end.x,u) - unit*.38*Math.sin(Math.PI*u),
    y:mix(start.y,end.y,u) - unit*.49*Math.sin(Math.PI*u*1.46)*(1-u),
  });
  const tip = position(t);
  const strength = ramp(.579,.65,p) * (1-ramp(.917,.972,p));
  c.save();
  c.globalCompositeOperation='lighter';
  c.lineCap='round';
  for(let i=0;i<22;i++) {
    const tail = position(Math.max(0,t - .011*(i+1)*Math.sin(Math.PI*t)));
    const head = position(Math.max(0,t - .011*i*Math.sin(Math.PI*t)));
    c.globalAlpha = strength*(1-i/22)**2;
    c.strokeStyle='#ffbc79';
    c.lineWidth=2-i/17;
    c.beginPath();
    c.moveTo(tail.x,tail.y);
    c.lineTo(head.x,head.y);
    c.stroke();
  }
  const pulse = ramp(.835,.94,p);
  c.globalAlpha = strength;
  light(c,tip.x,tip.y,unit*(.16+.14*pulse),1);
  c.fillStyle='#fff5d5';
  c.translate(tip.x,tip.y);
  c.rotate(Math.PI*.25);
  c.fillRect(-2.4,-2.4,4.8,4.8);
  c.strokeStyle='#ffc288';
  c.globalAlpha = strength * pulse;
  c.lineWidth=1;
  c.beginPath();
  c.arc(0,0,unit*.15*pulse,0,tau);
  c.stroke();
  c.restore();
}

/** Bake the plating once. Drawing hundreds of individual bevels, vents and
 * window lights while scrolling is expensive on mobile Safari. */
function plating(deck: HTMLCanvasElement, outer: boolean, size: number) {
  if (deck.width === size) return;
  deck.width = deck.height = size;
  const c = deck.getContext('2d');
  if (!c) return;
  const random = noise(outer ? 31 : 67);
  c.translate(size/2, size/2);
  c.scale(size/4, size/4);
  const arc = (r: number, w: number, from: number, to: number, fill: string | CanvasGradient) => {
    c.beginPath();
    c.arc(0, 0, r, from, to);
    c.lineWidth = w;
    c.strokeStyle = fill;
    c.stroke();
  };
  const r = outer ? 1.54 : 1.128;
  const sectors = outer ? 36 : 48;
  const pitch = tau / sectors;
  const rim = outer ? 1.44 : 1.008;
  arc(r, .232, 0, tau, '#0f0e10');
  for (let i = 0; i < sectors; i++) {
    const a = i * pitch;
    const hot = (.5 + .5 * Math.cos(2*a+1.36)) ** 6;
    const face = (random()*.5 + .36) * (.15 + hot*.85);
    const tint = (v:number) => 'rgb(' + v*229 + ',' + v*144 + ',' + (v*87+6) + ')';
    const width = (outer ? .22 : .16) * (.69 + random()*.33);
    const depth = (random()-.5)*.035;
    const end = a + pitch - .003;
    // Curved frame, recessed cooling fins between decks and exposed ribs.
    arc(rim, .026, a, end, tint(face+.14));
    arc(rim-.009, .003, a, end, tint(face+.36));
    if (outer) {
      for(let j=0; j<6; j++) {
        const t = a + j*pitch/6;
        arc(1.318, .235, t, t+.012, '#181618');
        arc(1.317, .231, t, t+.0018, tint(.03 + face*.42));
      }
      if(i%3===0) {
        arc(1.49,.55,a,a+.05,'#201918');
        arc(1.49,.53,a+.001,a+.006,tint(face));
        arc(1.4,.17,a+.024,a+.03,'#ffbb74');
      }
    }
    const at = r+depth;
    const bevel = c.createRadialGradient(0,0,at-width/2,0,0,at+width/2);
    bevel.addColorStop(0,tint(face*1.5+.12));
    bevel.addColorStop(.032,tint(face*.67));
    bevel.addColorStop(.46,tint(face*.84));
    bevel.addColorStop(1,tint(face*.32));
    // Spaced armor strakes leave gaps through to the darker deck below.
    if (outer) {
      const distance = 1.673 + random()*.15;
      arc(distance, .056 + random()*.11, a, end, tint(face*.33));
      arc(distance-.034,.003,a,end,tint(face*1.3));
      for(let j=0; j<6; j++) {
        const t = a+j*pitch/6;
        const high = random()>.5;
        arc(distance, .122, t, t+.018, tint(face*.16));
        arc(distance, .122, t, t+.003, high ? tint(face*.83) : '#080809');
      }
      if (i%5===0) {
        arc(1.678,.44,a,a+.04,'#302520');
        arc(1.677,.44,a+.004,a+.007,'#edb682');
        arc(1.676,.40,a+.01,a+.03,'#130f0f');
      }
    }
    if(i%6!==4) {
      arc(at,width,a,end,bevel);
      arc(at,width*.99,a,a+.002,tint(face+.17));
      arc(at,.003,a,end,'#100b0b9c');
      for(let j=0;j<28;j++) {
        const t = a+random()*pitch*.9;
        arc(at+(random()-.5)*width*.96, random()*.012+.002,t,t+.002+random()*.016,
          random()<.7?'#08050551':'#f1b99332');
      }
      for (const t of [a+.009,end-.009]) {
        for (const b of [-.36,.36]) {
          arc(at+b*width,.008,t,t+.006,'#110f0f');
          arc(at+b*width-.004,.002,t,t+.006,tint(face+.38));
        }
      }
    }
    if(i%3!==1) {
      const edge = outer ? rim+.17 : rim+.026;
      arc(edge,.026,a,end,'#0b0909');
      for(let j=1; j<=8; j++) {
        const t = a+j*pitch/10;
        arc(edge,.009,t,t+.008,random()>.43?'#ffd198':'#885239');
      }
      light(c,edge*Math.cos(a+.05),edge*Math.sin(a+.05),.105,.59);
    }
    if (i%4===0) {
      arc(rim, .105, a, a+.032, '#342625');
      arc(rim, .106, a, a+.003, '#edab69');
      arc(rim, .088, a+.022, a+.028, '#976541');
    }
    if (!outer) {
      arc(1.208,.023,a,end,'#070707');
      arc(1.215,.004,a,end,tint(face*1.4));
      for(let j=0; j<8; j++) {
        const t=a+j*pitch/8;
        arc(1.226,.03,t,t+.005,tint(face*.61));
        arc(1.053,.024,t,t+.002,tint(face*1.12));
      }
    }
  }
  if (!outer) {
    // Continuous bloom on the same projected plane as the inner edge.
    const halo = c.createRadialGradient(0,0,.55,0,0,1.45);
    for (const [t,alpha] of [[0,0],[.22,.025],[.41,.13],[.48,.52],[.5,.95],[.521,.55],[.59,.19],[.84,.018],[1,0]] as const) {
      halo.addColorStop(t,'rgba(255,106,23,'+alpha+')');
    }
    c.globalCompositeOperation='lighter';
    c.fillStyle=halo;
    c.fillRect(-1.45,-1.45,2.9,2.9);
  }
}

const stars = (() => {
  const random = noise(3141);
  return Array.from({length: 530}, () => {
    const a = random()*tau;
    const d = random()**.58;
    return {x:d*Math.cos(a), y:d*Math.sin(a), z:random(), k:random()};
  });
})();

// All scatter parameters are deterministic. Only the camera and the strut
// rotation change while scrolling; surface dimensions never need regenerating.
const struts = (() => {
  const random = noise(158);
  return Array.from({length: 35}, (_,i) => {
    const spin = .42 + random(), r = 1.06 + random()*.55, depth = .05 + random()*.92;
    const span = .012 + random()**3*.097, l = span*(1.6+random()*3);
    return {base: i*2.39996, spin, r, depth, span, l};
  });
})();

export function makeGate(canvas: HTMLCanvasElement, back: HTMLCanvasElement, front: HTMLCanvasElement, strutHost: HTMLElement) {
  const cutouts=gateStruts(strutHost);
  const c = canvas.getContext('2d');
  const reserveHeight=reserveFlightRaster();
  const mobile=mobileGraphicsBudget();
  let samples: Point[] = [];
  let curve: string | null | undefined;
  function readTrace(plot: SVGPathElement | null | undefined) {
    if (!plot) return;
    const data = plot.getAttribute('d');
    if (data === curve) return;
    curve = data;
    const length = plot.getTotalLength();
    samples = Array.from({length: 193}, (_,i) => plot.getPointAtLength(length*i/192));
  }
  function prepare() {
    const side = Math.min(window.innerWidth,window.innerHeight) > 620 ? 1728 : 1024;
    plating(back,true,side);
    plating(front,false,side);
  }
  let timer=0,awake=false,parked=false,started=0,elapsed=0;
  const deckMotion=[{el:back,turn:5,period:22_000,offset:8_000},{el:front,turn:-5,period:18_000,offset:5_000}];
  let tracks:Animation[]=[];
  function stopCoasting() {for(const a of tracks)a.cancel(); tracks.length=0;}
  function coastDecks(time:number,park:boolean) {
    // Use the same scalar for the native-scroll frame and the composited
    // resting frame. Don't run an extra style animation during scroll.
    for (const {el,turn,period,offset} of deckMotion) {
      if (park) {
        const track=el.animate([{transform:'rotateZ('+(-turn)+'deg)'},{transform:'rotateZ('+turn+'deg)'}],
          {duration:period,iterations:Infinity,direction:'alternate',easing:'cubic-bezier(.333333,0,.666667,1)'});
        track.currentTime=time+offset; tracks.push(track);
      } else {
        const p=((time+offset)/period)%2, f=p>1?2-p:p;
        el.style.transform='rotateZ('+((2*f*f*(3-2*f)-1)*turn).toFixed(4)+'deg)';
      }
    }
  }
  let last: [number,number,number,Rect|null,Signal|null] | null=null;
  const stamp=()=>elapsed+(awake?performance.now()-started:0);
  function schedulePark() {
    window.clearTimeout(timer); timer=0;
    if (awake && last && !parked) timer=window.setTimeout(()=>{
      timer=0; if(awake && last) draw(...last,true);
    },180);
  }
  function setAwake(active:boolean) {
    if(active===awake)return;
    elapsed=stamp(); started=performance.now(); awake=active;
    cutouts.run(active);
    for (const t of tracks){if(active)t.play();else t.pause();}
    schedulePark();
  }
  function release() {
    stopCoasting();window.clearTimeout(timer); timer=0;last=null;parked=false;
    cutouts.clear();
    for (const surface of [canvas, back, front]) {
      if (surface.width) surface.width = 0;
      if (surface.height) surface.height = 0;
    }
  }
  function draw(p: number, w: number, h: number, plot: Rect | null, signal: Signal | null, park=false) {
    if (!c) return;
    window.clearTimeout(timer); timer=0;
    stopCoasting();parked=park;
    if(!park) { last=null;cutouts.clear(); }
    if (p < .054 || p >= .972) {
      back.parentElement!.style.opacity = front.parentElement!.style.opacity = '0';
      cutouts.clear();
      // At this point every layer is invisible. Clearing the pixels alone
      // retains all three backing stores during the Vanguard handoff.
      // Drop them now; reversing the scroll recreates them in the next draw.
      if (p >= .972) {
        if (canvas.width || back.width || front.width) release();
      } else c.clearRect(0,0,w,h);
      return;
    }
    const allocationH=reserveHeight.height(w,h,mobile.matches);
    const dpr=Math.min(window.devicePixelRatio || 1,2,Math.sqrt(2200000/(w*allocationH)));
    const width=Math.round(w*dpr), height=Math.round(allocationH*dpr);
    if(canvas.width!==width) canvas.width=width;
    if(canvas.height!==height) canvas.height=height;
    c.setTransform(width/w,0,0,height/h,0,0);
    c.clearRect(0,0,w,h);
    const close = ramp(.09,.317,p);
    const pitch = 1.36 * (1 - ramp(.12,.535,p));
    const roll = -.39 * (1-ramp(.16,.67,p));
    const approach = ramp(.35,.86,p);
    const rush = ramp(.58,.845,p);
    const speed = Math.sin(Math.PI * ramp(.54, .946, p));
    const unit = Math.min(h*.434,w*.57);
    const zoom = .74+.28*approach+.095*ramp(.235,.447,p);
    const radius = unit * zoom;
    const focal = radius*4.5;
    // Ease the camera forward in depth, not in screen pixels. Close objects
    // leave the frame individually while the distant horizon stays readable.
    const z = focal * .94 * rush;
    const cx = w*.5, cy = h*.49;
    const u = Math.cos(roll), v = Math.sin(roll);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const project = (angle: number, r = 1, depth = 0) => {
      const ax = radius*r*Math.cos(angle), ay = radius*r*Math.sin(angle);
      const by = ay*cp - depth*sp;
      const factor = focal / Math.max(1, focal-z-ay*sp-depth*cp);
      return {x:cx+(u*ax-v*by)*factor, y:cy+(v*ax+u*by)*factor};
    };
    // Cull the decks once even the soft rim has passed the viewport.
    const pastRim = radius / (1-.94*rush) > Math.hypot(w,h)*.85;
    const deckAlpha = pastRim ? 0 : ramp(.205,.425,p)*(1-ramp(.755,.82,p));
    // Coming backwards from the flight, only the signal/stars are visible
    // at first. Don't bake thousands of metal details until decks can appear.
    if (deckAlpha) prepare();
    function deck(layer: HTMLCanvasElement, offset: number, spin: number) {
      const el=layer.parentElement!;
      el.style.opacity = String(deckAlpha);
      if (!deckAlpha) return;
      el.style.width = 4*unit+'px';
      el.style.transform = 'translate(-50%,-50%) perspective('+focal+'px) translateZ('+z+'px) rotateZ('+
        roll+'rad) rotateX('+pitch+'rad) translateZ('+offset*radius+'px) rotateZ('+spin+'rad) scale('+zoom+')';
    }
    deck(back,-.177,-.62*(p-.49)-.19*rush);
    deck(front,0,.88*(p-.55)+.29*rush);
    if (deckAlpha) coastDecks(stamp(),park);

    // Fly between fixed points. The segment behind each star is a shorter
    // projection of its position, so it contracts again on leaving the gate.
    const dust = ramp(.118,.41,p)*(1-ramp(.831,.963,p));
    if (dust) {
      const travel = .25*approach+1.13*rush+.24*close;
      const extent = Math.hypot(w,h)*.47;
      const speedTail = .01+.25*speed**3;
      for (const s of stars) {
        const distance = ((s.z-travel)%1+1)%1;
        const scale = extent/(.25+distance*2.45);
        const x = s.x*scale, y = s.y*scale;
        if (Math.abs(x)>w*.7 || Math.abs(y)>h*.72) continue;
        const tail = Math.max(.0018,speedTail*s.k/(.45+distance));
        const x0 = cx+x, y0 = cy+y, x1 = cx+x*(1-tail), y1 = cy+y*(1-tail);
        // The outer cutoff above is deliberately loose during the rush. Skip
        // a stroke only when its whole segment (including caps/AA) is outside.
        if ((x0 < -2 && x1 < -2) || (x0 > w+2 && x1 > w+2) ||
            (y0 < -2 && y1 < -2) || (y0 > h+2 && y1 > h+2)) continue;
        c.globalAlpha = dust*(.22+.7*s.k)*(1-distance)*ramp(.02,.19,Math.abs(y)/h+Math.abs(x)/w*.23);
        c.strokeStyle = s.k>.4 ? '#ffdab7' : '#ccdaec';
        c.lineWidth = .55+.8*s.k;
        c.beginPath();
        c.moveTo(x0,y0);
        c.lineTo(x1,y1);
        c.stroke();
      }
      c.globalAlpha=1;
    }

    if (signal) transmit(c,signal,p,unit);
    if (p>.824 || pastRim) { cutouts.clear(); return; }
    const ignition = ramp(.18,.385,p);
    const start = -.79 - (1-close)*3.4 + .26*(p-.5);
    c.beginPath();
    let tip = project(start);
    for(let i=0;i<=192;i++) {
      const t = i/192;
      const point = project(start+(t-1)*tau);
      const source = samples[i];
      if (source && plot && close<1) {
        const bend = ramp(.09-.026*t,.317-.026*t,p);
        point.x = mix(plot.x+source.x/320*plot.width,point.x,bend);
        point.y = mix(plot.y+source.y/104*plot.height,point.y,bend);
      }
      c.lineTo(point.x, point.y);
      tip = point;
    }
    const alpha = ramp(.054,.077,p)*(1-ramp(.765,.824,p));
    const thickness = 2+ignition*radius*.009/(1-.8*rush);
    c.lineJoin = c.lineCap = 'round';
    function stroke(width: number, color: string, a: number) {
      if(!c) return;
      c.globalAlpha = a*alpha;
      c.lineWidth = width;
      c.strokeStyle = color;
      c.stroke();
    }
    if (ignition) stroke(thickness*1.65,'#ff9e53',ignition*.42);
    stroke(thickness,'#ffebc6',1);
    stroke(thickness*.56,'#fffdf1',ignition);
    c.globalAlpha = alpha;
    const sun = radius*(.12+.315*ignition+.75*speed**4);
    light(c,tip.x,tip.y,sun,1);
    c.save();
    c.translate(tip.x,tip.y);
    c.scale(1,.035);
    light(c,0,0,sun*2.1,.8);
    c.restore();
    c.globalAlpha=1;
    // Closer broken struts cross the aperture at different depths. Their
    // near ends pass the lens first, uncovering the rail in the game map.
    if (deckAlpha>0 && rush<.82) {
      const face = (a: Point, b: Point, d: Point, e: Point, fill: string) => {
        // Four vertices wholly beyond the same clipping plane cannot contribute
        // pixels. A two-CSS-pixel fringe retains antialiased boundary samples.
        if (Math.max(a.x,b.x,d.x,e.x) < -2 || Math.min(a.x,b.x,d.x,e.x) > w+2 ||
            Math.max(a.y,b.y,d.y,e.y) < -2 || Math.min(a.y,b.y,d.y,e.y) > h+2) return;
        c.beginPath();
        c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.lineTo(d.x,d.y); c.lineTo(e.x,e.y);
        c.closePath();
        c.fillStyle = fill;
        c.fill();
      };
      c.globalAlpha = deckAlpha;
      const time=stamp();
      if(park) cutouts.present(deckAlpha);
      for (const [i,strut] of struts.entries()) {
        const {r,span,l} = strut;
        const a = strut.base+(p-.5)*strut.spin;
        const depth = radius*strut.depth;
        const far = depth + radius*l*2.13;
        const hot = Math.cos(a*2+1.36) > -.17;
        const at = (t:number,s:number) => project(a + t*span + .16*l*s,r+s*l,mix(depth,far,s));
        const base = at(0,0), side = at(.79,.05), end = at(.98,.96);
        const geometry: Quad[]=[
          [base,side,end,at(0,1)],
          [side,at(1,.165),at(1.13,.91),end],
          [base,side,at(.8,.1),at(0,.05)],
        ];
        for (const s of [.28,.43,.86]) geometry.push([at(0,s),at(.79,s),at(.8,s+.04),at(0,s+.04)]);
        if (park && cutouts.place(i,geometry,hot,w,h,time)) continue;
        c.save(); poseStrut(c,i,geometry,time,w,h);
        const ink=[hot?'#574035':'#1c1715',hot?'#af6740':'#573826',hot?'#fde2be':'#c49870'];
        geometry.forEach((q,k)=>face(...q,ink[k]??'#120f0eba')); c.restore();
      }
      c.globalAlpha=1;
      if (!park) {last=[p,w,h,plot,signal];schedulePark();}
    } else cutouts.clear();
  }
  return {draw,prepare,release,readTrace,setAwake, dispose() { release(); cutouts.dispose(); reserveHeight.dispose(); }};
}
