import { useLayoutEffect, useRef, useState } from 'react';
import { useSound } from '../../audio/SoundProvider';
import './Desk.css';

const pages = {
  draft: { label: '01 · Customer', heading: 'Choose a period', status: 'Preview', action: 'Send request', next: 'review' },
  review: { label: '02 · Bank reviewer', heading: 'Review the request', status: 'In review', action: 'Approve', next: 'issued' },
  issued: { label: '03 · Customer', heading: 'Statement ready', status: 'Approved', action: 'Start over', next: 'draft' },
} as const;
type Phase = keyof typeof pages;

// Fictional activity for the same sample account over three nested periods.
const periods = [
  { days: 30, transactions: 14 },
  { days: 90, transactions: 39 },
  { days: 180, transactions: 78 },
] as const;
type Period = (typeof periods)[number];

function Statement({ phase, period }: { phase: Phase; period: Period }) {
  return (
    <div className="sample-desk__scene" aria-hidden="true">
      <div className="statement" data-phase={phase}>
        <div className="statement__paper" />
        <div className="statement__paper" />
        <div className="statement__paper">
          <span className="desk-caption">Sample account ·· 0412</span>
          <div key={period.days} className="statement__summary">
            <strong>{period.days} days</strong>
            <span>{period.transactions} transactions</span>
          </div>
          <span className="desk-caption statement__status">
            <span key={phase}>{pages[phase].status}</span>
            <svg viewBox="0 0 42 42" aria-hidden="true" fill="none" stroke="currentColor">
              <circle cx="21" cy="21" r="20" />
              <circle cx="21" cy="21" r="17" strokeDasharray="1 2" />
              <path d="M12 21l6 6 12-13" strokeWidth="2.5" />
            </svg>
          </span>
        </div>
      </div>
    </div>
  );
}

export function DocumentDemo() {
  const [phase, setPhase] = useState<Phase>('draft');
  const [period, setPeriod] = useState<Period>(periods[0]);
  const { playSound } = useSound();
  const page = pages[phase];
  const selectedButton = useRef<HTMLButtonElement>(null);
  const editing = useRef(false);
  useLayoutEffect(() => {
    if (editing.current && phase === 'draft') {
      editing.current = false;
      selectedButton.current?.focus({ preventScroll: true });
    }
  }, [phase]);
  return (
    <div className="sample-desk">
      <Statement period={period} phase={phase} />
      <div className="sample-desk__copy">
        <span className="sr-only" role="status">{page.label}. {page.heading}. Sample account. {period.days} days, {period.transactions} transactions. {page.status}.</span>
        <div className="sample-desk__steps">
          {(Object.keys(pages) as Phase[]).map(step => (
            <div key={step} aria-hidden={phase !== step} inert={phase !== step}>
              <span className="sample-desk__label">{pages[step].label}</span>
              <p className="sample-desk__title">{pages[step].heading}</p>
              {step === 'draft' ? (
                <div className="sample-desk__choice" role="group" aria-label="Statement period">
                  {periods.map(option => (
                    <button key={option.days} type="button" ref={period === option ? selectedButton : undefined}
                      aria-pressed={period === option} onClick={() => {
                        if (period !== option) playSound('select');
                        setPeriod(option);
                      }}>{option.days} days</button>
                  ))}
                </div>
              ) : <p className="sample-desk__note">
                {step === 'review' ? `The last ${period.days} days include ${period.transactions} transactions. Approve to send the statement back.`
                  : `Your order history now shows the approved ${period.days}-day statement with ${period.transactions} transactions.`}
              </p>}
            </div>
          ))}
        </div>
        <div className="sample-desk__actions">
          <button type="button" onClick={() => {
            if (phase === 'issued') setPeriod(periods[0]);
            playSound(page.next === 'issued' ? 'complete' : 'select');
            setPhase(page.next);
          }}>
            <span key={phase}>{page.action}</span>
          </button>
          <button type="button" inert={phase !== 'review'} onClick={() => {
            editing.current = true;
            playSound('select');
            setPhase('draft');
          }}>Edit period</button>
        </div>
      </div>
    </div>
  );
}
