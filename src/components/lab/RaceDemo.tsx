import { useId, useRef, useState } from 'react';
import { useInView } from 'motion/react';
import { useSound } from '../../audio/SoundProvider';
import { useLocale, type Locale } from '../../i18n';
import { glitchText } from './glitchText';
import './RaceDemo.css';

// Mean of the 95th-percentile waits in the two six-gate experiments.
const nearest = 8.69;
const split = 2.45;
const direct = { wait: nearest };
const guided = { wait: split };
const minutesText = (value: number, locale: Locale) =>
  locale === 'ru' ? value.toFixed(2).replace('.', ',') : value.toFixed(2);
function routingStatus(route: typeof direct, locale: Locale) {
  if (route === direct) return locale === 'ru' ? 'Все идут к станции «Сахил»' : 'All fans head to Sahil';
  const saved = minutesText(nearest - split, locale);
  return locale === 'ru' ? `Поток разделён: на ${saved} мин меньше` : `Split crowd · ${saved} min less`;
}

// Schematic paths. The dots illustrate directions, not measured passenger counts.
const routes = [
  'M346 149 L405 90 Q410 85 417 85 H483 Q495 85 495 73 V46',
  'M346 149 H276 Q269 149 264 144 L241 121 Q236 116 229 116 H151 Q144 116 139 121 L79 181',
];

function RouteDiagram({ signs, minutes }: { signs: boolean; minutes: string }) {
  const { t } = useLocale();
  const prefix = useId();
  const diagram = useRef<SVGSVGElement>(null);
  const visible = useInView(diagram);
  const shore = 'M0 240 H186 Q232 240 292 205 L441 125 Q463 113 503 113 H560';

  return (
    <svg className="race-demo__diagram" viewBox="0 0 560 224" ref={diagram}
      data-moving={visible} data-signs={signs} data-p95={minutes} role="img"
      aria-label={t('Metro routing diagram. Sahil has four gates and Icherisheher has two. ' +
        (signs ? 'Signs direct some spectators to Icherisheher.' : 'The nearest entrance is at Sahil.'),
        'Схема маршрутов к метро. На станции «Сахил» четыре турникета, на «Ичеришехер» два. ' +
        (signs ? 'Указатели направляют часть зрителей к «Ичеришехер».' : 'Ближайший вход на станции «Сахил».'))}>
      <defs>
        <clipPath id={prefix + 'viewport'}><rect width="560" height="224" /></clipPath>
        <radialGradient id={prefix + 'aperture'}>
          <stop stopColor="white" stopOpacity=".5" />
          <stop offset=".36" stopColor="white" stopOpacity=".035" />
          <stop offset=".77" stopColor="white" stopOpacity=".09" />
          <stop offset=".82" stopColor="white" stopOpacity=".36" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <pattern id={prefix + 'streets'} width="101" height="70" patternUnits="userSpaceOnUse" patternTransform="rotate(-26)">
          <path d="M0 0H101V70H0ZM0 29H101M44 0V70M68 29V70M22 0V29" stroke="#ffffff24" fill="none" />
          <path d="M47 3h50v23H47zM3 32h38v34H3zM72 32h26v15H72z" fill="#ffffff08" />
        </pattern>
        <radialGradient id={prefix + 'light'}>
          <stop stopColor="white" stopOpacity=".35" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={prefix + 'metal'} x2=".28" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".58" stopColor="#858585" />
          <stop offset="1" stopColor="#eee" />
        </linearGradient>
      </defs>
      <g className="race-demo__map" clipPath={'url(#' + prefix + 'viewport)'}>
        <path d={shore + ' V0 H0Z'} fill={'url(#' + prefix + 'streets)'} />
        <path d={shore} stroke="#ffffff66" fill="none" />
        <path d={shore} transform="translate(0 6)" stroke="#ffffff35" fill="none" />
        <g fill="none" strokeLinecap="round">
          {routes.map((path, index) => (
            <g key={path} className="race-demo__route" opacity={index && !signs ? .22 : 1}>
              <path className="race-demo__rail" d={path} pathLength="1" stroke="#050505" strokeWidth="10" />
              <path className="race-demo__rail" d={path} pathLength="1" stroke="#aaa" strokeWidth="2" />
              <path className="race-demo__spark" d={path} pathLength="1" stroke="white" strokeWidth="5"
                opacity={index && !signs ? 0 : 1} />
              <g className="race-demo__passengers">
                <path className="race-demo__stream" d={path} stroke="white" strokeWidth="6"
                  opacity={index && !signs ? 0 : 1} strokeDasharray={signs ? '1 39' : '1 19'} />
              </g>
            </g>
          ))}
        </g>
        {['Sahil', 'Icherisheher'].map((station, index) => (
          <g className="race-demo__station" key={station} transform={index ? 'translate(79 181)' : 'translate(495 46)'}>
            <circle className="race-demo__light" r="68" fill={'url(#' + prefix + 'light)'} opacity={index && !signs ? 0 : 1} />
            <circle r="25" stroke="#ffffff80" fill="none" />
            <circle r="20" fill={'url(#' + prefix + 'metal)'} />
            <text y="8" textAnchor="middle" fill="#090909" fontWeight="750">M</text>
            <g transform={index ? 'translate(36 7)' : 'translate(-36 7)'} textAnchor={index ? 'start' : 'end'}>
              <text fill="#fff">{t(station, index ? 'Ичеришехер' : 'Сахил')}</text>
              <text className="race-demo__gates" y="-24" fill="#d1d1d1">{index ? '2' : '4'} {t('gates', 'турникета')}</text>
            </g>
          </g>
        ))}
        <text className="race-demo__label" x="372" y="188" fill="#fff">{t('Race exit', 'Выход с трассы')}</text>
      </g>
      <g transform="translate(346 149)">
        <g className="race-demo__lens" aria-hidden="true" fill="none" stroke="white">
          <circle r="61" fill={'url(#' + prefix + 'aperture)'} stroke="none" />
          <circle r="50" strokeWidth="1.35" strokeDasharray="41 3.88" />
          <circle r="48.6" strokeWidth=".25" />
          <circle r="54" strokeWidth=".65" strokeDasharray="9 15.235" />
          <circle r="43" strokeWidth=".35" strokeDasharray="91 44.09" />
        </g>
        <rect className="race-demo__exit" x="-8.485" y="-8.485" width="16.97" height="16.97"
          transform="rotate(45)" fill="white" stroke="black" strokeWidth="3" />
      </g>
    </svg>
  );
}

export function RaceDemo() {
  const { locale, t } = useLocale();
  const [{ previous, current }, setRoute] = useState({ previous: direct, current: direct });
  const signs = current === guided;
  const { playSound } = useSound();
  const minutes = minutesText(current.wait, locale);
  const status = routingStatus(current, locale);
  const metric = t('Regular riders’ wait · 95th percentile, averaged across runs', 'Ожидание обычных пассажиров · 95-й процентиль, среднее по прогонам');
  const group = useId();

  return (
    <div className="race-demo">
      <div role="radiogroup" aria-label={t('Direct spectators', 'Как направить зрителей')} className="race-demo__routes">
        {[t('Nearest entrance', 'Ближайший вход'), t('Fixed signs', 'По указателям')].map((label, index) => (
          <label key={index}>
            <input type="radio" name={group} checked={signs === Boolean(index)} onChange={() => {
              const next = index ? guided : direct;
              if (next === current) return;
              playSound('select');
              setRoute({ previous: current, current: next });
            }} />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <div className="race-demo__view"><RouteDiagram signs={signs} minutes={current.wait.toFixed(2)} /></div>
      <span className="sr-only" role="status" aria-atomic="true">
        {`${minutes} ${t('min', 'мин')}. ${status}. ${metric}.`}
      </span>
      <div className="race-demo__reading" aria-hidden="true">
        <i style={{ transform: `scaleX(${current.wait / nearest})` }} />
        <span>{glitchText(minutesText(previous.wait, locale), minutes, true)} <small>{t('min', 'мин')}</small></span>
        <div>
          <span>{glitchText(routingStatus(previous, locale), status)}</span>
          <small>{metric}</small>
        </div>
      </div>
    </div>
  );
}
