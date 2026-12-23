import { useLayoutEffect, useRef, useState } from 'react';
import { useSound } from '../../audio/SoundProvider';
import { useLocale } from '../../i18n';
import { glitchText } from './glitchText';
import './Desk.css';

const enPages = {
  draft: { label: '01 · Customer', heading: 'Choose a period', status: 'Preview', action: 'Send request', next: 'review' },
  review: { label: '02 · Bank reviewer', heading: 'Review the request', status: 'In review', action: 'Approve', next: 'issued' },
  issued: { label: '03 · Customer', heading: 'Statement ready', status: 'Approved', action: 'Start over', next: 'draft' },
} as const;
type Phase = keyof typeof enPages;
const ruPages = {
  draft: { label: '01 · Клиент', heading: 'Выберите период', status: 'Черновик', action: 'Отправить запрос', next: 'review' },
  review: { label: '02 · Сотрудник банка', heading: 'Проверьте запрос', status: 'На проверке', action: 'Одобрить', next: 'issued' },
  issued: { label: '03 · Клиент', heading: 'Выписка готова', status: 'Готова', action: 'Начать заново', next: 'draft' },
} as const satisfies { [P in Phase]: Record<'label' | 'heading' | 'status' | 'action', string> & { next: typeof enPages[P]['next'] } };

// Fictional activity for the same sample account over three nested periods.
const periods = [
  { days: 30, transactions: 14 },
  { days: 90, transactions: 39 },
  { days: 180, transactions: 78 },
] as const;
type Period = (typeof periods)[number];

type Selection = { phase: Phase; period: Period };
const initial: Selection = { phase: 'draft', period: periods[0] };

function Statement({ previous, current }: { previous: Selection; current: Selection }) {
  const { locale, t } = useLocale();
  const pages = locale === 'ru' ? ruPages : enPages;
  const { phase, period } = current;
  return (
    <div className="sample-desk__scene" aria-hidden="true">
      <div className="statement" data-phase={phase} data-days={period.days} data-transactions={period.transactions}>
        <div className="statement__paper" />
        <div className="statement__paper" />
        <div className="statement__paper">
          <span className="desk-caption">{t('Sample account ·· 0412', 'Демосчёт ·· 0412')}</span>
          <div className="statement__summary">
            <strong><span className="statement__days">{glitchText(previous.period.days, period.days)}</span> {t('days', 'дней')}</strong>
            <span>{glitchText(previous.period.transactions, period.transactions)} {t('transactions', 'операций')}</span>
          </div>
          <span className="desk-caption statement__status">
            <span>{glitchText(pages[previous.phase].status, pages[phase].status)}</span>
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
  const [{ previous, current }, setSelection] = useState({ previous: initial, current: initial });
  const { locale, t } = useLocale();
  const pages = locale === 'ru' ? ruPages : enPages;
  const { phase, period } = current;
  const select = (next: Selection) => setSelection({ previous: current, current: next });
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
      <Statement previous={previous} current={current} />
      <div className="sample-desk__copy">
        <span className="sr-only" role="status" aria-atomic="true">{page.label}. {page.heading}. {t('Sample account.', 'Демосчёт.')} {period.days} {t('days', 'дней')}, {period.transactions} {t('transactions', 'операций')}. {page.status}.</span>
        <div className="sample-desk__steps">
          {(Object.keys(pages) as Phase[]).map(step => (
            <div key={step} aria-hidden={phase !== step} inert={phase !== step}>
              <span className="sample-desk__label">{pages[step].label}</span>
              <p className="sample-desk__title">{pages[step].heading}</p>
              {step === 'draft' ? (
                <div className="sample-desk__choice" role="group" aria-label={t('Statement period', 'Период выписки')}>
                  {periods.map(option => (
                    <button key={option.days} type="button" ref={period === option ? selectedButton : undefined}
                      aria-pressed={period === option} onClick={() => {
                        if (period === option) return;
                        playSound('select');
                        select({ phase, period: option });
                      }}>{option.days} {t('days', 'дней')}</button>
                  ))}
                </div>
              ) : <p className="sample-desk__note">
                {step === 'review'
                  ? t(`The last ${period.days} days include ${period.transactions} transactions. Approve to send the statement back.`,
                    `За ${period.days} дней: ${period.transactions} операций. Одобрите запрос, чтобы отправить клиенту выписку.`)
                  : t(`Your order history now shows the approved ${period.days}-day statement with ${period.transactions} transactions.`,
                    `В истории запросов появилась выписка за ${period.days} дней. Операций: ${period.transactions}.`)}
              </p>}
            </div>
          ))}
        </div>
        <div className="sample-desk__actions">
          <button type="button" onClick={() => {
            playSound(page.next === 'issued' ? 'complete' : 'select');
            select(phase === 'issued' ? initial : { phase: page.next, period });
          }}>
            <span key={phase}>{page.action}</span>
          </button>
          <button type="button" inert={phase !== 'review'} onClick={() => {
            editing.current = true;
            playSound('select');
            select({ phase: 'draft', period });
          }}>{t('Edit period', 'Изменить период')}</button>
        </div>
      </div>
    </div>
  );
}
