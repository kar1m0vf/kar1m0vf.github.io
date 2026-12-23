import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PriceObservatoryConfig, TrackerHandoffState, TrackerSignalResult } from '../types';
import { useLocale } from '../i18n';
import { useSound } from '../audio/SoundProvider';
import { ArrowRightIcon, DisclosureIcon, TelegramIcon } from './Icons';
import { formatLira, PriceHistoryChart } from './PriceHistoryChart';

interface PriceObservatoryProps {
  config: PriceObservatoryConfig;
  handoffStatus: TrackerHandoffState['status'];
  onHandoffReset: () => void;
  onHandoffResolved: (result: TrackerSignalResult) => void;
}

const englishSteps = [
  { label: 'Read price', title: 'Reading the product price.' },
  { label: 'Compare', title: 'Comparing with your target.' },
  { label: 'Quiet hours', title: 'Checking quiet hours.' },
  { label: 'Alert', title: 'Preparing your alert.' },
] as const;
const russianSteps = [
  { label: 'Цена', title: 'Считываем цену товара.' },
  { label: 'Порог', title: 'Сравниваем с вашей целью.' },
  { label: 'Тихие часы', title: 'Проверяем тихие часы.' },
  { label: 'Сигнал', title: 'Готовим уведомление.' },
] as const;
const spokenStatusRu = { pending: 'ожидает', active: 'в процессе', done: 'готово', held: 'остановлено' } as const;
type CompletedCheck = TrackerSignalResult & { targetPrice: number };

export function PriceObservatory({
  config,
  handoffStatus,
  onHandoffReset,
  onHandoffResolved,
}: PriceObservatoryProps) {
  const { locale, t } = useLocale();
  const formatPrice = (value: number) => formatLira(value, locale);
  const checkSteps = locale === 'ru' ? russianSteps : englishSteps;
  const { playSound } = useSound();
  const reduceMotion = useReducedMotion();
  const [currentPrice, setCurrentPrice] = useState(config.simulation.currentPrice);
  const [targetPrice, setTargetPrice] = useState(config.simulation.targetPrice);
  const [quietHours, setQuietHours] = useState(true);
  const [position, setPosition] = useState(-1);
  const [selectedGate, setSelectedGate] = useState(0);
  const [running, setRunning] = useState(false);
  const [completedCheck, setCompletedCheck] = useState<CompletedCheck | null>(null);
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const showDetails = useCallback(() => {
    const panel = detailsRef.current;
    const toggle = toggleRef.current;
    if (!expanded || !panel || !toggle) return;
    const { top, bottom } = toggle.getBoundingClientRect();
    // Follow the disclosure only while the visitor is still at the trigger.
    if (top < 0 || bottom > innerHeight + 1 || panel.getBoundingClientRect().bottom <= innerHeight - 20) return;
    panel.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'instant' : 'smooth' });
  }, [expanded, reduceMotion]);
  useLayoutEffect(() => { if (reduceMotion) showDetails(); }, [reduceMotion, showDetails]);
  const rangeStyle = (value: number): CSSProperties & { '--range-progress': string } => ({
    '--range-progress': `${(value - config.simulation.min) / (config.simulation.max - config.simulation.min) * 100}%`,
  });

  const targetMatched = currentPrice <= targetPrice;
  const stopPosition = targetMatched ? (quietHours ? 2 : 3) : 1;
  const outcomeKey: TrackerSignalResult['outcome'] = !targetMatched
    ? 'memory'
    : quietHours
      ? 'held'
      : 'released';

  const reportSignal = useCallback(() => {
    const result = { currentPrice, outcome: outcomeKey };
    setCompletedCheck({ ...result, targetPrice });
    onHandoffResolved(result);
    playSound('complete');
  }, [currentPrice, targetPrice, onHandoffResolved, outcomeKey, playSound]);

  useEffect(() => {
    if (!running) return;

    if (position >= stopPosition) {
      const finishTimer = window.setTimeout(() => {
        setRunning(false);
        reportSignal();
      }, 520);
      return () => window.clearTimeout(finishTimer);
    }

    const nextTimer = window.setTimeout(() => {
      const nextPosition = position + 1;
      setPosition(nextPosition);
      setSelectedGate(Math.min(Math.max(nextPosition, 0), 2));
    }, 620);

    return () => window.clearTimeout(nextTimer);
  }, [position, reportSignal, running, stopPosition]);

  const checkStatus = running ? 'checking' : completedCheck ? 'complete' : 'idle';
  const stepIndex = Math.max(0, Math.min(position, checkSteps.length - 1));
  const preview = running
    ? {
        key: `checking-${stepIndex}`,
        title: (checkSteps[stepIndex] ?? checkSteps[0]).title,
        reason: [
          t('Getting the current price for this check.', 'Считываем текущую цену.'),
          t(`${formatPrice(currentPrice)} against your ${formatPrice(targetPrice)} target.`, `Цена: ${formatPrice(currentPrice)}. Ваша цель: ${formatPrice(targetPrice)}.`),
          t(`${config.simulation.time} · Quiet hours are ${quietHours ? 'on' : 'off'}.`, `${config.simulation.time} · Тихие часы ${quietHours ? 'включены' : 'выключены'}.`),
          t('The price matches and notifications are allowed.', 'Цена подходит, отправка уведомлений разрешена.'),
        ][stepIndex] ?? t('Checking your price and alert rules.', 'Проверяем цену и настройки уведомлений.'),
      }
    : completedCheck
      ? completedCheck.outcome === 'memory'
        ? {
            key: 'memory',
            title: t('Not at your target yet.', 'Цена пока выше цели.'),
            reason: t(`${formatPrice(completedCheck.currentPrice)} is above your ${formatPrice(completedCheck.targetPrice)} target.`, `${formatPrice(completedCheck.currentPrice)} выше вашей цели в ${formatPrice(completedCheck.targetPrice)}.`),
          }
        : completedCheck.outcome === 'held'
          ? { key: 'held', title: t('Quiet hours are on.', 'Сейчас тихие часы.'), reason: t('The price matches, but this check would not send an alert. Quiet hours end at 07:00.', 'Цена подходит, но в тихие часы бот не прислал бы уведомление. Тихие часы закончатся в 07:00.') }
          : { key: 'released', title: t('Your price is here.', 'Цена достигла цели.'), reason: t('The price matches. You would receive an alert in Telegram.', 'Цена подходит. Бот отправил бы вам уведомление в Telegram.') }
      : { key: 'idle', title: t('Waiting for your check.', 'Готово к проверке.'), reason: t('Change either price to test the alert.', 'Измените текущую цену или цель и запустите проверку.') };

  const checkStepStatus = (index: number) => {
    if (checkStatus === 'idle' || index > stepIndex) return 'pending';
    if (index < stepIndex) return 'done';
    if (running) return 'active';
    return completedCheck?.outcome === 'released' ? 'done' : 'held';
  };

  const runSignal = () => {
    if (running || handoffStatus === 'pending') return;
    playSound('signal');
    onHandoffReset();
    setCompletedCheck(null);
    setPosition(0);
    setSelectedGate(0);
    setRunning(true);
  };

  const resetSignal = () => {
    onHandoffReset();
    setRunning(false);
    setCompletedCheck(null);
    setPosition(-1);
  };

  const chooseGate = (index: number) => {
    if (index !== selectedGate) playSound('select');
    setSelectedGate(index);
  };

  const gateStatus = (index: number) => {
    if (position < index) return 'pending';
    if (index === 1 && position === 1 && !targetMatched && !running) return 'blocked';
    if (index === 2 && position === 2 && targetMatched && quietHours && !running) return 'blocked';
    if (position === index && running) return 'active';
    return 'passed';
  };

  return (
    <div className={`signal-world${running ? ' is-running' : ''}`} data-handoff={handoffStatus}
      data-match={targetMatched} data-quiet={quietHours}
      data-outcome={completedCheck?.outcome ?? checkStatus} data-check-status={checkStatus} data-signal-position={position}>
      <div className="signal-world__constellation">
        <PriceHistoryChart currentPrice={currentPrice} targetPrice={targetPrice}
          previousPrice={config.simulation.previousPrice} min={config.simulation.min} max={config.simulation.max} />
        <label className="signal-world__price-control">
          <span>{t('Current price', 'Текущая цена')}</span>
          <span className="signal-world__amount">{formatPrice(currentPrice)}</span>
          <span className="signal-world__range" style={rangeStyle(currentPrice)}>
            <input aria-label={t('Illustrative current price', 'Текущая цена в примере')} aria-valuetext={formatPrice(currentPrice)} disabled={running}
              max={config.simulation.max} min={config.simulation.min} step={config.simulation.step}
              type="range" value={currentPrice} onChange={(event) => {
                setCurrentPrice(Number(event.currentTarget.value)); resetSignal(); setSelectedGate(1);
              }} />
          </span>
        </label>
        <label className="signal-world__target price-target-control">
          <span>{t('Your target', 'Ваша цель')}</span>
          <span className="signal-world__amount">{formatPrice(targetPrice)}</span>
          <span className="signal-world__range" style={rangeStyle(targetPrice)}>
            <input aria-label={t('Your target price', 'Ваша целевая цена')} aria-valuetext={formatPrice(targetPrice)} disabled={running} max={config.simulation.max}
              min={config.simulation.min} step={config.simulation.step} type="range" value={targetPrice}
              onChange={(event) => { setTargetPrice(Number(event.currentTarget.value)); resetSignal(); setSelectedGate(1); }} />
          </span>
        </label>
        <button aria-pressed={quietHours} className="signal-world__quiet" disabled={running} type="button"
          onClick={() => { playSound('select'); setQuietHours((enabled) => !enabled); resetSignal(); setSelectedGate(2); }}>
          <span>{t('Quiet hours', 'Тихие часы')}</span>
          <strong key={String(quietHours)}>{quietHours ? t('23:00—07:00 · ON', '23:00—07:00 · ВКЛ') : t('OFF', 'ВЫКЛ')}</strong>
          <i aria-hidden="true" />
        </button>
        <div className="signal-world__launch">
          <button className="signal-world__run" disabled={running || handoffStatus === 'pending'} onClick={runSignal} type="button">
            <span key={checkStatus}>{running ? t('Checking…', 'Проверяем…') : completedCheck ? t('Check again', 'Проверить ещё раз') : t('Check price', 'Проверить цену')}</span>
            <ArrowRightIcon />
          </button>
        </div>
        <div className="signal-world__delivery">
          <div className="signal-world__outcome">
            <ol className="signal-world__check-steps" aria-label={t('Price check progress', 'Ход проверки цены')}>
              {checkSteps.map((step, index) => <li key={index} data-status={checkStepStatus(index)}
                aria-current={running && index === stepIndex ? 'step' : undefined}
                aria-label={`${step.label}: ${locale === 'ru' ? spokenStatusRu[checkStepStatus(index)] : checkStepStatus(index)}`}><span>{step.label}</span></li>)}
            </ol>
            <div className="signal-world__check-copy" role="status" aria-atomic="true">
              <motion.div animate={{ opacity: 1, y: 0 }} initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                key={preview.key} transition={{ duration: reduceMotion ? 0 : .28, ease: [.22, 1, .36, 1] }}>
                <strong>{preview.title}</strong>
                <p>{preview.reason}</p>
              </motion.div>
            </div>
            <span className="price-notice-label"><TelegramIcon />{t('Telegram preview · no real message is sent', 'Пример для Telegram · сообщения не отправляются')}</span>
          </div>
        </div>
      </div>
      <div className="signal-world__details" ref={detailsRef} onKeyDown={event => {
        if (event.key !== 'Escape' || !expanded) return;
        event.stopPropagation();
        event.preventDefault();
        toggleRef.current?.focus({ preventScroll: true });
        setExpanded(false);
      }}>
        <button type="button" className="signal-world__toggle" ref={toggleRef}
          aria-expanded={expanded} aria-controls={detailsId}
          onClick={() => { playSound(expanded ? 'toggle-off' : 'toggle-on'); setExpanded(!expanded); }}>
          <span>{t('Demo readout', 'Подробности')}</span><strong>{t('Follow this price check', 'Как прошла проверка')}</strong><DisclosureIcon />
        </button>
        <div className="signal-world__reveal" id={detailsId} inert={!expanded}
          onTransitionEnd={event => {
            if (event.target === event.currentTarget && event.propertyName === 'grid-template-rows') showDetails();
          }}>
          <div className="signal-world__notes">
            <ol aria-label={t('Price signal decisions', 'Этапы проверки цены')} className="signal-world__stations">
              {config.gates.map((gate, index) => (
                <li className={selectedGate === index ? 'is-selected' : ''} data-status={gateStatus(index)} key={gate.id}>
                  <button aria-pressed={selectedGate === index} disabled={running} onClick={() => chooseGate(index)} type="button">
                    <span>{String(index + 1).padStart(2, '0')}</span><strong>{gate.label}</strong>
                  </button>
                  <p>{gate.detail}</p>
                  <em>{gate.id === 'memory' ? formatPrice(currentPrice) : gate.id === 'rule'
                    ? `${formatPrice(currentPrice)} ${targetMatched ? '≤' : '>'} ${formatPrice(targetPrice)}`
                    : `${config.simulation.time} · ${quietHours ? t('muted', 'без звука') : t('open', 'разрешено')}`}</em>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
