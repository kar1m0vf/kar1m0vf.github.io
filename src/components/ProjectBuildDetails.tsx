import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'motion/react';
import { useSound } from '../audio/SoundProvider';
import { getProjectStory } from '../data/projectStories';
import { localizedHref, useLocale } from '../i18n';
import { selectedWork, workPath, type DemoId, type Work } from '../data/work';
import { isControlOverlayOpen, isSceneTransitionActive, setControlOverlayOpen } from '../utils/controlOverlay';
import { rememberPosition } from '../utils/portfolioHistory';
import { focusWithoutScrolling } from '../utils/sceneNavigation';
import { ArrowIcon, CloseIcon } from './Icons';
import { ProjectProcess } from './ProjectProcess';
import { OverlayScrollArea } from './OverlayScrollArea';
import './ProjectBuildDetails.css';

// The normal exit is 240 ms. Leave ample time for it to receive a frame,
// but release the modal if the browser suppresses the animation event.
const exitFallbackMs = 1200;

export function ProjectBuildDetails({ project, onCaseStudy }: {
  project: { id: DemoId; title: string; index: string };
  onCaseStudy?: (work: Work, opener: HTMLButtonElement | null) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | undefined>(undefined);
  const waitingForBack = useRef(false);
  const caseAfterClose = useRef(false);
  const outsidePointerRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const reducedMotion = useReducedMotion();
  const { playSound } = useSound();
  const dialogId = `${project.id}-build-details`;
  const { locale, t } = useLocale();
  const story = getProjectStory(project.id, locale);
  const caseStudy = selectedWork.find(work => work.scene === project.id)!;

  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      window.clearTimeout(closeTimerRef.current);
      if (dialog?.open) {
        dialog.close();
        setControlOverlayOpen(false);
      }
    };
  }, []);

  const openDetails = (restore = false) => {
    const dialog = dialogRef.current;
    if (restore && dialog?.open && dialog.dataset.state === 'closing') {
      window.clearTimeout(closeTimerRef.current);
      dialog.dataset.state = 'open';
      return;
    }
    // A quick Forward can arrive after native close() but before the queued
    // close event has cleared our overlay flag. The old dialog owns that flag.
    const restoringClosed = restore && dialog?.dataset.state === 'closing';
    if (!dialog || dialog.open || (isControlOverlayOpen() && !restoringClosed) || isSceneTransitionActive()
      || document.querySelector('dialog[open], [aria-modal="true"]')) return;
    window.clearTimeout(closeTimerRef.current);
    outsidePointerRef.current = false;
    dialog.dataset.state = 'open';
    dialog.showModal();
    if (!restore) {
      try {
        rememberPosition();
        history.pushState({ ...history.state, portfolioDetails: project.id }, '');
      } catch { /* The controls still work when history is restricted. */ }
    }
    const body = dialog.querySelector<HTMLElement>('.project-build__body');
    if (body) body.scrollTop = 0;
    setControlOverlayOpen(true);
    setIsOpen(true);
    dialog.querySelector<HTMLElement>('.project-build__intro h2')?.focus({ preventScroll: true });
    if (!restore) playSound('open');
  };

  const finishClosing = (dialog: HTMLDialogElement) => {
    if (!dialog.open || dialog.dataset.state !== 'closing') return;
    window.clearTimeout(closeTimerRef.current);
    dialog.close();
  };

  const closeDetails = () => {
    const dialog = dialogRef.current;
    if (!dialog?.open || dialog.dataset.state === 'closing' || waitingForBack.current) return;
    if (history.state?.portfolioDetails === project.id) {
      waitingForBack.current = true;
      history.back();
      return;
    }
    playSound('close');
    const surface = dialog.querySelector<HTMLElement>('.project-build__surface');
    if (surface) {
      const style = getComputedStyle(surface);
      surface.style.setProperty('--exit-opacity', style.opacity);
      surface.style.setProperty('--exit-transform', style.transform);
    }
    dialog.style.setProperty('--exit-backdrop-opacity', getComputedStyle(dialog, '::backdrop').opacity);
    dialog.dataset.state = 'closing';
    if (reducedMotion) finishClosing(dialog);
    else {
      closeTimerRef.current = window.setTimeout(() => finishClosing(dialog), exitFallbackMs);
    }
  };

  // Back closes this overlay without navigating away from the underlying demo.
  const restoreDetails = useEffectEvent((event?: PopStateEvent) => {
    waitingForBack.current = false;
    if (history.state?.portfolioDetails === project.id) {
      event?.stopImmediatePropagation();
      caseAfterClose.current = false;
      openDetails(true);
    } else if (dialogRef.current?.dataset.state === 'open' && dialogRef.current.open) {
      event?.stopImmediatePropagation();
      closeDetails();
    }
  });
  useEffect(() => {
    const resume = () => restoreDetails();
    const navigate = (event: PopStateEvent) => restoreDetails(event);
    window.addEventListener('popstate', navigate, true);
    window.addEventListener('portfolio:ready', resume);
    return () => {
      window.removeEventListener('popstate', navigate, true);
      window.removeEventListener('portfolio:ready', resume);
    };
  }, []);

  const handleClose = () => {
    if (dialogRef.current?.open) return;
    window.clearTimeout(closeTimerRef.current);
    setControlOverlayOpen(false);
    setIsOpen(false);
    const opener = triggerRef.current;
    if (caseAfterClose.current) {
      caseAfterClose.current = false;
      if (onCaseStudy) onCaseStudy(caseStudy, opener);
      else location.assign(localizedHref(workPath(caseStudy), locale));
    } else if (opener?.isConnected) focusWithoutScrolling(opener);
  };

  function followCaseStudy(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (dialogRef.current?.dataset.state !== 'open' || waitingForBack.current) return;
    // Replace the temporary dialog entry with the article after the usual exit.
    caseAfterClose.current = true;
    closeDetails();
  }

  const trapFocus = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== 'Tab') return;
    const controls = event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], [role="scrollbar"][tabindex="0"]');
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (document.activeElement === event.currentTarget.querySelector('.project-build__intro h2')) {
      event.preventDefault(); (event.shiftKey ? last : first)?.focus({ preventScroll: true });
      return;
    }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault(); last?.focus({ preventScroll: true });
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first?.focus({ preventScroll: true });
    }
  };

  return (
    <>
      <button aria-controls={dialogId} aria-expanded={isOpen} aria-haspopup="dialog"
        className="project-build-trigger" onClick={() => openDetails()}
        ref={triggerRef} type="button">
        <span>{t('See how I built it', 'Как я это сделал')}</span><ArrowIcon />
      </button>
      {createPortal(
        <dialog aria-labelledby={`${dialogId}-title`} aria-describedby={`${dialogId}-project`}
          className="project-build" data-project-theme={project.id} id={dialogId} ref={dialogRef}
          onCancel={(event) => { event.preventDefault(); closeDetails(); }}
          onClose={handleClose} onKeyDown={trapFocus}
          onPointerDown={(event) => { outsidePointerRef.current = event.target === event.currentTarget; }}
          onPointerUp={(event) => {
            if (outsidePointerRef.current && event.target === event.currentTarget) closeDetails();
            outsidePointerRef.current = false;
          }}
          onPointerCancel={() => { outsidePointerRef.current = false; }}>
          <div className="project-build__surface" onAnimationEnd={(event) => {
            const dialog = dialogRef.current;
            if (dialog && event.target === event.currentTarget && event.animationName === 'project-build-exit') finishClosing(dialog);
          }}>
            <header className="project-build__header">
              <div className="project-build__intro">
                <p id={`${dialogId}-project`}><span>{project.index}</span>{project.title}</p>
                <h2 id={`${dialogId}-title`} tabIndex={-1}>{t('How I ', 'Как я ')}<em>{t('built it.', 'это сделал.')}</em></h2>
              </div>
              <button aria-label={t('Close project details', 'Закрыть рассказ о проекте')} className="project-build__close" onClick={closeDetails} type="button"><CloseIcon /></button>
            </header>
            <OverlayScrollArea active={isOpen} ariaLabel={t(`Scroll ${project.title} story`, `Прокрутить рассказ о проекте ${project.title}`)} viewportClassName="project-build__body" viewportLabel={t(`${project.title} story`, `Рассказ о проекте ${project.title}`)}>
              {isOpen ? <ProjectProcess steps={story.flow} title={project.title} /> : null}
              <div className="project-build__reading">
                <p className="project-build__label">{t('The decision', 'Моё решение')}</p>
                <h3 className="project-build__decision">{story.decision}</h3>
                <p className="project-build__copy">{story.reason}</p>
                <h3 className="project-build__label project-build__try">{t('Try it here', 'Попробуйте в демо')}</h3>
                <p className="project-build__copy">{story.tryIt}</p>
              </div>
            </OverlayScrollArea>
            <footer className="project-build__footer">
              <a href={localizedHref(workPath(caseStudy), locale)} onClick={followCaseStudy}>{t('Case study', 'О проекте')}<ArrowIcon /></a>
              <button onClick={closeDetails} type="button">{t('Back to project', 'Назад к проекту')}<ArrowIcon /></button>
            </footer>
          </div>
        </dialog>, document.body,
      )}
    </>
  );
}
