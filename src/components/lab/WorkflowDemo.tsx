import { useId, useRef, useState } from 'react';
import './Desk.css';

const stages = {
  draft: { title: 'Review the plan', action: 'Approve & run', next: 'paused' },
  paused: { title: 'Did the flag save?', action: 'Check record', next: 'verified' },
  verified: { title: 'Flag confirmed', action: 'Start over', next: 'draft' },
  rejected: { title: 'Plan rejected', action: 'Start over', next: 'draft' },
} as const;
type Stage = keyof typeof stages;

function Lens({ stage }: { stage: Stage }) {
  const id = useId();
  const coating = `url(#${id})`;
  const shift = { draft: 0, paused: 14, verified: 22, rejected: -12 }[stage];
  return (
    <svg className="sample-desk__figure" viewBox="-120 -130 240 260" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" x2=".8" y1="0" y2=".9">
          <stop stopColor="#ddd" /><stop offset=".18" stopColor="#444" />
          <stop offset=".54" stopColor="#080808" /><stop offset="1" stopColor="#666" />
        </linearGradient>
      </defs>
      <g fill="none">
        <circle r="109" stroke="#777" strokeDasharray="1 6.13" strokeWidth="5" />
        <circle r="100" stroke="#b2b2b2" strokeWidth=".65" />
        <path d="M0-118v20M0 118V98M118 0H98M-118 0h20" stroke="white" strokeWidth="1.5" />
      </g>
      <circle r="92" stroke="#eee" fill={coating} />
      <g className="sample-desk__iris" style={{ transform: `rotate(${shift * 4}deg)` }}>
        {Array.from({ length: 12 }, (_, blade) => (
          <g key={blade} transform={`rotate(${blade * 30})`}>
            <path d="M0-89A89 89 0 0 1 44.5-77L14.5-25A29 29 0 0 0 0-29Z" fill={coating} />
            <path d="M0-89Q40-78 36-12" stroke="#eee" fill="none" strokeWidth=".65" />
          </g>
        ))}
      </g>
      <circle className="sample-desk__pupil" r="30" style={{ transform: `scale(${1 + shift / 40})` }} fill="#090909" stroke="white" />
      <g key={stage} className="sample-desk__stamp" stroke="white" strokeWidth="2" fill="none">
        {stage === 'draft' && <circle r="7" fill="white" />}
        {stage === 'rejected' && <path d="M-7-7 7 7M-7 7 7-7" />}
        {stage === 'paused' && <path d="M-6-13V13M6-13V13" strokeWidth="5" />}
        {stage === 'verified' && <path d="M-15 0-4 11 16-12" strokeWidth="3" />}
      </g>
    </svg>
  );
}

export function WorkflowDemo() {
  const [stage, setStage] = useState<Stage>('draft');
  const { action, next } = stages[stage];
  const primary = useRef<HTMLButtonElement>(null);
  return (
    <div className="sample-desk">
      <Lens stage={stage} />
      <div className="sample-desk__copy">
        <span className="sr-only" role="status">{stages[stage].title}</span>
        <div className="sample-desk__steps">
          {(Object.keys(stages) as Stage[]).map(step => (
            <div key={step} aria-hidden={step !== stage} inert={step !== stage}>
              <span className="sample-desk__label">Simulated dispute · 104</span>
              <p className="sample-desk__title">{stages[step].title}</p>
              {step === 'draft'
                ? <ol className="sample-desk__plan">
                  <li>Open the dispute</li><li>Compare the charges</li><li>Flag the duplicate</li>
                </ol>
                : <p className="sample-desk__note">
                  {step === 'paused' && 'The browser lost the confirmation. ShadowOps paused so you can check before it tries again.'}
                  {step === 'verified' && 'The record shows one flag for a duplicate charge. No retry needed.'}
                  {step === 'rejected' && 'You stopped the workflow before it ran. The dispute is unchanged.'}
                </p>}
            </div>
          ))}
        </div>
        <div className="sample-desk__actions">
          <button type="button" ref={primary} onClick={() => setStage(next)}><span key={stage}>{action}</span></button>
          <button type="button" inert={stage !== 'draft'} onClick={() => {
            primary.current?.focus({ preventScroll: true });
            setStage('rejected');
          }}>Reject</button>
        </div>
      </div>
    </div>
  );
}
