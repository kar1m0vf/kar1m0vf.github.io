import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import type {
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import { useSound } from '../../audio/SoundProvider';
import { useLocale } from '../../i18n';
import { controlKey, resultScore, runAnnouncement, runTime, type RunNotice } from './copy';
import { controlOverlayEvent, isSceneRenderingSuspended } from '../../utils/controlOverlay';
import { PauseIcon, PlayIcon, RestartIcon, SteerIcon } from '../Icons';
import { loadMiniBlasterAssets } from './assets';
import {
  createGameState,
  createInputState,
  getHudSnapshot,
  resetInputState,
  stepGame,
} from './engine';
import { renderGame } from './renderer';
import {
  MINI_BLASTER_DURATION_MS,
  MINI_BLASTER_MAX_HULL,
  MINI_BLASTER_MAX_SCORE,
  MINI_BLASTER_BEST_KEY,
} from './types';
import type {
  GamePhase,
  GameViewport,
  MiniBlasterAssets,
} from './types';
import './MiniBlaster.css';

export interface MiniBlasterProps {
  inboundSignal?: string | null;
}

const fixedStepMs = 1_000 / 60;
const hudIntervalMs = 100;
const movementKeys = new Set(['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 's', 'w']);

const formatScore = (score: number) => String(score).padStart(5, '0');

function PhaseOverlay({ phase, children }: { phase: GamePhase; children: ReactNode }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  const isResult = phase === 'complete' || phase === 'failed';
  return (
    <motion.div className="mini-blaster__overlay" data-overlay={phase} inert={!present}
      initial={reduced ? false : { opacity: 0, y: isResult ? 0 : 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced || phase !== 'ready' ? { opacity: 0 } : { opacity: 0, y: -12 }}
      transition={reduced ? { duration: 0 } : isResult && present
        ? { duration: phase === 'failed' ? .56 : .44, ease: [.34, .02, .34, 1] }
        : { duration: present ? .26 : .16, ease: [.22, 1, .36, 1] }}>
      {children}
    </motion.div>
  );
}

export default function MiniBlaster({ inboundSignal = null }: MiniBlasterProps) {
  const { playSound } = useSound();
  const { locale, t } = useLocale();
  const reducedEffects = Boolean(useReducedMotion());
  const headingId = useId();
  const instructionsId = useId();
  const rootRef = useRef<HTMLElement | null>(null);
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const assetsRef = useRef<MiniBlasterAssets | null>(null);
  const gameRef = useRef(createGameState());
  const inputRef = useRef(createInputState());
  const viewportRef = useRef<GameViewport>({ dpr: 1, height: 0, width: 0 });
  const frameCallbackRef = useRef<(time: number) => void>(() => undefined);
  const frameRequestRef = useRef<number | null>(null);
  const lastFrameAtRef = useRef(0);
  const accumulatorRef = useRef(0);
  const lastHudAtRef = useRef(0);
  const phaseRef = useRef<GamePhase>('ready');
  const reducedEffectsRef = useRef(reducedEffects);
  const isInViewRef = useRef(true);
  const loadControllerRef = useRef<AbortController | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const pressedKeysRef = useRef(new Set<string>());
  const lastHullRef = useRef(MINI_BLASTER_MAX_HULL);
  const [bestScore, setBestScore] = useState(() => {
    try {
      const saved = localStorage.getItem(MINI_BLASTER_BEST_KEY);
      if (saved !== null) {
        const score = Number(saved);
        return Number.isSafeInteger(score) && score >= 0 && score <= MINI_BLASTER_MAX_SCORE ? score : 0;
      }
      // The old maximum proves a perfect run. Partial old scores cannot be
      // converted exactly because hit and kill rewards changed independently.
      return Number(localStorage.getItem('portfolio:blaster-best:v1')) === 2630 ? MINI_BLASTER_MAX_SCORE : 0;
    } catch { return 0; }
  });
  const bestScoreRef = useRef(bestScore);
  const [phase, setPhase] = useState<GamePhase>('ready');
  const [hud, setHud] = useState(() => getHudSnapshot(gameRef.current));
  const [announcement, setAnnouncement] = useState<RunNotice>('ready');
  const [loadError, setLoadError] = useState('');
  reducedEffectsRef.current = reducedEffects;

  // Reuse the loader's sprite promise. Play can start synchronously on a
  // successful preload and retry the download if the connection failed.
  useEffect(() => {
    let cancelled = false;
    void loadMiniBlasterAssets().then(assets => {
      if (!cancelled) assetsRef.current = assets;
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  const setGamePhase = useCallback((nextPhase: GamePhase) => {
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
  }, []);

  const stopLoop = useCallback(() => {
    if (frameRequestRef.current !== null) {
      window.cancelAnimationFrame(frameRequestRef.current);
      frameRequestRef.current = null;
    }
    lastFrameAtRef.current = 0;
    accumulatorRef.current = 0;
  }, []);

  const clearInput = useCallback(() => {
    pressedKeysRef.current.clear();
    activePointerRef.current = null;
    resetInputState(inputRef.current);
  }, []);

  frameCallbackRef.current = (time: number) => {
    frameRequestRef.current = null;
    if (phaseRef.current !== 'running') return;

    const canvas = canvasRef.current;
    const assets = assetsRef.current;
    if (!canvas || !assets) return;

    const previousTime = lastFrameAtRef.current || time;
    const deltaMs = Math.min(50, Math.max(0, time - previousTime));
    lastFrameAtRef.current = time;
    accumulatorRef.current += deltaMs;

    let result = gameRef.current.result;
    let steps = 0;
    while (accumulatorRef.current >= fixedStepMs && steps < 4 && !result) {
      result = stepGame(gameRef.current, inputRef.current, fixedStepMs);
      accumulatorRef.current -= fixedStepMs;
      steps += 1;
    }

    renderGame(canvas, viewportRef.current, gameRef.current, assets, {
      reducedEffects: reducedEffectsRef.current,
    });

    if (time - lastHudAtRef.current >= hudIntervalMs || result) {
      lastHudAtRef.current = time;
      const nextHud = getHudSnapshot(gameRef.current);
      if (nextHud.hull < lastHullRef.current && result !== 'failed') playSound('hit');
      lastHullRef.current = nextHud.hull;
      setHud(nextHud);
    }

    if (result) {
      if (gameRef.current.score > bestScoreRef.current) {
        bestScoreRef.current = gameRef.current.score;
        setBestScore(gameRef.current.score);
        try { localStorage.setItem(MINI_BLASTER_BEST_KEY, String(gameRef.current.score)); } catch { /* Keep the best score for this visit. */ }
      }
      clearInput();
      setGamePhase(result);
      playSound(result === 'complete' ? 'complete' : 'hit');
      setAnnouncement(result);
      return;
    }

    frameRequestRef.current = window.requestAnimationFrame(frameCallbackRef.current);
  };

  const beginLoop = useCallback(() => {
    stopLoop();
    lastHudAtRef.current = 0;
    frameRequestRef.current = window.requestAnimationFrame(frameCallbackRef.current);
  }, [stopLoop]);

  const launchRun = useCallback(() => {
    if (!assetsRef.current) return;
    clearInput();
    gameRef.current = createGameState();
    lastHullRef.current = MINI_BLASTER_MAX_HULL;
    setHud(getHudSnapshot(gameRef.current));
    setLoadError('');
    const shouldHold = document.hidden || !isInViewRef.current;
    setGamePhase(shouldHold ? 'paused' : 'running');
    setAnnouncement(shouldHold ? 'loadedPaused' : 'launched');

    const canvas = canvasRef.current;
    const assets = assetsRef.current;
    if (canvas && assets) {
      renderGame(canvas, viewportRef.current, gameRef.current, assets, {
        reducedEffects: reducedEffectsRef.current,
      });
    }

    if (!shouldHold) {
      playSound('launch');
      beginLoop();
      window.requestAnimationFrame(() => arenaRef.current?.focus({ preventScroll: true }));
    }
  }, [beginLoop, clearInput, playSound, setGamePhase]);

  const startRun = useCallback(async () => {
    if (phaseRef.current === 'loading') return;
    if (assetsRef.current) {
      launchRun();
      return;
    }
    playSound('select');

    loadControllerRef.current?.abort();
    const controller = new AbortController();
    loadControllerRef.current = controller;
    setLoadError('');
    setGamePhase('loading');
    setAnnouncement('loading');

    try {
      const assets = await loadMiniBlasterAssets(controller.signal);
      if (controller.signal.aborted) return;
      assetsRef.current = assets;
      loadControllerRef.current = null;
      launchRun();
    } catch (error) {
      if (controller.signal.aborted) return;
      loadControllerRef.current = null;
      setLoadError(error instanceof Error ? error.message : 'The game assets could not be loaded.');
      setGamePhase('error');
      setAnnouncement('error');
    }
  }, [launchRun, playSound, setGamePhase]);

  const pauseRun = useCallback((message: RunNotice = 'paused') => {
    if (phaseRef.current !== 'running') return;
    stopLoop();
    clearInput();
    setGamePhase('paused');
    setAnnouncement(message);
  }, [clearInput, setGamePhase, stopLoop]);

  const resumeRun = useCallback(() => {
    if (phaseRef.current !== 'paused' || !assetsRef.current) return;
    clearInput();
    setGamePhase('running');
    playSound('select');
    setAnnouncement('resumed');
    beginLoop();
    arenaRef.current?.focus({ preventScroll: true });
  }, [beginLoop, clearInput, playSound, setGamePhase]);

  const restartRun = useCallback(() => {
    if (phaseRef.current === 'loading') return;
    if (assetsRef.current) launchRun();
    else void startRun();
  }, [launchRun, startRun]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'running') {
      playSound('pause');
      pauseRun();
    }
    else if (phaseRef.current === 'paused') resumeRun();
  }, [pauseRun, playSound, resumeRun]);

  useEffect(() => {
    const pauseForControls = () => {
      if (isSceneRenderingSuspended()) pauseRun('menu');
    };
    pauseForControls();
    window.addEventListener(controlOverlayEvent, pauseForControls);
    return () => window.removeEventListener(controlOverlayEvent, pauseForControls);
  }, [pauseRun, phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pixelWidth = Math.max(1, Math.round(bounds.width * dpr));
      const pixelHeight = Math.max(1, Math.round(bounds.height * dpr));
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      viewportRef.current = { dpr, height: bounds.height, width: bounds.width };

      const assets = assetsRef.current;
      if (assets && phaseRef.current !== 'ready') {
        renderGame(canvas, viewportRef.current, gameRef.current, assets, {
          reducedEffects: reducedEffectsRef.current,
        });
      }
    };

    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
    resizeCanvas();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const pauseForVisibility = () => {
      if (document.hidden) pauseRun('hidden');
    };
    const pauseForBlur = () => pauseRun('blur');
    document.addEventListener('visibilitychange', pauseForVisibility);
    window.addEventListener('blur', pauseForBlur);
    return () => {
      document.removeEventListener('visibilitychange', pauseForVisibility);
      window.removeEventListener('blur', pauseForBlur);
    };
  }, [pauseRun]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      isInViewRef.current = entry.isIntersecting && entry.intersectionRatio >= 0.14;
      if (!isInViewRef.current) {
        pauseRun('outside');
      }
    }, { threshold: [0, 0.14, 0.4] });
    observer.observe(root);
    return () => observer.disconnect();
  }, [pauseRun]);

  useEffect(() => () => {
    stopLoop();
    loadControllerRef.current?.abort();
    clearInput();
  }, [clearInput, stopLoop]);

  const setPointerTarget = (event: ReactPointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    inputRef.current.targetX = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    inputRef.current.targetY = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'running') return;
    if (event.target instanceof Element && event.target.closest('button')) return;
    activePointerRef.current = event.pointerId;
    inputRef.current.pointerActive = true;
    setPointerTarget(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== 'running' || activePointerRef.current !== event.pointerId) return;
    setPointerTarget(event);
  };

  const releasePointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId) return;
    activePointerRef.current = null;
    inputRef.current.pointerActive = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const updateKeyboardInput = () => {
    const keys = pressedKeysRef.current;
    inputRef.current.left = keys.has('arrowleft') || keys.has('a');
    inputRef.current.right = keys.has('arrowright') || keys.has('d');
    inputRef.current.up = keys.has('arrowup') || keys.has('w');
    inputRef.current.down = keys.has('arrowdown') || keys.has('s');
    inputRef.current.pointerActive = false;
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const key = controlKey(event.key, event.code);
    if ((key === 'p' || key === 'escape') && !event.repeat) {
      event.preventDefault();
      togglePause();
      return;
    }
    if (key === 'r' && !event.repeat) {
      event.preventDefault();
      restartRun();
      return;
    }
    if (phaseRef.current !== 'running' || !movementKeys.has(key)) return;
    event.preventDefault();
    pressedKeysRef.current.add(key);
    updateKeyboardInput();
  };

  const handleKeyUp = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const key = controlKey(event.key, event.code);
    if (!movementKeys.has(key)) return;
    event.preventDefault();
    pressedKeysRef.current.delete(key);
    updateKeyboardInput();
  };

  const handleArenaBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
    pressedKeysRef.current.clear();
    updateKeyboardInput();
  };

  const showInbound = Boolean(inboundSignal && (phase === 'ready' || phase === 'loading'));
  const inFlight = phase === 'running' || phase === 'paused';

  return (
    <section
      aria-labelledby={headingId}
      className="mini-blaster"
      data-phase={phase}
      data-wave={hud.wave} data-hull={hud.hull}
      data-reduced-effects={reducedEffects || undefined}
      ref={rootRef}
    >
      <header className="mini-blaster__heading">
        <div>
          <span>{t('Play right here', 'Играть здесь')}</span>
          <h3 id={headingId}>Blaster <i>/</i> {t('Micro run', 'Мини-вылет')}</h3>
        </div>
      </header>

      {showInbound ? (
        <p className="mini-blaster__inbound">
          <span>{t('Your last price check', 'Последняя проверка цены')}</span>
          <strong>{inboundSignal}</strong>
        </p>
      ) : null}

      <div aria-label={t('Micro run status', 'Показатели полёта')} className="mini-blaster__hud">
        <div className="mini-blaster__metric">
          <span>{t('Score', 'Счёт')}</span>
          <strong>{formatScore(hud.score)}</strong>
        </div>
        <div className="mini-blaster__metric mini-blaster__metric--best"><span>{t('Best', 'Рекорд')}</span><strong>{formatScore(bestScore)}</strong></div>
        <div className="mini-blaster__metric mini-blaster__metric--hull">
          <span>{t('Hull', 'Корпус')}</span>
          <strong aria-label={t(`${hud.hull} of ${MINI_BLASTER_MAX_HULL} hull points`, `Прочность корпуса: ${hud.hull} из ${MINI_BLASTER_MAX_HULL}`)}>{hud.hull}</strong>
          <i aria-hidden="true" className="mini-blaster__lives">
            {Array.from({ length: MINI_BLASTER_MAX_HULL }, (_, index) => (
              <b className={index < hud.hull ? 'is-live' : ''} key={index} />
            ))}
          </i>
        </div>
        <div className="mini-blaster__metric mini-blaster__metric--timer">
          <span>{t('Time', 'Время')}</span>
          <strong>{runTime(hud.timeLeftMs, locale)}</strong>
        </div>
        <div className="mini-blaster__metric mini-blaster__wave">
          <span>{t('Wave', 'Волна')}</span>
          <strong>{hud.wave === 'BOSS' ? t('BOSS', 'БОСС') : hud.wave.replace('WAVE ', '')}</strong>
        </div>
        <div className="mini-blaster__timeline" aria-hidden="true">
          <i style={{ transform: `scaleX(${1 - hud.timeLeftMs / MINI_BLASTER_DURATION_MS})` }} />
        </div>
      </div>

      <div
        aria-describedby={instructionsId}
        aria-label={t('Mini Blaster play area', 'Игровое поле Blaster')}
        className="mini-blaster__arena"
        onBlur={handleArenaBlur}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onPointerCancel={releasePointer}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={releasePointer}
        ref={arenaRef}
        role="group"
        tabIndex={0}
      >
        <canvas aria-hidden="true" className="mini-blaster__canvas" ref={canvasRef} />
        <AnimatePresence initial={false}>
          {phase === 'ready' && <motion.div aria-hidden="true" className="mini-blaster__attract"
            exit={reducedEffects ? { opacity: 0 } : { y: '-101%' }}
            transition={{ duration: reducedEffects ? 0 : .43, ease: [.42, 0, .19, 1] }}>
            <svg viewBox="0 0 600 300" preserveAspectRatio="xMidYMin slice" fill="none">
              <g stroke="currentColor">
                <circle cx="300" cy="88" r="55" strokeDasharray="2 6.64" />
                <circle cx="300" cy="88" r="83" opacity=".38" />
                <circle cx="300" cy="88" r="153" opacity=".3" />
                <path d="M-10 187Q110 155 240 72T610 43" opacity=".7"/>
                <path d="M-10 46C156 56 178 177 300 164S430 39 610 3" opacity=".54"/>
                <path d="M-10 224Q110 126 300 88T610 115" strokeDasharray="3 5" />
                <path d="M173 64h8m-4-4v8M420 119h8m-4-4v8M103 104h8m-4-4v8M485 63h8m-4-4v8"/>
              </g>
              <g fill="#dedede">
                <circle cx="230" cy="78" r="2.75" />
                <circle cx="410" cy="75.5" r="2" />
                <circle cx="181" cy="132" r="2" />
              </g>
            </svg>
            <img alt="" src="/media/blaster/mini/player.webp" />
          </motion.div>}
        </AnimatePresence>
        {phase === 'failed' && !reducedEffects && (
          <div aria-hidden="true" className="mini-blaster__loss-layer">
            <div
              className="mini-blaster__loss"
              style={{
                '--loss-x': `${gameRef.current.player.x * 100}%`,
                '--loss-y': `${gameRef.current.player.y * 100}%`,
              } as CSSProperties}
            >
              <img alt="" src="/media/blaster/mini/player.webp" />
            </div>
          </div>
        )}
        <AnimatePresence initial={false}>
          {phase !== 'running' && <PhaseOverlay key={phase} phase={phase}>
            {phase === 'ready' ? (
              <>
                <strong>{t('Two waves. One boss.', 'Две волны. Один босс.')}</strong>
                <button onClick={() => void startRun()} type="button">
                  <PlayIcon /> {t('Play 15 seconds', 'Играть 15 секунд')}
                </button>
              </>
            ) : null}
            {phase === 'loading' ? (
              <>
                <span className="mini-blaster__loading" />
                <strong>{t('Loading the game', 'Загрузка игры')}</strong>
                <p>{t('Getting the ship ready.', 'Готовим корабль к вылету.')}</p>
              </>
            ) : null}
            {phase === 'paused' ? (
              <>
                <strong>{t('Paused.', 'Пауза.')}</strong>
                <button onClick={resumeRun} type="button">{t('Resume', 'Продолжить')}</button>
              </>
            ) : null}
            {phase === 'complete' ? (
              <>
                <span>{t('Run complete', 'Полёт завершён')}</span>
                <strong>{resultScore(hud.score, locale)}</strong>
                <p>{hud.score === MINI_BLASTER_MAX_SCORE ? t('Perfect run. Every target, every point.', 'Идеальный вылет. Ни одной цели не упущено.') : t('Nicely done. Think you can beat that?', 'Хороший вылет. Побьёшь свой рекорд?')}</p>
                <button onClick={restartRun} type="button">{t('Run again', 'Ещё раз')}</button>
              </>
            ) : null}
            {phase === 'failed' ? (
              <>
                <span>{t('Ship down', 'Корабль потерян')}</span>
                <strong>{resultScore(hud.score, locale)}</strong>
                <button onClick={restartRun} type="button">{t('Retry', 'Ещё раз')}</button>
              </>
            ) : null}
            {phase === 'error' ? (
              <>
                <span>{t('Couldn’t load the game', 'Не удалось загрузить игру')}</span>
                <strong>{t('Let’s try that again.', 'Попробуем ещё раз.')}</strong>
                <p>{t(loadError, 'Не удалось загрузить графику игры. Проверь соединение и повтори попытку.')}</p>
                <button onClick={() => void startRun()} type="button">{t('Try again', 'Повторить')}</button>
              </>
            ) : null}
          </PhaseOverlay>}
        </AnimatePresence>
      </div>

      <p className="mini-blaster__instructions" id={instructionsId}>
        <SteerIcon />
        {t('Drag to steer', 'Веди корабль пальцем или мышью')} <i>·</i> {t('WASD or arrows', 'WASD или стрелки')} <i>·</i> {t('Auto-fire enabled', 'Стрельба автоматическая')}
      </p>

      <div className="mini-blaster__controls">
        {inFlight || phase === 'complete' || phase === 'failed' ? (
          <>
            {inFlight && (
              <button
                aria-label={phase === 'paused' ? t('Resume Mini Blaster', 'Продолжить игру в Blaster') : t('Pause Mini Blaster', 'Поставить Blaster на паузу')}
                className="mini-blaster__pause"
                onClick={togglePause}
                type="button"
              >
                {phase === 'paused' ? <PlayIcon /> : <PauseIcon />}
              </button>
            )}
            <button aria-label={t('Restart', 'Начать заново')} onClick={restartRun} type="button">
              <RestartIcon />
            </button>
          </>
        ) : (
          <span className="mini-blaster__caption">{t('Original game', 'Оригинальная игра')}</span>
        )}
      </div>

      <footer className="mini-blaster__footer">
        <span>{t('A short browser game inspired by my original Blaster. Perfect run: 50,000.', 'Браузерная мини-игра по мотивам моего Blaster. Максимальный счёт: 50 000.')}</span>
        {reducedEffects ? <strong>{t('Reduced visual effects', 'Эффекты упрощены')}</strong> : null}
      </footer>

      <p aria-live="polite" className="mini-blaster__sr" role="status">{runAnnouncement(announcement, hud.score, locale)}</p>
    </section>
  );
}
