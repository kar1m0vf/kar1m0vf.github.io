import { useId, useLayoutEffect, useRef, useState } from 'react';
import './Desk.css';

type Phase = 'draft' | 'review' | 'issued';
const pages = {
  draft: { label: 'Customer', heading: 'Request a statement', action: 'Send request', next: 'review' },
  review: { label: 'Reviewer', heading: 'Review the request', action: 'Approve', next: 'issued' },
  issued: { label: 'Customer', heading: 'Statement ready', action: 'Start over', next: 'draft' },
} as const;

function Statement({ phase, days }: { phase: Phase; days: number }) {
  const id = useId();
  const metal = `url(#${id}-metal)`;
  return (
    <svg aria-hidden="true" viewBox="0 0 240 260" className="sample-desk__figure">
      <defs>
        <linearGradient id={id + '-metal'} x2="1" y2=".66">
          <stop stopColor="#444" /><stop offset=".27" stopColor="#f5f5f5" />
          <stop offset=".53" stopColor="#838383" /><stop offset=".74" stopColor="#fff" /><stop offset="1" stopColor="#666" />
        </linearGradient>
        <linearGradient id={id + '-glass'} x2=".4" y2="1">
          <stop stopColor="#515151" /><stop offset=".44" stopColor="#141414" /><stop offset="1" stopColor="#050505" />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="230" rx="100" ry="14" stroke={metal} opacity=".38" fill="none" />
      <g transform="skewY(-7) translate(0 16)">
        {[2, 1, 0].map(i => (
          <path key={i} d="M61 35h99l30 32v151H61Z" fill={`url(#${id}-glass)`} stroke={metal}
            style={{ transform: `translate(${-i * (phase === 'review' ? 13 : 6)}px, ${-i * 6}px)` }}
            className="sample-desk__sheet" />
        ))}
        <path d="M160 35v32h30Z" fill={metal} />
        <path d="M76 59h37m-37 6h21" stroke="#fff" strokeWidth="2" />
        <text key={days} className="sample-desk__period" x="75" y="101" fill="white" fontSize="20" fontFamily="monospace">{days} DAYS</text>
        <path d="M76 112H175m-99 14h41m18 0h40m-99 10h24m45 0h30m-99 10h32m23 0h44m-99 13H175" stroke={metal} />
        <path d="M76 196h40" stroke="#888" />
        {phase === 'issued'
          ? <g className="sample-desk__stamp" fill="none" stroke="white">
            <circle cx="156" cy="184" r="17" /><circle cx="156" cy="184" r="14" strokeDasharray="1 2" />
            <path d="m148 184 6 6 10-12" strokeWidth="2" />
          </g>
          : <path key={phase + days} className="sample-desk__scan" d="M38 39h174" stroke="#fff" strokeWidth="2" />}
      </g>
    </svg>
  );
}

export function DocumentDemo() {
  const [phase, setPhase] = useState<Phase>('draft');
  const [days, setDays] = useState(30);
  const page = pages[phase];
  const period = useRef<HTMLButtonElement>(null);
  const editing = useRef(false);
  useLayoutEffect(() => {
    if (editing.current && phase === 'draft') {
      editing.current = false;
      period.current?.focus({ preventScroll: true });
    }
  }, [phase]);
  return (
    <div className="sample-desk">
      <Statement days={days} phase={phase} />
      <div className="sample-desk__copy">
        <span className="sr-only" role="status">{page.label}. {page.heading}. {days} days.</span>
        <div className="sample-desk__steps">
          {(Object.keys(pages) as Phase[]).map(step => (
            <div key={step} aria-hidden={phase !== step} inert={phase !== step}>
              <span className="sample-desk__label">Sample data · {pages[step].label}</span>
              <p className="sample-desk__title">{pages[step].heading}</p>
              {step === 'draft' ? (
                <div className="sample-desk__choice" role="group" aria-label="Statement period">
                  {[30, 90, 180].map(value => (
                    <button key={value} type="button" ref={days === value ? period : undefined}
                      aria-pressed={days === value} onClick={() => setDays(value)}>{value} days</button>
                  ))}
                </div>
              ) : <p className="sample-desk__note">
                {step === 'review' ? `The customer asked for the last ${days} days. Check the period before approving.`
                  : `Your order history now shows an approved ${days}-day statement.`}
              </p>}
            </div>
          ))}
        </div>
        <div className="sample-desk__actions">
          <button type="button" onClick={() => { if (phase === 'issued') setDays(30); setPhase(page.next); }}>
            <span key={phase}>{page.action}</span>
          </button>
          <button type="button" inert={phase !== 'review'} onClick={() => {
            editing.current = true;
            setPhase('draft');
          }}>Edit period</button>
        </div>
      </div>
    </div>
  );
}
