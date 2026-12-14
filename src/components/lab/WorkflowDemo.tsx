import { useRef, useState } from 'react';
import { useSound } from '../../audio/SoundProvider';
import './Desk.css';

const stages = {
  draft: { label: 'Proposed by AI', title: 'Charged twice?', status: 'Awaiting approval', action: 'Approve & run', next: 'paused' },
  paused: { label: 'Automation paused', title: 'Did the flag save?', status: 'No confirmation', action: 'Check record', next: 'verified' },
  verified: { label: 'Record checked', title: 'Flag confirmed', status: '1 duplicate flagged', action: 'Start over', next: 'draft' },
  rejected: { label: 'Stopped by you', title: 'Plan rejected', status: '0 changes', action: 'Start over', next: 'draft' },
} as const;
type Stage = keyof typeof stages;

function Dispute({ stage }: { stage: Stage }) {
  return (
    <div className="sample-desk__scene" aria-hidden="true">
      <div className="dispute" data-stage={stage}>
        <div className="desk-caption dispute__title">Sample order #104</div>
        {['1', '2'].map(number => (
          <div key={number} className="dispute__charge">
            <span>Charge {number}</span>
            <strong>₼48.00</strong>
          </div>
        ))}
        <div className="desk-caption dispute__status"><span key={stage}>{stages[stage].status}</span></div>
      </div>
    </div>
  );
}

export function WorkflowDemo() {
  const [stage, setStage] = useState<Stage>('draft');
  const { playSound } = useSound();
  const { action, next } = stages[stage];
  const primary = useRef<HTMLButtonElement>(null);
  return (
    <div className="sample-desk">
      <Dispute stage={stage} />
      <div className="sample-desk__copy">
        <span className="sr-only" role="status">Sample order 104. Two charges of 48 manat. {stages[stage].title} {stages[stage].status}.</span>
        <div className="sample-desk__steps">
          {(Object.keys(stages) as Stage[]).map(step => (
            <div key={step} aria-hidden={step !== stage} inert={step !== stage}>
              <span className="sample-desk__label">{stages[step].label}</span>
              <p className="sample-desk__title">{stages[step].title}</p>
              {step === 'draft'
                ? <ol className="sample-desk__plan">
                  <li>Open dispute #104</li><li>Compare both charges</li><li>Flag the duplicate</li>
                </ol>
                : <p className="sample-desk__note">
                  {step === 'paused' && 'The browser lost the confirmation. ShadowOps paused so you can check before it tries again.'}
                  {step === 'verified' && 'The second charge was already flagged. Checking the record prevented a repeat action.'}
                  {step === 'rejected' && 'ShadowOps needs your approval to act. Both charges remain untouched.'}
                </p>}
            </div>
          ))}
        </div>
        <div className="sample-desk__actions">
          <button type="button" ref={primary} onClick={() => {
            playSound(next === 'verified' ? 'complete' : 'select');
            setStage(next);
          }}><span key={stage}>{action}</span></button>
          <button type="button" inert={stage !== 'draft'} onClick={() => {
            primary.current?.focus({ preventScroll: true });
            playSound('select');
            setStage('rejected');
          }}>Reject</button>
        </div>
      </div>
    </div>
  );
}
