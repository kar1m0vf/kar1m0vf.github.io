import { useId, useRef, useState } from 'react';
import { useInView } from 'motion/react';
import { useSound } from '../../audio/SoundProvider';
import { glitchText } from './glitchText';
import './RaceDemo.css';

// Mean of the 95th-percentile waits in the two six-gate experiments.
const nearest = 8.69;
const split = 2.45;
const direct = { wait: nearest, status: 'All fans head to Sahil' };
const guided = { wait: split, status: `Split crowd · ${(nearest - split).toFixed(2)} min less` };

// Schematic paths. The dots illustrate directions, not measured passenger counts.
const routes = [
  'M346 149 L405 90 Q410 85 417 85 H483 Q495 85 495 73 V46',
  'M346 149 H276 Q269 149 264 144 L241 121 Q236 116 229 116 H151 Q144 116 139 121 L79 181',
];

function RouteDiagram({ signs, minutes }: { signs: boolean; minutes: string }) {
  const prefix = useId();
  const diagram = useRef<SVGSVGElement>(null);
  const visible = useInView(diagram);
  const shore = 'M0 240 H186 Q232 240 292 205 L441 125 Q463 113 503 113 H560';

  return (
    <svg className="race-demo__diagram" viewBox="0 0 560 224" ref={diagram}
      data-moving={visible} data-signs={signs} data-p95={minutes} role="img"
      aria-label={'Metro routing diagram. Sahil has four gates and Icherisheher has two. ' +
        (signs ? 'Signs direct some spectators to Icherisheher.' : 'The nearest entrance is at Sahil.')}>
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
              <text fill="#fff">{station}</text>
              <text className="race-demo__gates" y="-24" fill="#d1d1d1">{index ? '2' : '4'} gates</text>
            </g>
          </g>
        ))}
        <text className="race-demo__label" x="372" y="188" fill="#fff">Race exit</text>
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
  const [{ previous, current }, setRoute] = useState({ previous: direct, current: direct });
  const signs = current === guided;
  const { playSound } = useSound();
  const minutes = current.wait.toFixed(2);
  const group = useId();

  return (
    <div className="race-demo">
      <div role="radiogroup" aria-label="Direct spectators" className="race-demo__routes">
        {['Nearest entrance', 'Fixed signs'].map((label, index) => (
          <label key={label}>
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
      <div className="race-demo__view"><RouteDiagram signs={signs} minutes={minutes} /></div>
      <span className="sr-only" role="status" aria-atomic="true">
        {`${minutes} min. ${current.status}. Regular riders’ wait · 95th percentile, averaged across runs.`}
      </span>
      <div className="race-demo__reading" aria-hidden="true">
        <i style={{ transform: `scaleX(${current.wait / nearest})` }} />
        <span>{glitchText(previous.wait.toFixed(2), minutes, true)} <small>min</small></span>
        <div>
          <span>{glitchText(previous.status, current.status)}</span>
          <small>Regular riders’ wait · 95th percentile, averaged across runs</small>
        </div>
      </div>
    </div>
  );
}
