export const passageWords = ['Leave','a','light','on','for','me.'] as const;

export const transmissionStart = .595;
export const transmissionEnd = .727;

export function typeEnvelope(start: number, end: number, p: number) {
  const u = Math.max(0, Math.min(1, (p - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

/** A single reversible, bounded optical surface. Native ink owns the two stills;
 * the SVG's clock is paused even while scrolling and is sampled by gate progress.
 * No timer, WebGL context, canvas readback or per-frame layout measurement. */
export function registerPassageType(phrase: HTMLElement) {
  const lens = phrase.querySelector<SVGSVGElement>('.riven-passage__lens')!;
  const baseline = phrase.querySelector<HTMLElement>('[data-lens-baseline]')!;
  const light=phrase.querySelector<HTMLElement>('[data-riven-words="human"] [data-riven-token="light"]')!;
  const dotRange=document.createRange(), text=light.firstChild!;
  dotRange.setStart(text,1); dotRange.setEnd(text,2); // i is the second glyph in light
  let dirty=true,last=NaN,exposed=false,loading=false,ready=false,locked=false;
  const invalidate=()=>{ dirty=true; last=NaN; };
  // An unknown SVG implementation keeps both native faces as a plain dissolve.
  const supported = typeof lens.pauseAnimations === 'function' && typeof lens.setCurrentTime === 'function';
  if (supported) lens.pauseAnimations();
  const warm=()=>{
    if (!supported || ready || loading) return;
    loading=true;
    void import('./opticalPassage').then(({prepareLens})=>{
      if (!phrase.isConnected)return;
      prepareLens(lens); ready=true; invalidate();
    }).catch(()=>{loading=false;});
  };
  const sample=(p:number)=>{
    const here=p>.56 && p<.975;
    if (here && !exposed) {
      locked=!ready;
      const faces=new Set<string>();
      document.fonts?.forEach(face=>{if(face.status==='loaded')faces.add(face.family.replace(/['"]/g,''));});
      const sourceMissing=!faces.has('Instrument Serif');
      phrase.toggleAttribute('data-source-fallback',sourceMissing);
      const fallback=!faces.has('Riven Display') || sourceMissing;
      if(phrase.hasAttribute('data-riven-fallback')!==fallback){phrase.toggleAttribute('data-riven-fallback',fallback);invalidate();}
    } else if(!here && exposed && phrase.hasAttribute('data-riven-fallback')) { phrase.removeAttribute('data-riven-fallback');phrase.removeAttribute('data-source-fallback'); invalidate(); }
    exposed=here;
    if(here && dirty){
      const r=phrase.getBoundingClientRect(), b=baseline.getBoundingClientRect();
      if(r.width>0 && r.height>0) {
        const size=parseFloat(getComputedStyle(light).fontSize), dot=dotRange.getBoundingClientRect();
        // The native bundled face's i-dot is centred at x=114/1000 em.
        const origin=(dot.left+size*.114-r.left)/r.width;
        phrase.style.setProperty('--lens-origin-x',(100*origin).toFixed(5)+'%');
        phrase.style.setProperty('--lens-dot-dx',(1000*origin-378.666).toFixed(4));
        phrase.style.setProperty('--lens-baseline',(100*(b.top-r.top)/r.height).toFixed(4)+'%');
        dirty=false;
      }
    }
    const q=Math.max(0,Math.min(1,(p-transmissionStart)/(transmissionEnd-transmissionStart)));
    if(q===last)return; last=q;
    const on=ready && !locked && !phrase.hasAttribute('data-riven-fallback') && q>0 && q<1;
    phrase.toggleAttribute('data-lens-active',on);
    if(on) {
      lens.setCurrentTime(q);
      phrase.style.setProperty('--lens-face',q.toFixed(4));
      phrase.style.setProperty('--lens-warm',(1-typeEnvelope(.605,.642,p)).toFixed(4));
      phrase.style.setProperty('--lens-tittle',(1-typeEnvelope(.602,.646,p)).toFixed(4));
    }
    const entry=typeEnvelope(0,.09,q),exit=typeEnvelope(.90,1,q);
    phrase.style.setProperty('--lens-ink',(on?entry*(1-exit):0).toFixed(4));
    const h=on?1-entry:1-typeEnvelope(.3,.7,q),o=on?exit:typeEnvelope(.3,.7,q);
    phrase.style.setProperty('--lens-human',h.toFixed(4)); phrase.style.setProperty('--lens-orbit',o.toFixed(4));
  };
  return {invalidate,sample,warm,canSignal:()=>ready && !locked && !phrase.hasAttribute('data-riven-fallback')};
}
