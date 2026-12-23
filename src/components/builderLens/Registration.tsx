import { useLocale } from '../../i18n';
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import './Registration.css';

interface MarkState { scene: string; leaving?: boolean | undefined; standby?: boolean | undefined }
function HtmlMarks({ host, scene, leaving }: MarkState & { host: HTMLElement }) {
  const ref = useRef<HTMLElement>(null);
  const { t } = useLocale();
  useLayoutEffect(() => {
    if (!host.matches('.entry-rotate')) return;
    const label = ref.current;
    if (!label) return;
    // The caption is a local box size. The observer never places the frame.
    const size = () => { label.dataset.size = host.offsetWidth + t(' px · input area', ' px · зона ввода'); };
    const observer = new ResizeObserver(size);
    observer.observe(host);
    size();
    return () => observer.disconnect();
  }, [host, t]);
  const aperture = host.matches('.thread-story__sticky,.continuity-canvas,.letter-art');
  return createPortal(<b ref={ref} className="builder-lens__marks" data-registration={scene}
    data-leaving={leaving || undefined} data-anchor-kind={aperture ? 'aperture' : undefined} aria-hidden="true">
    <i /><i /><i /><i />
  </b>, host);
}

function SvgMarks({ host, scene, x, y, width, height, lens, leaving, standby }: MarkState & {
  host: SVGElement; x: number; y: number; width: number; height: number; lens?: boolean;
}) {
  if (!width || !height) return null;
  const corner = Math.min(21, width / 7, height / 7);
  const right = x + width, bottom = y + height;
  const corners = [[x,y,1,1], [right,y,-1,1], [x,bottom,1,-1], [right,bottom,-1,-1]] as const;
  return createPortal(<g className={'builder-lens__marks builder-lens__marks--svg' + (lens ? ' builder-lens__marks--lens' : '')}
    data-registration={scene} data-leaving={leaving || undefined} data-standby={standby || undefined} aria-hidden="true"
    style={{ '--mark-travel': Math.min(10, corner * .7) + 'px' } as CSSProperties}>
    {corners.map(([cx,cy,dx,dy]) => {
      const path = `M${cx + dx * corner} ${cy} H${cx} v${dy * corner}`;
      return <g className="builder-lens__corner" key={`${dx},${dy}`}>
        <path className="builder-lens__path--edge" d={path} vectorEffect="non-scaling-stroke" />
        <path className="builder-lens__path--face" d={path} vectorEffect="non-scaling-stroke" />
      </g>;
    })}
  </g>, host);
}

export default function Registration({ anchor, ...state }: MarkState & { anchor: Element }) {
  const { scene } = state;
  // SVG marks use the same viewBox and transformed group as the art. That
  // includes the moment when the tunnel rim is rotating/scaling into the map.
  if (anchor instanceof SVGSVGElement && anchor.matches('.price-history-chart__plot')) {
    // PriceHistoryChart's plotted data fits x=12..308 and y=10..94. Keep
    // the marker a few units outside the data, away from labels and legend.
    return <SvgMarks host={anchor} {...state} x={7} y={5} width={306} height={94} />;
  }
  if (anchor instanceof SVGSVGElement && scene === 'contact' && anchor.matches('.thread-sculpture__fallback')) {
    // The SVG glider is letterboxed. Its paths occupy this rectangle in
    // the fixed 560 × 380 viewBox, not the surrounding CSS canvas.
    return <SvgMarks host={anchor} {...state} x={24} y={34} width={496} height={311} />;
  }
  if (anchor instanceof SVGSVGElement && (anchor.matches('.race-demo__diagram') || scene === 'top' && anchor.matches('.thread-sculpture__fallback'))) {
    const { x, y, width, height } = anchor.viewBox.baseVal;
    // Keep even the contrast halo inside the SVG's clip at phone sizes.
    const inset = 5;
    return <SvgMarks host={anchor} {...state} x={x + inset} y={y + inset} width={width - 2 * inset} height={height - 2 * inset} />;
  }
  if (anchor instanceof SVGElement && anchor.matches('.race-demo__lens')) {
    // Match the hard rim, not the first circle's oversized radial glow.
    const radius = Number(anchor.firstElementChild?.nextElementSibling?.getAttribute('r'));
    const origin = anchor.parentElement;
    // The chrome rim fades away before the map finishes its motion. Share
    // its origin as a sibling, but only its scale (not the decorative spin).
    return radius > 0 && origin instanceof SVGElement
      ? <SvgMarks host={origin} {...state} x={-radius} y={-radius} width={2 * radius} height={2 * radius} lens />
      : null;
  }

  // Use the original content box or an already matching wrapper. A replaced
  // element (image or canvas) cannot display children of its own.
  let host: Element | null = anchor;
  if (anchor instanceof HTMLCanvasElement) host = anchor.closest('.letter-art,.continuity-canvas');
  if (anchor instanceof HTMLImageElement) host = anchor.closest('.cover > button');
  // Keep the last paper last: its layout depends on :last-child.
  if (anchor.matches('.statement')) host = anchor.querySelector(':scope > .statement__paper:last-child');
  if (!(host instanceof HTMLElement) || !host.matches(
    '.entry-rotate,.thread-story__sticky,.thread-passage__copy,.work-index__stage,.life-story__panels > [role=tabpanel],.continuity-canvas,' +
    '.letter-art,.cover > button,.statement__paper,.dispute,.nar-world__screen,.price-history-chart,.mini-blaster__arena',
  )) return null;

  return <HtmlMarks host={host} {...state} />;
}
