import { lensBasis, lensOrigin, waveReach } from './passageLensRu.generated';
import { paintLens } from './lensRenderer';

export const prepareLens = (svg:SVGSVGElement) => paintLens(svg,{
  lensBasis,lensOrigin,reach:waveReach,emitter:12,wholeStop:true,warmStart:8,warmEnd:11,
});
