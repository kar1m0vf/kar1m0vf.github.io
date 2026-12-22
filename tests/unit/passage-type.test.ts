import { describe, expect, it } from 'vitest';
import { passageWords, transmissionStart, transmissionEnd, typeEnvelope } from '../../src/components/passageType';

const pose = (p: number) => passageWords.map(({start, end}) => typeEnvelope(start,end,p));
describe('the receiver recovers the original transmission', () => {
  it('opens at light and fans out before the hero, without a simultaneous cut', () => {
    expect(passageWords.map(w=>w.text).join(' ')).toBe('Leave a light on for me.');
    expect(pose(transmissionStart)).toEqual([0,0,0,0,0,0]);
    expect(pose(transmissionEnd)).toEqual([1,1,1,1,1,1]);
    expect(pose(.615).every((weight,i)=>i===2 ? weight>0 && weight<1 : weight===0)).toBe(true);
    expect(passageWords.map(w=>w.text).filter((_,i)=>pose(.673)[i]===1)).toEqual(['a','light']);
  });
  it('makes every partial recovery continuous and reproducible in either direction', () => {
    const samples=Array.from({length:220},(_,i)=>.55+i*.001);
    for(const [i,p] of samples.slice(1).entries()) {
      const prev=pose(samples[i]!);
      pose(p).forEach((w,j)=>{expect(w).toBeGreaterThanOrEqual(prev[j]!);expect(w-prev[j]!).toBeLessThan(.04);});
    }
    expect([...samples].reverse().map(pose).reverse()).toEqual(samples.map(pose));
  });
});
