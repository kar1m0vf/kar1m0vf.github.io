import type { Locale } from '../i18n';
export const passageWords = ['Leave','a','light','on','for','me.'] as const;

export const russianPassageWords = ['Не','гаси','свет.'] as const;
const typography = {
  en: { token:'light', offset:1, source:'Instrument Serif', dest:'Riven Display',
    centerEm:.114, originSvg:378.666 },
  ru: { token:'свет.', offset:4, source:'Afterlight Editorial Cyrillic', dest:'Riven Display Cyrillic',
    centerEm:.1065, originSvg:854.96 },
} as const;
type LensModule = { prepareLens(svg:SVGSVGElement):void };
const cached: Partial<Record<Locale,LensModule>> = {};
const pending: Partial<Record<Locale,Promise<LensModule>>> = {};
function load(locale:Locale):Promise<LensModule> {
  return pending[locale] ??= (locale==='ru' ? import('./opticalPassageRu') : import('./opticalPassage'))
    .then(module => (cached[locale]=module)).catch(err=>{delete pending[locale];throw err;});
}

export const transmissionStart = .595;
export const transmissionEnd = .727;

export function typeEnvelope(start: number, end: number, p: number) {
  const u = Math.max(0, Math.min(1, (p - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

/** A single reversible, bounded optical surface. Native ink owns the two stills;
 * the SVG's clock is paused even while scrolling and is sampled by gate progress.
 * No timer, WebGL context, canvas readback or per-frame layout measurement. */
export function registerPassageType(phrase: HTMLElement,locale:Locale='en') {
  const lens = phrase.querySelector<SVGSVGElement>('.riven-passage__lens')!;
  const baseline = phrase.querySelector<HTMLElement>('[data-lens-baseline]')!;
  const metrics=typography[locale];
  const light=phrase.querySelector<HTMLElement>(`[data-riven-words="human"] [data-riven-token="${metrics.token}"]`)!;
  const dotRange=document.createRange(), text=light.firstChild!;
  dotRange.setStart(text,metrics.offset); dotRange.setEnd(text,metrics.offset+1);
  let disposed=false;
  let dirty=true,last=NaN,exposed=false,loading=false,ready=false,locked=false;
  const invalidate=()=>{ dirty=true; last=NaN; };
  // An unknown SVG implementation keeps both native faces as a plain dissolve.
  const supported = typeof lens.pauseAnimations === 'function' && typeof lens.setCurrentTime === 'function';
  if (supported) lens.pauseAnimations();
  const warm=()=>{
    if (!supported || ready || loading) return;
    loading=true;
    const finish=({prepareLens}:LensModule)=>{
      if(disposed || !phrase.isConnected) return;
      prepareLens(lens); ready=true; invalidate();
    };
    const module = cached[locale];
    if(module) finish(module);
    else void load(locale).then(finish).catch(()=>{loading=false;});
  };
  const sample=(p:number)=>{
    const here=p>.56 && p<.975;
    if (here && !exposed) {
      locked=!ready;
      const faces=new Set<string>();
      document.fonts?.forEach(face=>{if(face.status==='loaded')faces.add(face.family.replace(/['"]/g,''));});
      const sourceMissing=!faces.has(metrics.source);
      phrase.toggleAttribute('data-source-fallback',sourceMissing);
      const fallback=!faces.has(metrics.dest) || sourceMissing;
      if(phrase.hasAttribute('data-riven-fallback')!==fallback){phrase.toggleAttribute('data-riven-fallback',fallback);invalidate();}
    } else if(!here && exposed && phrase.hasAttribute('data-riven-fallback')) { phrase.removeAttribute('data-riven-fallback');phrase.removeAttribute('data-source-fallback'); invalidate(); }
    exposed=here;
    if(here && dirty){
      const r=phrase.getBoundingClientRect(), b=baseline.getBoundingClientRect();
      if(r.width>0 && r.height>0) {
        const size=parseFloat(getComputedStyle(light).fontSize), dot=dotRange.getBoundingClientRect();
        // The native bundled face's i-dot is centred at x=114/1000 em.
        const origin=(dot.left+size*metrics.centerEm-r.left)/r.width;
        phrase.style.setProperty('--lens-origin-x',(100*origin).toFixed(5)+'%');
        phrase.style.setProperty('--lens-dot-dx',(1000*origin-metrics.originSvg).toFixed(4));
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
      if(locale==='ru') phrase.style.setProperty('--lens-punctuation',typeEnvelope(.685,.716,p).toFixed(4));
    }
    const entry=typeEnvelope(0,.09,q),exit=typeEnvelope(.90,1,q);
    phrase.style.setProperty('--lens-ink',(on?entry*(1-exit):0).toFixed(4));
    const h=on?1-entry:1-typeEnvelope(.3,.7,q),o=on?exit:typeEnvelope(.3,.7,q);
    phrase.style.setProperty('--lens-human',h.toFixed(4)); phrase.style.setProperty('--lens-orbit',o.toFixed(4));
  };
  const dispose=()=>{
    disposed=true;
    phrase.removeAttribute('data-lens-active');
    phrase.removeAttribute('data-source-fallback'); phrase.removeAttribute('data-riven-fallback');
    for(const property of ['--lens-origin-x','--lens-dot-dx','--lens-baseline','--lens-face','--lens-warm',
      '--lens-tittle','--lens-ink','--lens-human','--lens-orbit','--lens-punctuation']) phrase.style.removeProperty(property);
    lens.replaceChildren();
  };
  return {invalidate,sample,warm,dispose,canSignal:()=>ready && !locked && !phrase.hasAttribute('data-riven-fallback')};
}
