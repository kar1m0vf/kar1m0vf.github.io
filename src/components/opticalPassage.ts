import { lensBasis, lensOrigin } from './passageLens.generated';
import { paintLens, waveInterval } from './lensRenderer';

export const lensInterval = (x:number) => waveInterval(x,lensOrigin[0],638);
export const prepareLens = (svg:SVGSVGElement) => paintLens(svg,{
  lensBasis,lensOrigin,reach:638,emitter:9,wholeStop:false,warmStart:8,warmEnd:12,
});
