import { controlOverlayEvent, isSceneRenderingSuspended } from '../utils/controlOverlay';

// The lens streak and five point lights already belong to the original
// optical pass. The scroll projector positions them exactly as before.
// Only their small stamped surfaces vary in time: no idle draw() on
// the full stars/scenery canvases or new animation loop.
export function watchFlightLamps(frame: HTMLElement) {
  const lamp = (id:string) => {
    const el=frame.querySelector<HTMLElement>('[data-flight-lamp="'+id+'"]')!;
    let last='';
    return (x:number,y:number,rx:number,ry:number,alpha:number) => {
      if (!alpha) { if (!el.hidden) el.hidden=true; return; }
      if (el.hidden) el.hidden=false;
      // The existing stamp spans the projected diameter. Never resize
      // the viewport or the canvas to change this small local box.
      const key=[x,y,rx,ry,alpha].join('/');
      if (key===last) return; last=key;
      const w=2*rx+'px',h=2*ry+'px';
      if (el.style.width!==w) el.style.width=w;
      if (el.style.height!==h) el.style.height=h;
      el.style.transform='translate3d('+(x-rx)+'px,'+(y-ry)+'px,0)';
      el.style.opacity=String(alpha);
    };
  };
  let onScreen=false;
  const sync=()=>frame.toggleAttribute('data-optics-live',onScreen && !document.hidden && !isSceneRenderingSuspended());
  const observer=new IntersectionObserver(entries=>{
    const e=entries.at(-1); onScreen=!!e?.isIntersecting && e.intersectionRect.height>0; sync();
  },{threshold:[0,.001]});
  observer.observe(frame);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener(controlOverlayEvent,sync);
  return {
    port:lamp('port'),starboard:lamp('starboard'),horizon:lamp('horizon'),
    routes:[lamp('route-0'),lamp('route-1'),lamp('route-2')],
    dispose() {
      observer.disconnect(); frame.removeAttribute('data-optics-live');
      document.removeEventListener('visibilitychange',sync);
      window.removeEventListener(controlOverlayEvent,sync);
    },
  };
}
