import { useRef, useState } from 'react';
import { useSound } from '../../audio/SoundProvider';
import { useLocale } from '../../i18n';
import './Desk.css';

const enStages = {
  draft: { label: 'Proposed by AI', title: 'Charged twice?', status: 'Awaiting approval', action: 'Approve & run', next: 'paused' },
  paused: { label: 'Automation paused', title: 'Did the flag save?', status: 'No confirmation', action: 'Check record', next: 'verified' },
  verified: { label: 'Record checked', title: 'Flag confirmed', status: '1 duplicate flagged', action: 'Start over', next: 'draft' },
  rejected: { label: 'Stopped by you', title: 'Plan rejected', status: '0 changes', action: 'Start over', next: 'draft' },
} as const;
type Stage = keyof typeof enStages;
const ruStages = {
  draft: { label: 'Предложение ИИ', title: 'Списали дважды?', status: 'Ждём одобрения', action: 'Подтвердить и запустить', next: 'paused' },
  paused: { label: 'Действие на паузе', title: 'Отметка сохранилась?', status: 'Нет подтверждения', action: 'Проверить запись', next: 'verified' },
  verified: { label: 'Запись проверена', title: 'Дубликат отмечен', status: 'Отмечен 1 дубликат', action: 'Начать заново', next: 'draft' },
  rejected: { label: 'Вы остановили процесс', title: 'План отклонён', status: 'Без изменений', action: 'Начать заново', next: 'draft' },
} as const satisfies { [S in Stage]: Record<'label' | 'title' | 'status' | 'action', string> & { next: typeof enStages[S]['next'] } };

function Dispute({ stage }: { stage: Stage }) {
  const { locale, t } = useLocale();
  const stages = locale === 'ru' ? ruStages : enStages;
  return (
    <div className="sample-desk__scene" aria-hidden="true">
      <div className="dispute" data-stage={stage}>
        <div className="desk-caption dispute__title">{t('Sample order #104', 'Демозаказ № 104')}</div>
        {['1', '2'].map(number => (
          <div key={number} className="dispute__charge">
            <span>{t('Charge', 'Списание')} {number}</span>
            <strong>{t('₼48.00', '48,00 ₼')}</strong>
          </div>
        ))}
        <div className="desk-caption dispute__status"><span key={stage}>{stages[stage].status}</span></div>
      </div>
    </div>
  );
}

export function WorkflowDemo() {
  const { locale, t } = useLocale();
  const stages = locale === 'ru' ? ruStages : enStages;
  const [stage, setStage] = useState<Stage>('draft');
  const { playSound } = useSound();
  const { action, next } = stages[stage];
  const primary = useRef<HTMLButtonElement>(null);
  return (
    <div className="sample-desk">
      <Dispute stage={stage} />
      <div className="sample-desk__copy">
        <span className="sr-only" role="status">{t('Sample order 104. Two charges of 48 manat.', 'Демозаказ № 104. Два списания по 48 манатов.')} {stages[stage].title} {stages[stage].status}.</span>
        <div className="sample-desk__steps">
          {(Object.keys(stages) as Stage[]).map(step => (
            <div key={step} aria-hidden={step !== stage} inert={step !== stage}>
              <span className="sample-desk__label">{stages[step].label}</span>
              <p className="sample-desk__title">{stages[step].title}</p>
              {step === 'draft'
                ? <ol className="sample-desk__plan">
                  <li>{t('Open dispute #104', 'Открыть обращение № 104')}</li>
                  <li>{t('Compare both charges', 'Сравнить два списания')}</li>
                  <li>{t('Flag the duplicate', 'Отметить дубликат')}</li>
                </ol>
                : <p className="sample-desk__note">
                  {step === 'paused' && t('The browser lost the confirmation. ShadowOps paused so you can check before it tries again.', 'Браузер не получил подтверждение. ShadowOps ждёт, пока вы проверите запись: действие уже могло выполниться.')}
                  {step === 'verified' && t('The second charge was already flagged. Checking the record prevented a repeat action.', 'Второе списание уже отмечено. Проверка записи помогла не повторять действие.')}
                  {step === 'rejected' && t('ShadowOps needs your approval to act. Both charges remain untouched.', 'Без вашего согласия ShadowOps не меняет записи. Оба списания остались как были.')}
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
          }}>{t('Reject', 'Отклонить')}</button>
        </div>
      </div>
    </div>
  );
}
