export type LensGeometry = {
  lensBasis: string; lensOrigin: readonly [number,number]; reach: number;
  emitter: number; wholeStop: boolean; warmStart: number; warmEnd: number;
};

const ease=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
type Contour = readonly number[][];
export function waveInterval(x:number, originX:number, reach:number) {
  const start=.095+.59*Math.min(1,Math.pow(Math.abs(x-originX)/reach,.87));
  return {start,end:start+.175};
}
/** Build a paused, bounded native vector timeline at approach, not page load.
 * Each original contour has a mate. The gate's shallow optical wave bows
 * the letter edges around the actual i-dot. Only letters under the wave
 * change face: frozen before/after contours remain legible on both sides. */
export function paintLens(svg:SVGSVGElement, geometry:LensGeometry) {
  const {lensBasis,lensOrigin}=geometry;
  const bytes=atob(lensBasis);let at=0;
  const uint=()=>{let v=0,s=0,k:number;do{k=bytes.charCodeAt(at++);v+=(k&127)*(2**s);s+=7;}while(k&128);return v;};
  const signed=()=>{const i=uint();return i&1?-(i+1)/2:i/2;};
  const groups = new Map<number,Contour[]>();
  for(let c=uint();c>0;c--){
    const g=uint(),n=uint(),last=[0,0,0,0],ring:number[][]=[];
    for (let j=0;j<n;j++)ring.push(last.map((r,k)=>(last[k]=r+signed())/10));
    const group=groups.get(g)??[];group.push(ring);groups.set(g,group);
  }
  const [dotX,dotY]=lensOrigin,sp='http://www.w3.org/2000/svg',fragment=document.createDocumentFragment();
  for(const [glyph,contours] of groups){
    const outer=contours[0]!,ext=(axis:number)=>outer.reduce((b,c)=>[Math.min(b[0]!,c[axis]!),Math.max(b[1]!,c[axis]!)],[Infinity,-Infinity]);
    const e0=ext(0),e1=ext(2),aw=e0[1]!-e0[0]!,bw=e1[1]!-e1[0]!,cx=e0[0]!+aw/2,tx=e1[0]!+bw/2;
    const {start,end}=waveInterval((cx+tx)/2,dotX,geometry.reach);
    const keys=Array.from(new Set([0,.17,.39,.6,.82,1,start,start+.035,start+.095,end-.027,end])).sort((a,b)=>a-b);
    // The only separated contour on Instrument Serif i is its real tittle.
    // Keep it at the emitter while it transfers to the original canvas light,
    // instead of shrinking a phantom second dot towards the capital I.
    if(glyph===geometry.emitter && (geometry.wholeStop || contours.length>1)){
      const tittle=geometry.wholeStop ? outer : contours.pop()!, point=document.createElementNS(sp,'path');
      point.setAttribute('class','riven-passage__tittle'); point.setAttribute('data-source-light','');
      point.setAttribute('d','M'+tittle.map(v=>v[0]+','+v[1]).join(' ')+'Z'); fragment.append(point);
      if(geometry.wholeStop) {
        // Its human full stop supplies the moving point just as the English i
        // does. Restore the ordinary Riven punctuation only after departure.
        const stop=document.createElementNS(sp,'path');
        stop.setAttribute('class','riven-passage__settled-stop');
        stop.setAttribute('d','M'+outer.map(v=>v[2]+','+v[3]).join(' ')+'Z');
        fragment.append(stop);
        continue;
      }
    }
    const paths=keys.map(q=>{
      const mix=ease((q-start)/(end-start)),global=ease(q),span=aw+(bw-aw)*global;
      const refraction=Math.sin(q*Math.PI)**1.65,center=cx+(tx-cx)*global;
      return contours.map(ring=>{
        const coords=ring.map(c=>{
          const x=center+((c[0]!-cx)/aw*(1-mix)+(c[2]!-tx)/bw*mix)*span;
          const y=c[1]!+(c[3]!-c[1]!)*mix,rad=(x-dotX)/760;
          const y2=y+(dotY-y)*.125*refraction+refraction*(24*(1-Math.exp(-2.5*rad*rad))+4*rad);
          const x2=x+refraction*rad*(dotY-y)*.35;
          return Math.round(x2*10)/10+','+Math.round(y2*10)/10;
        });
        return 'M'+coords.join(' ')+'Z';
      }).join('');
    });
    const p=document.createElementNS(sp,'path'),anim=document.createElementNS(sp,'animate');
    if(glyph>=geometry.warmStart && glyph<=geometry.warmEnd)p.setAttribute('data-source-light','');
    p.setAttribute('fill-rule','evenodd');p.setAttribute('d',paths[0]!); p.setAttribute('data-glass-letter',String(glyph));
    anim.setAttribute('attributeName','d');anim.setAttribute('dur','1s');anim.setAttribute('begin','0s');anim.setAttribute('fill','freeze');anim.setAttribute('keyTimes',keys.join(';'));anim.setAttribute('values',paths.join(';'));p.append(anim);fragment.append(p);
  }
  svg.replaceChildren(fragment);
}
