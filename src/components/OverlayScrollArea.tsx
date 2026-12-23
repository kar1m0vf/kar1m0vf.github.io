import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import './OverlayScrollArea.css';
import { useLocale } from '../i18n';
import { ArrowDownIcon } from './Icons';
import { clampScroll, keyScrollTarget, scrollbarMetrics, scrollbarProgress, thumbScroll, trackPageTarget, recordThumbSample, thumbReleaseVelocity, thumbInertiaAt, type ThumbSample, type ScrollMetrics } from '../utils/overlayScrollbar';

interface OverlayScrollAreaProps {
  active: boolean;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
  showScrollbar?: boolean;
  viewportClassName?: string;
  viewportLabel?: string;
}

type PointerSession =
  | { pointerId: number; mode: 'thumb'; grabFraction: number; touchSamples?: ThumbSample[] }
  | { pointerId: number; mode: 'page'; clientY: number; timer?: number };

/** Keeps native content scrolling, with a shared rail for the site's overlays. */
export function OverlayScrollArea({ active, ariaLabel, children, className, showScrollbar = true, viewportClassName, viewportLabel }: OverlayScrollAreaProps) {
  const { t, locale } = useLocale();
  const viewportId = useId();
  const viewportRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLDivElement>(null);
  const metricsRef = useRef<ScrollMetrics>({ maximum: 0, thumbHeight: 0, travel: 0 });
  const dragRef = useRef<PointerSession | null>(null);
  const momentumRef = useRef<{ frame: number; expectedScroll: number } | null>(null);
  const measureRef = useRef<(() => void) | null>(null);
  const paintRef = useRef<(() => void) | null>(null);
  const speechLocaleRef = useRef(locale);
  speechLocaleRef.current = locale;
  const overflowRef = useRef(false);
  const [hasOverflow, setHasOverflow] = useState(false);

  const stopMomentum = () => {
    const momentum = momentumRef.current;
    if (momentum) window.cancelAnimationFrame(momentum.frame);
    momentumRef.current = null;
    railRef.current?.removeAttribute('data-coasting');
  };

  const stopPointer = () => {
    const session = dragRef.current;
    const rail = railRef.current;
    dragRef.current = null;
    if (session?.mode === 'page' && session.timer !== undefined) window.clearTimeout(session.timer);
    rail?.removeAttribute('data-dragging');
    rail?.removeAttribute('data-paging');
    if (session && rail?.hasPointerCapture(session.pointerId)) rail.releasePointerCapture(session.pointerId);
  };

  const scrollTo = (top: number) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollTo({ top: clampScroll(top, metricsRef.current.maximum), behavior: 'instant' });
    // Custom pointer actions update the thumb together with the actual viewport,
    // rather than waiting a second animation frame for the scroll listener.
    paintRef.current?.();
  };

  const startMomentum = (velocity: number) => {
    stopMomentum();
    const viewport = viewportRef.current;
    const rail = railRef.current;
    const { maximum, travel } = metricsRef.current;
    if (!active || !viewport || !rail || maximum <= 1 || travel <= 0 || !velocity || document.hidden) return;
    const position = scrollbarProgress(viewport.scrollTop, maximum) * travel;
    if ((position <= 0 && velocity < 0) || (position >= travel && velocity > 0)) return;
    const started = performance.now();
    const momentum = { frame: 0, expectedScroll: viewport.scrollTop };
    momentumRef.current = momentum;
    rail.setAttribute('data-coasting', 'true');
    const tick = (now: number) => {
      if (momentumRef.current !== momentum) return;
      // Native input, programmatic navigation, resizing, or closing always wins.
      if (!viewport.isConnected || document.hidden || Math.abs(viewport.scrollTop - momentum.expectedScroll) > 2) {
        stopMomentum();
        return;
      }
      const current = metricsRef.current;
      if (Math.abs(current.maximum - maximum) > 1 || Math.abs(current.travel - travel) > .5) {
        stopMomentum();
        return;
      }
      const next = thumbInertiaAt(position, velocity, now - started, travel);
      scrollTo(next.position / travel * maximum);
      momentum.expectedScroll = viewport.scrollTop;
      if (next.done) stopMomentum();
      else momentum.frame = window.requestAnimationFrame(tick);
    };
    momentum.frame = window.requestAnimationFrame(tick);
  };

  useEffect(() => { stopMomentum(); paintRef.current?.(); }, [locale]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const rail = railRef.current;
    const thumb = thumbRef.current;
    const cue = cueRef.current;
    if (!active || !viewport || !cue) {
      if (overflowRef.current) {
        overflowRef.current = false;
        setHasOverflow(false);
      }
      cue?.removeAttribute('data-more');
      cue?.removeAttribute('data-pulse');
      return;
    }

    let frame = 0;
    let observing = false;
    let pulseTimer: number | undefined;
    const clearPulseTimer = () => {
      if (pulseTimer !== undefined) window.clearTimeout(pulseTimer);
      pulseTimer = undefined;
    };
    const resetCue = () => {
      clearPulseTimer();
      cue.removeAttribute('data-more');
      cue.removeAttribute('data-pulse');
    };
    const showCue = (more: boolean) => {
      if (more === cue.hasAttribute('data-more')) return;
      clearPulseTimer();
      cue.toggleAttribute('data-more', more);
      if (more) cue.setAttribute('data-pulse', '');
      else {
        // Keep the current pulse until the whole fade is finished, so the
        // bright part cannot snap back to its resting value while disappearing.
        pulseTimer = window.setTimeout(() => {
          cue.removeAttribute('data-pulse');
          pulseTimer = undefined;
        }, 520);
      }
    };
    let dirtyGeometry = true;
    const coarse = window.matchMedia('(pointer: coarse)');
    const paint = () => {
      const { maximum, thumbHeight, travel } = metricsRef.current;
      const overflowing = overflowRef.current;
      const offset = clampScroll(viewport.scrollTop, maximum);
      const progress = scrollbarProgress(offset, maximum);
      const remaining = maximum - offset;
      showCue(overflowing && remaining > (cue.hasAttribute('data-more') ? 2 : 8));
      if (thumb) {
        const height = `${thumbHeight}px`;
        const transform = `translateY(${progress * travel}px)`;
        if (thumb.style.height !== height) thumb.style.height = height;
        if (thumb.style.transform !== transform) thumb.style.transform = transform;
        const percent = Math.round(progress * 100);
        const description = speechLocaleRef.current === 'ru' ? `Прокручено ${percent}%` : `${percent}% scrolled`;
        if (thumb.getAttribute('aria-valuenow') !== String(percent)) thumb.setAttribute('aria-valuenow', String(percent));
        if (thumb.getAttribute('aria-valuetext') !== description) thumb.setAttribute('aria-valuetext', description);
      }
    };
    const measure = () => {
      dirtyGeometry = false;
      const height = viewport.clientHeight;
      const next = scrollbarMetrics(height, viewport.scrollHeight, rail?.clientHeight ?? 0, coarse.matches ? 44 : 32);
      const previous = metricsRef.current;
      if (Math.abs(next.maximum - previous.maximum) > 1 || Math.abs(next.travel - previous.travel) > .5) stopMomentum();
      metricsRef.current = next;
      const overflowing = height > 0 && next.maximum > 1;
      if (overflowRef.current !== overflowing) {
        overflowRef.current = overflowing;
        setHasOverflow(overflowing);
      }
      if (!overflowing || (rail && next.travel <= 0)) stopPointer();
      paint();
    };
    measureRef.current = measure;
    paintRef.current = paint;
    const draw = () => {
      frame = 0;
      if (dirtyGeometry) measure();
      else paint();
    };
    const schedulePaint = () => {
      if (!frame && !document.hidden) frame = window.requestAnimationFrame(draw);
    };
    const scheduleMeasure = () => { dirtyGeometry = true; schedulePaint(); };
    const resizeObserver = new ResizeObserver(scheduleMeasure);
    const handleRailWheel = (event: WheelEvent) => {
      stopMomentum();
      // Preserve browser pinch-to-zoom and horizontal gestures. The viewport
      // stays native; we only forward vertical wheel input over the thin rail.
      if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? viewport.clientHeight
        : event.deltaMode === WheelEvent.DOM_DELTA_LINE ? (parseFloat(getComputedStyle(viewport).lineHeight) || 16) : 1;
      scrollTo(viewport.scrollTop + event.deltaY * unit);
      if (event.cancelable) event.preventDefault();
    };
    const observeContent = () => {
      resizeObserver.disconnect();
      resizeObserver.observe(viewport);
      if (rail) resizeObserver.observe(rail);
      for (const child of viewport.children) resizeObserver.observe(child);
      scheduleMeasure();
    };
    // Direct children retain their layout (including grid and sticky elements).
    const mutationObserver = new MutationObserver(observeContent);
    const pause = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      viewport.removeEventListener('scroll', schedulePaint);
      viewport.removeEventListener('pointerdown', stopMomentum);
      viewport.removeEventListener('wheel', stopMomentum);
      viewport.removeEventListener('keydown', stopMomentum);
      rail?.removeEventListener('wheel', handleRailWheel);
      observing = false;
      stopPointer();
      stopMomentum();
    };
    const resume = () => {
      if (observing || document.hidden) return;
      observing = true;
      viewport.addEventListener('scroll', schedulePaint, { passive: true });
      viewport.addEventListener('pointerdown', stopMomentum, { passive: true });
      viewport.addEventListener('wheel', stopMomentum, { passive: true });
      viewport.addEventListener('keydown', stopMomentum);
      rail?.addEventListener('wheel', handleRailWheel, { passive: false });
      mutationObserver.observe(viewport, { childList: true });
      observeContent();
    };
    const handleVisibility = () => {
      if (document.hidden) { pause(); resetCue(); }
      else resume();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    const handleBlur = () => { stopPointer(); stopMomentum(); };
    window.addEventListener('blur', handleBlur);
    coarse.addEventListener('change', scheduleMeasure);
    resume();
    return () => {
      pause();
      resetCue();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      coarse.removeEventListener('change', scheduleMeasure);
      measureRef.current = null;
      paintRef.current = null;
    };
  }, [active, showScrollbar]);

  const pageStep = (session: Extract<PointerSession, { mode: 'page' }>, initial: boolean) => {
    const viewport = viewportRef.current;
    const rail = railRef.current;
    if (dragRef.current !== session || !viewport || !rail) return;
    if (session.timer !== undefined) window.clearTimeout(session.timer);
    delete session.timer;
    const rect = rail.getBoundingClientRect();
    const pointerY = session.clientY - rect.top;
    // Pausing outside the rail avoids unintended scroll while the pointer is held.
    if (pointerY < 0 || pointerY > rect.height) return;
    const next = trackPageTarget(pointerY, viewport.scrollTop, viewport.clientHeight, metricsRef.current);
    if (Math.abs(next - viewport.scrollTop) <= 1) return;
    scrollTo(next);
    session.timer = window.setTimeout(() => pageStep(session, false), initial ? 360 : 90);
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    stopMomentum();
    const viewport = viewportRef.current;
    const thumb = thumbRef.current;
    if (!active || !viewport || !thumb || !event.isPrimary || event.button !== 0 || dragRef.current) return;
    measureRef.current?.();
    const metrics = metricsRef.current;
    if (metrics.travel <= 0 || metrics.maximum <= 1) return;
    const rail = event.currentTarget;
    const y = event.clientY - rail.getBoundingClientRect().top;
    const top = scrollbarProgress(viewport.scrollTop, metrics.maximum) * metrics.travel;
    const onThumb = thumb.contains(event.target as Node);
    event.preventDefault();
    thumb.focus({ preventScroll: true });
    try { rail.setPointerCapture(event.pointerId); } catch { return; }
    if (onThumb || event.shiftKey || event.pointerType !== 'mouse') {
      const grabFraction = onThumb ? clampScroll((y - top) / metrics.thumbHeight, 1) : .5;
      const session: Extract<PointerSession, { mode: 'thumb' }> = { pointerId: event.pointerId, mode: 'thumb', grabFraction };
      dragRef.current = session;
      rail.setAttribute('data-dragging', 'true');
      if (!onThumb) scrollTo(thumbScroll(y, grabFraction, metrics));
      if (event.pointerType === 'touch') {
        session.touchSamples = [];
        recordThumbSample(session.touchSamples, scrollbarProgress(viewport.scrollTop, metrics.maximum) * metrics.travel, event.timeStamp);
      }
    } else {
      // Like desktop platform scrollbars, click in the trough to page toward
      // the pointer; hold to repeat. Shift-click jumps directly on demand.
      const session: Extract<PointerSession, { mode: 'page' }> = { pointerId: event.pointerId, mode: 'page', clientY: event.clientY };
      dragRef.current = session;
      rail.setAttribute('data-paging', 'true');
      pageStep(session, true);
    }
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (event.pointerType === 'mouse' && (event.buttons & 1) === 0) { stopPointer(); return; }
    event.preventDefault();
    if (drag.mode === 'page') {
      drag.clientY = event.clientY;
      if (drag.timer === undefined) pageStep(drag, false);
      return;
    }
    const metrics = metricsRef.current;
    if (metrics.travel <= 0) return;
    const y = event.clientY - event.currentTarget.getBoundingClientRect().top;
    scrollTo(thumbScroll(y, drag.grabFraction, metrics));
    const viewport = viewportRef.current;
    if (drag.touchSamples && viewport) {
      recordThumbSample(drag.touchSamples, scrollbarProgress(viewport.scrollTop, metrics.maximum) * metrics.travel, event.timeStamp);
    }
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const velocity = event.type === 'pointerup' && drag.mode === 'thumb' && drag.touchSamples
      ? thumbReleaseVelocity(drag.touchSamples, event.timeStamp)
      : 0;
    stopPointer();
    if (velocity) startMomentum(velocity);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    stopMomentum();
    const viewport = viewportRef.current;
    if (!viewport || event.altKey || event.ctrlKey || event.metaKey || (event.shiftKey && event.key !== ' ')) return;
    measureRef.current?.();
    const destination = keyScrollTarget(event.key, event.shiftKey, viewport.scrollTop, viewport.clientHeight, metricsRef.current.maximum);
    if (destination === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    scrollTo(destination);
  };

  return (
    <div className={['overlay-scroll-area', className].filter(Boolean).join(' ')}>
      <div aria-label={viewportLabel} className={['overlay-scroll-area__viewport', viewportClassName].filter(Boolean).join(' ')}
        id={viewportId} ref={viewportRef} role={viewportLabel ? 'region' : undefined} tabIndex={0}>
        {children}
      </div>
      <div aria-hidden="true" className="overlay-scroll-area__cue" ref={cueRef}>
        <div className="overlay-scroll-area__cue-mark">
          <i className="overlay-scroll-area__cue-line" />
          <span>{t('More below', 'Ещё ниже')}</span>
          <ArrowDownIcon />
          <i className="overlay-scroll-area__cue-line" />
        </div>
      </div>
      {showScrollbar && <div className="overlay-scroll-area__rail" hidden={!hasOverflow} onLostPointerCapture={endDrag}
        onPointerCancel={endDrag} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} ref={railRef}>
        <div aria-controls={viewportId} aria-label={ariaLabel} aria-orientation="vertical"
          aria-valuemax={100} aria-valuemin={0} aria-valuenow={0} className="overlay-scroll-area__thumb"
          aria-disabled={!hasOverflow || undefined} onKeyDown={handleKeyDown} ref={thumbRef} role="scrollbar" tabIndex={hasOverflow ? 0 : -1} />
      </div>}
    </div>
  );
}
