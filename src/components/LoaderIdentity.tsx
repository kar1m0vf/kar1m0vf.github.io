import React, { type Ref } from 'react';
import { useLocale } from '../i18n';

interface LoaderIdentityProps {
  isExiting?: boolean;
  readoutRef?: Ref<HTMLOutputElement>;
  threadRef?: Ref<SVGSVGElement>;
}

// The three outlines match the cut faces in sculptureKit.createMonogram.
const silhouette = 'M0 332H82V203L0 291Z M0 272L260 0H156L82 80V0H0Z M92 192L215 332H322L146 136Z';

export function Monogram({ loading = false }: { loading?: boolean }) {
  const id = React.useId();
  return (
    <g transform="translate(6 26) skewY(4)">
      <defs>
        <linearGradient id={id + '-face'} x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#040404" />
          <stop offset=".52" stopColor="#191919" />
          <stop offset=".78" stopColor="#333" />
          <stop offset="1" stopColor="#080808" />
        </linearGradient>
        {loading && (
          <linearGradient id={id + '-metal'} x1="0" y1=".25" x2="1" y2=".8">
            <stop stopColor="#737477" />
            <stop offset=".27" stopColor="#f9f9f9" />
            <stop offset=".44" stopColor="#bebebe" />
            <stop offset=".65" stopColor="#616164" />
            <stop offset=".93" stopColor="#ececec" />
          </linearGradient>
        )}
        <linearGradient id={id + '-edge'} x1="0" y1="0" x2=".32" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".18" stopColor="#505050" />
          <stop offset=".55" stopColor="#ededed" />
          <stop offset=".67" stopColor="#4b4b4b" />
          <stop offset="1" stopColor="#fdfdfd" />
        </linearGradient>
      </defs>
      <g stroke={'url(#' + id + '-edge)'} strokeWidth="2.2" strokeLinejoin="round">
        {[6, 5, 4, 3, 2, 1, 0].map(i => (
          <path key={i} d={silhouette}
            fill={i ? (i % 2 ? '#111' : '#3b3b3b') : 'url(#' + id + '-face)'}
            transform={'translate(' + i * 10 + ' ' + i * -3 + ') scale(' + (1 - i * .013) + ')'} />
        ))}
      </g>
      {loading && <path className="site-loader__thread-live" d={silhouette} fill={'url(#' + id + '-metal)'} />}
    </g>
  );
}

// Same geometry and system type before and after the module is ready.
export function LoaderIdentity({ isExiting, readoutRef, threadRef }: LoaderIdentityProps) {
  const { t } = useLocale();
  return (
    <div aria-hidden="true" className="site-loader__identity">
      <div className="site-loader__name">Kamil Kerimov</div>
      <svg className="site-loader__thread" fill="none" ref={threadRef} viewBox="0 0 370 390">
        <Monogram loading />
        <path className="site-loader__thread-base" d="M-140 439H510" />
        <path className="site-loader__gauge" d="M-140 439H510" pathLength="1" />
      </svg>
      <div className="site-loader__readout">
        <span>{isExiting ? t('Ready to explore', 'Готово к просмотру') : t('Loading portfolio', 'Загрузка портфолио')}</span>
        <output ref={readoutRef}>00%</output>
      </div>
    </div>
  );
}
