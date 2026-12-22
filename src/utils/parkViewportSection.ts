/** A visible chapter always fits the real glass; a passed chapter must not
 * change the document coordinates of its successors when a toolbar moves.
 * No animation loop, fixed overlay or scroll hijack. The fast scroll path
 * compares two cached numbers without reading DOM geometry. */
export function parkPassedViewportSection(section: HTMLElement, stage: HTMLElement, unit: string) {
  if (!('IntersectionObserver' in window) || !matchMedia('(pointer:coarse)').matches) return;
  let parked=false, viewportWidth=innerWidth, previousY=scrollY;
  let lastHeight=stage.getBoundingClientRect().height;
  let end=section.getBoundingClientRect().bottom+previousY;
  const park = () => {
    if (parked || !lastHeight) return;
    parked=true;
    // Use the last frame in which this chapter was still on screen, not a
    // new viewport sampled by a delayed observer while a GPU frame was busy.
    section.style.setProperty(unit,lastHeight/100+'px');
    end=section.getBoundingClientRect().bottom+scrollY;
  };
  const resume = (before:DOMRect) => {
    if (!parked) return;
    parked=false;
    section.style.removeProperty(unit);
    const after=section.getBoundingClientRect();
    // Keep already-visible pixels in the next chapter registered. Native
    // anchoring may already have done it; only correct a remaining shift.
    if (before.top < 0 && before.bottom >= 0 && before.bottom < before.height*.5) {
      const shift=after.bottom-before.bottom;
      if (Math.abs(shift)>1) window.scrollBy({top:shift,behavior:'instant'});
    }
    lastHeight=stage.getBoundingClientRect().height;
    end=section.getBoundingClientRect().bottom+scrollY;
  };
  const scroll = () => {
    const y=scrollY, old=previousY;
    previousY=y;
    if (!parked && y>=end-.5 && old<end-.5) {
      const r=section.getBoundingClientRect();
      if (r.bottom<=.5) park();
      else end=r.bottom+y;
    } else if (parked && y<end-.5 && old>=end-.5) {
      const r=section.getBoundingClientRect();
      if (r.bottom>.5) resume(r);
    }
  };
  const visibleSize = () => {
    if (parked) return;
    const r=section.getBoundingClientRect();
    if (r.bottom<=.5) { park(); return; }
    lastHeight=stage.getBoundingClientRect().height;
    end=r.bottom+scrollY;
  };
  const observer=new IntersectionObserver(entries=>{
    const entry=entries.at(-1);
    if (!entry) return;
    // Safari/Chromium can consider the zero-area contact edge intersecting.
    // Recheck on a transition, not on every native scroll frame.
    const actual=section.getBoundingClientRect();
    if (actual.bottom<=.5) park();
    else if (entry.isIntersecting) { if(parked) resume(actual); else visibleSize(); }
  },{threshold:[0,.001]});
  const size=new ResizeObserver(visibleSize);
  observer.observe(section); size.observe(stage);
  const refit=()=>{
    if(innerWidth===viewportWidth) return;
    viewportWidth=innerWidth;
    if(parked) {
      section.style.removeProperty(unit);
      parked=false;
      lastHeight=stage.getBoundingClientRect().height;
      if(section.getBoundingClientRect().bottom<=.5) park();
    }
    visibleSize();
    previousY=scrollY;
  };
  window.addEventListener('scroll',scroll,{passive:true});
  window.addEventListener('resize',refit,{passive:true});
  return ()=>{
    observer.disconnect(); size.disconnect();
    window.removeEventListener('scroll',scroll); window.removeEventListener('resize',refit);
    section.style.removeProperty(unit);
  };
}
