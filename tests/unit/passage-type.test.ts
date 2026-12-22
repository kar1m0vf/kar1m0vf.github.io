import {describe,expect,it} from 'vitest';
import {passageWords,typeEnvelope,transmissionStart,transmissionEnd} from '../../src/components/passageType';
import {lensInterval} from '../../src/components/opticalPassage';
import {lensOrigin} from '../../src/components/passageLens.generated';
describe('the optical throat recovers the transmission',()=>{
  it('starts at the dot and reaches the outer letters later',()=>{
    expect(passageWords.join(' ')).toBe('Leave a light on for me.');
    const at=lensInterval(lensOrigin[0]),near=lensInterval(lensOrigin[0]+115),far=lensInterval(990);
    expect(at.start).toBeLessThan(near.start); expect(near.start).toBeLessThan(far.start);
    expect(at.end).toBeLessThan(far.start); expect(far.end).toBeLessThan(1);
    expect(transmissionEnd-transmissionStart).toBeGreaterThan(.1);
  });
  it('exposes either native face without temporal state or simultaneous whole-line mixing',()=>{
    const samples=Array.from({length:161},(_,i)=>i/160);
    for(const x of [20,100,lensOrigin[0],575,990]){
      const {start,end}=lensInterval(x); const pose=(q:number)=>typeEnvelope(start,end,q);
      const weights=samples.map(pose);
      expect(weights[0]).toBe(0);expect(weights.at(-1)).toBe(1);
      expect(weights.slice(1).every((v,i)=>v>=weights[i]! && v-weights[i]!<.06)).toBe(true);
      expect([...samples].reverse().map(pose).reverse()).toEqual(weights);
    }
  });
});
