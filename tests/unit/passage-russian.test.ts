import { describe, expect, it } from 'vitest';
import { russianPassageWords } from '../../src/components/passageType';
import { lensBasis,lensOrigin,waveReach } from '../../src/components/passageLensRu.generated';
import { waveInterval } from '../../src/components/lensRenderer';

function decode(source:string) {
  const data=Buffer.from(source,'base64');
  let at=0;
  function read() {
    let value=0,shift=0;
    do {
      const byte=data[at++]!;
      if(byte===undefined) throw Error('Truncated glyph data');
      value+=(byte&127)*2**shift;
      if(!(byte&128)) return value;
      shift+=7;
    } while(true);
  }
  const groups=new Map<number,number[][][]>();
  for(let n=read();n>0;n--){
    const group=read(),size=read(),prev=[0,0,0,0],ring:number[][]=[];
    for(let j=0;j<size;j++){
      ring.push(prev.map((p,i)=>{const v=read(); return (prev[i]=p+(v&1?-(v+1)/2:v/2))/10;}));
    }
    const rings=groups.get(group)??[]; rings.push(ring); groups.set(group,rings);
  }
  expect(at).toBe(data.length);
  return groups;
}
describe('Russian optical inscription',()=>{
  const s=russianPassageWords.join(' '), glyphs=decode(lensBasis);
  it('derives the only signal from the final full stop of the actual source face',()=>{
    expect(s).toBe('Не гаси свет.');
    expect([...glyphs.keys()]).toEqual([...s].map((c,i)=>c===' '?-1:i).filter(i=>i>=0));
    const rings=glyphs.get(s.lastIndexOf('.'))!;
    expect(rings).toHaveLength(1);
    const points=rings[0]!;
    for (const axis of [0,1] as const) {
      const vals=points.map(p=>p[axis]!);
      expect(Math.abs((Math.max(...vals)+Math.min(...vals))/2-lensOrigin[axis])).toBeLessThan(.18);
    }
  });
  it('sends the optical wave backwards from punctuation to the first word',()=>{
    const order=[12,10,7,3,0].filter(i=>glyphs.has(i)).map(i=>{
      const ring=glyphs.get(i)![0]!;
      const x=ring.reduce((sum,p)=>sum+(p[0]!+p[2]!)/2,0)/ring.length;
      return waveInterval(x,lensOrigin[0],waveReach);
    });
    expect(order.every((g,i)=>g.start>=0 && g.end<1 && (!i || g.start>order[i-1]!.start))).toBe(true);
  });
});
