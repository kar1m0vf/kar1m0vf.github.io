import { useEffect, useRef, type CSSProperties } from 'react';
import { controlOverlayEvent, isSceneRenderingSuspended } from '../utils/controlOverlay';
import './ExistingWreckage.css';

// Tight bounds of the 13 nontransparent islands in the shipped 640×360
// game-debris.webp. We sample the original file, not copies of the scene or
// decorative sprites. The five flecks below 10 pixels stay on their marks.
const islands = [
  [0,48,89,76], [93,74,146,96], [150,92,157,95], [165,98,226,127],
  [232,125,283,157], [291,150,297,153], [305,157,308,159], [320,165,360,197],
  [362,181,368,184], [370,191,374,193], [378,194,423,235],
  [425,220,470,266], [479,222,638,360],
] as const;
const crops = islands.map(([x0,y0,x1,y1],i) => {
  // One transparent guard pixel per side keeps bilinear filtering intact.
  const x=Math.max(0,x0-1), y=Math.max(0,y0-1);
  const w=Math.min(640,x1+1)-x, h=Math.min(360,y1+1)-y;
  return {
    moving: x1-x0 > 10, duration: 21300+(i*2591)%10900, offset: i*1777,
    dx: 2.3+(i%3)*1.1, dy: (i%2?-1:1)*(2.4+i%3*.55),
    angle: (i%2?-1:1)*(i===12?2.8:5.8+i%3),
    style: {left:x/640*100+'%',top:y/360*100+'%',width:w/640*100+'%',height:h/360*100+'%',
      backgroundSize:640/w*100+'% '+360/h*100+'%',
      backgroundPosition:x/(640-w)*100+'% '+y/(360-h)*100+'%'} satisfies CSSProperties,
  };
});

// Two views of ONE debris plate: the passage dissolves to the rescue hero.
// Synchronize their compositor tracks to a single active-world clock at
// visibility boundaries, not via a JavaScript animation-frame loop.
const running = new Set<HTMLElement>();
let elapsed=0;
let start=0;
function sharedTime(host:HTMLElement, awake:boolean) {
  const now=Number(document.timeline.currentTime ?? performance.now());
  if (awake && !running.has(host)) {
    if (!running.size) start=now;
    running.add(host);
  } else if (!awake && running.delete(host) && !running.size) {
    elapsed+=Math.max(0,now-start);
  }
  return {now, phase:elapsed+(running.size?Math.max(0,now-start):0)};
}

export function ExistingWreckage({className}:{className:string}) {
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const host=ref.current;
    if (!host || !('IntersectionObserver' in window) || !('animate' in Element.prototype)
        || !CSS.supports('width','1cqh')) return;
    const reduced=matchMedia('(prefers-reduced-motion:reduce),(forced-colors:active)');
    const passage=host.closest<HTMLElement>('.riven-passage');
    const flight=host.closest<HTMLElement>('.flight');
    const rescue=flight && host.closest<HTMLElement>('.riven-rescue');
    const pieces=[...host.querySelectorAll<HTMLElement>('.wreckage-field__piece')];
    const tracks:Animation[]=[];
    let visible=false, awake=false, split=false;
    const assemble=()=>{
      pieces.forEach((piece,i)=>{
        const crop=crops[i]!;
        if (!crop.moving) return;
        const {dx,dy,angle}=crop;
        const pose=(factor:number)=>'translate('+dx*factor+'px,'+dy*factor+'px) rotate('+angle*factor+'deg)';
        const anim=piece.animate([
          {transform:pose(0),offset:0,easing:'cubic-bezier(.34,.66,.65,1)'},
          {transform:pose(1),offset:.25,easing:'cubic-bezier(.35,0,.65,1)'},
          {transform:pose(-1),offset:.75,easing:'cubic-bezier(.35,0,.66,.34)'},
          {transform:pose(0),offset:1}
        ],{duration:crop.duration,iterations:Infinity,delay:-crop.offset,fill:'both'});
        anim.pause(); anim.currentTime=0; tracks.push(anim);
      });
    };
    const sync=()=>{
      const allowed=!reduced.matches;
      const active=allowed && visible && !document.hidden && !isSceneRenderingSuspended()
        && (!passage || (!passage.hasAttribute('data-riven-parked') && ['recover','orbit','reveal'].includes(passage.dataset.rivenPhase ?? '')))
        && (!flight || (!flight.hasAttribute('data-approach-settled')
          // The upcoming flight can geometrically intersect the viewport while
          // the solid gate still covers it. Only start on its real dissolve
          // or once the flight itself owns the screen (also direct #blaster).
          && (rescue?.hasAttribute('data-riven-plate-handoff')
            || flight.dataset.phase==='approach' || flight.dataset.phase==='reply')));
      // Do not create animated layers until the actual plate can be painted.
      if (active && !split) { host.dataset.wreckSplit=''; assemble(); split=true; }
      if (active!==awake) {
        const {now,phase}=sharedTime(host,active); awake=active;
        for (const a of tracks) {
          if (awake) { a.play(); a.startTime=now-phase; }
          else { a.pause(); a.currentTime=phase; }
        }
      }
      if (!allowed && split) {
        tracks.forEach(a=>a.cancel()); tracks.length=0; split=false; delete host.dataset.wreckSplit;
      }
    };
    const io=new IntersectionObserver(entries=>{
      const last=entries.at(-1);
      visible=Boolean(last?.isIntersecting && last.intersectionRect.width>0 && last.intersectionRect.height>0); sync();
    });
    io.observe(host);
    const watch=new MutationObserver(sync);
    if(passage) watch.observe(passage,{attributes:true,attributeFilter:['data-riven-phase','data-riven-parked']});
    if(flight) watch.observe(flight,{attributes:true,attributeFilter:['data-phase','data-approach-settled']});
    if(rescue) watch.observe(rescue,{attributes:true,attributeFilter:['data-riven-plate-handoff']});
    document.addEventListener('visibilitychange',sync);
    window.addEventListener(controlOverlayEvent,sync);
    reduced.addEventListener('change',sync);
    return ()=>{
      sharedTime(host,false); tracks.forEach(a=>a.cancel()); delete host.dataset.wreckSplit;
      io.disconnect(); watch.disconnect(); document.removeEventListener('visibilitychange',sync);
      window.removeEventListener(controlOverlayEvent,sync); reduced.removeEventListener('change',sync);
    };
  },[]);
  return <div className={className+' wreckage-field'} ref={ref} aria-hidden="true">
    <span className="wreckage-field__cover">{crops.map((c,i)=>
      <i className="wreckage-field__piece" key={i} style={c.style} />)}</span>
  </div>;
}
