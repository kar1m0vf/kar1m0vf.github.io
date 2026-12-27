import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, SVGProps } from 'react';
import { ArrowIcon, ArrowRightIcon, CloseIcon } from './Icons';
import { kControlSections, siteSectionLabel, type SiteSectionId } from '../data/siteSections';
import { workIndexPath, type Work } from '../data/work';
import { useSound } from '../audio/SoundProvider';
import { isSceneTransitionActive, setControlOverlayOpen } from '../utils/controlOverlay';
import { focusWithoutScrolling, navigateToScene } from '../utils/sceneNavigation';
import { KControlSpine } from './KControlSpine';
import { KControlLogo } from './KControlLogo';
import { OverlayScrollArea } from './OverlayScrollArea';
import { localizedHref, useLocale } from '../i18n';
import { LanguagePicker } from './LanguagePicker';

export interface KControlProps {
  activeSection: SiteSectionId;
  builderMode: boolean;
  builderUnavailable?: boolean;
  disabled?: boolean;
  project?: Work | undefined;
  onBuilderModeChange: (enabled: boolean) => void;
}

const quickActions = [
  { href: 'mailto:hello@kamilkerimov.com', label: 'Email' },
  { href: 'https://t.me/kar1m0vf', label: 'Telegram' },
  { href: 'https://github.com/kar1m0vf', label: 'GitHub' },
  { href: 'https://www.linkedin.com/in/kamil-kerimov', label: 'LinkedIn' },
] as const;

function BuilderCubeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" {...props}>
      <path d="m16 3.8 10 5.8v11.5l-10 5.8-10-5.8V9.6Z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.25" />
      <path d="m6.3 9.8 9.7 5.6 9.7-5.6M16 15.4v11" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.25" />
    </svg>
  );
}

function SoundIcon({ enabled, ...props }: SVGProps<SVGSVGElement> & { enabled: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" {...props}>
      <path d="M5.5 13h5l6-5v16l-6-5h-5Z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.35" />
      {enabled ? (
        <>
          <path d="M21 12.2c1.3 1 2 2.3 2 3.8s-.7 2.8-2 3.8" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.35" />
          <path d="M24.3 9.2c2.1 1.8 3.2 4 3.2 6.8s-1.1 5-3.2 6.8" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.35" />
        </>
      ) : (
        <path d="m21.2 12 6 8m0-8-6 8" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.35" />
      )}
    </svg>
  );
}

function isEditableTarget(target: EventTarget | null) {
  return target instanceof HTMLElement && (
    target.isContentEditable || Boolean(target.closest('input, textarea, select, [role="textbox"]'))
  );
}

function isOutsideDialog(event: ReactPointerEvent<HTMLDialogElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
}

export function KControl({ activeSection, builderMode, builderUnavailable, disabled = false, onBuilderModeChange, project }: KControlProps) {
  const { locale, t } = useLocale();
  const { playSound, setSoundEnabled, soundEnabled, musicEnabled, toggleMusic } = useSound();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const destinationRef = useRef<SiteSectionId | null>(null);
  const outsidePointerRef = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const [showFailure, setShowFailure] = useState(false);
  const [shortcut, setShortcut] = useState('Ctrl K');

  useEffect(() => {
    if (!builderUnavailable) return;
    setShowFailure(true);
    const timeout = window.setTimeout(() => setShowFailure(false), 5500);
    return () => window.clearTimeout(timeout);
  }, [builderUnavailable]);

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut('Cmd K');
  }, []);

  const closePalette = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open) return;
    playSound('close');
    setControlOverlayOpen(false);
    dialog.close();
    setIsOpen(false);
  }, [playSound]);

  const openPalette = useCallback((source: 'keyboard' | 'pointer') => {
    const dialog = dialogRef.current;
    if (!dialog || disabled || isSceneTransitionActive()) return false;
    if (dialog.open) { closePalette(); return true; }
    if (document.querySelector('dialog[open], [aria-modal="true"]')) return false;

    // IntersectionObserver can be one frame behind a direct chapter jump.
    const marker = window.innerHeight * .42;
    const visibleSection = (!project && kControlSections.find((section) => {
      const bounds = document.getElementById(section.id)?.getBoundingClientRect();
      return bounds && bounds.top <= marker && bounds.bottom > marker;
    })?.id) || activeSection;
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : triggerRef.current;
    destinationRef.current = null;
    outsidePointerRef.current = false;
    dialog.showModal();
    const body = dialog.querySelector<HTMLElement>('.k-control__body');
    if (body) body.scrollTop = 0;
    setControlOverlayOpen(true);
    setIsOpen(true);
    playSound('open');
    const firstFocus = source === 'keyboard'
      ? dialog.querySelector<HTMLElement>(`.k-control__destination[data-section="${visibleSection}"]`)
      : dialog.querySelector<HTMLElement>('#k-control-title');
    firstFocus?.focus({ preventScroll: true });
    if (source === 'keyboard') firstFocus?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return true;
  }, [activeSection, closePalette, disabled, playSound, project]);

  useEffect(() => { if (disabled) closePalette(); }, [closePalette, disabled]);
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey
        || !(event.ctrlKey || event.metaKey) || !(event.key.toLowerCase() === 'k' || (event.code === 'KeyK' && event.key.toLowerCase() === 'л')) || isEditableTarget(event.target)) return;
      if (openPalette('keyboard')) event.preventDefault();
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [openPalette]);
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      setControlOverlayOpen(false);
      if (dialog?.open) dialog.close();
    };
  }, []);

  const handleClose = () => {
    // A close event can arrive after a rapid shortcut has already reopened the dialog.
    if (dialogRef.current?.open) return;
    setIsOpen(false);
    setControlOverlayOpen(false);
    const destination = destinationRef.current;
    destinationRef.current = null;
    if (disabled || isSceneTransitionActive() || document.querySelector('dialog[open], [aria-modal="true"]')) return;
    if (destination) {
      const section = document.getElementById(destination);
      const heading = section?.querySelector<HTMLElement>('h1, h2');
      const target = heading && !heading.closest('[inert]') ? heading : section;
      if (target) {
        focusWithoutScrolling(target);
      }
    } else if (returnFocusRef.current?.isConnected) {
      focusWithoutScrolling(returnFocusRef.current);
    } else {
      triggerRef.current?.focus({ preventScroll: true });
    }
  };

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), [role="scrollbar"][tabindex="0"]'));
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (document.activeElement === event.currentTarget.querySelector('#k-control-title')) {
        event.preventDefault(); (event.shiftKey ? last : first)?.focus();
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first?.focus();
      }
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || isEditableTarget(event.target)) return;
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    // Arrow navigation is scoped to destinations. Native keys on settings remain untouched.
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('.k-control__destination'));
    const index = links.findIndex((link) => link === document.activeElement);
    if (index < 0) return;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1
      : (index + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    event.preventDefault();
    links[next]?.focus();
  };

  return (
    <>
      {showFailure && !isOpen && <span className="k-control__notice" role="status">
        {t('Builder Mode unavailable. Refresh to retry.', 'Режим разработчика недоступен. Обновите страницу.')}
      </span>}
      <button aria-controls="k-control-dialog" aria-expanded={isOpen} aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K" aria-label={t('Open K Control', 'Открыть K Control')} className="k-control__trigger"
        disabled={disabled} onClick={(event) => openPalette(event.detail === 0 ? 'keyboard' : 'pointer')} ref={triggerRef} type="button">
        <KControlLogo compact /><span className="k-control__menu-label" lang="en">Menu</span>
      </button>
      <dialog aria-describedby="k-control-description" aria-labelledby="k-control-title" className="k-control"
        id="k-control-dialog" onCancel={(event) => { event.preventDefault(); closePalette(); }}
        onPointerDown={(event) => { outsidePointerRef.current = isOutsideDialog(event); }}
        onPointerUp={(event) => { if (outsidePointerRef.current && isOutsideDialog(event)) closePalette(); outsidePointerRef.current = false; }}
        onPointerCancel={() => { outsidePointerRef.current = false; }}
        onClose={handleClose} onKeyDown={handleDialogKeyDown} ref={dialogRef}>
        <div className="k-control__surface">
          <div className="k-control__header">
            <h2 id="k-control-title" tabIndex={-1}><KControlLogo /><span className="sr-only">K Control</span></h2>
            <div className="k-control__header-actions">
              <LanguagePicker placement="menu" project={project} />
              <button aria-label={t('Close K Control', 'Закрыть K Control')} className="k-control__close" onClick={closePalette} type="button"><CloseIcon /></button>
            </div>
            <p id="k-control-description">{t('Navigate the site or adjust your settings.', 'Разделы сайта и настройки.')}</p>
          </div>
          <OverlayScrollArea active={isOpen} ariaLabel={t('Scroll K Control', 'Прокрутить K Control')} showScrollbar={false} viewportClassName="k-control__body" viewportLabel={t('K Control content', 'Содержимое K Control')}>
            <nav aria-label={t('K Control destinations', 'Разделы сайта')} className="k-control__destinations">
              <KControlSpine activeSection={activeSection} enabled={isOpen} />
              {kControlSections.map((section) => (
                <a aria-current={section.id === activeSection ? 'location' : undefined}
                  className="k-control__destination" data-section={section.id}
                  href={project ? localizedHref(section.id === 'work' ? workIndexPath(project) : '/' + section.href, locale) : section.href} key={section.id}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    if (project) {
                      destinationRef.current = section.id;
                      closePalette();
                      return;
                    }
                    const target = document.getElementById(section.id);
                    if (!target) return;
                    event.preventDefault();
                    destinationRef.current = section.id;
                    closePalette();
                    navigateToScene(section.id);
                  }}>
                  <i aria-hidden="true" /><span aria-hidden="true">{section.index}</span>
                  <strong>{siteSectionLabel(section, locale, 'menu')}</strong><ArrowRightIcon />
                </a>
              ))}
            </nav>
            <div className="k-control__settings">
              <button aria-checked={builderMode} aria-disabled={builderUnavailable || undefined} aria-labelledby="k-control-builder-label" aria-describedby="k-control-builder-description"
                className="k-control__setting" onClick={() => {
                  if (builderUnavailable) return;
                  playSound(builderMode ? 'toggle-off' : 'toggle-on'); onBuilderModeChange(!builderMode);
                }} role="switch" type="button">
                <BuilderCubeIcon /><span className="k-control__setting-copy"><strong id="k-control-builder-label">{t('Builder Mode', 'Режим разработчика')}</strong>
                  <small id="k-control-builder-description" aria-live="polite">
                    {builderUnavailable ? t('Unavailable. Refresh to retry.', 'Недоступно. Обновите страницу.') : t('Trace 3D scenes and demo state', 'Как устроены 3D-сцены и демо')}
                  </small></span>
                <i aria-hidden="true" className="k-control__switch"><span /></i>
              </button>
              <button aria-checked={musicEnabled} aria-labelledby="k-control-music-label" aria-describedby="k-control-music-description"
                className="k-control__setting" onClick={toggleMusic} role="switch" type="button">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
                  <path d="M2 10v4m4-7v10m4-14v18m4-14v10m4-12v14m4-9v4" />
                </svg>
                <span className="k-control__setting-copy"><strong id="k-control-music-label">{t('Background music', 'Фоновая музыка')}</strong>
                  <small id="k-control-music-description">{t('A quiet, evolving instrumental', 'Спокойная инструментальная тема')}</small></span>
                <i aria-hidden="true" className="k-control__switch"><span /></i>
              </button>
              <button aria-checked={soundEnabled} aria-labelledby="k-control-sound-label" aria-describedby="k-control-sound-description"
                className="k-control__setting" onClick={() => setSoundEnabled(!soundEnabled)} role="switch" type="button">
                <SoundIcon enabled={soundEnabled} /><span className="k-control__setting-copy"><strong id="k-control-sound-label">{t('Interface Sound', 'Звуки интерфейса')}</strong>
                  <small id="k-control-sound-description">{t('Subtle feedback for your actions', 'Тихие звуки при нажатии')}</small></span>
                <i aria-hidden="true" className="k-control__switch"><span /></i>
              </button>
            </div>
            <nav aria-label={t('Contact links', 'Ссылки для связи')} className="k-control__quick">
              {quickActions.map((action) => (
                <a {...(action.href.startsWith('https:') ? { target: '_blank', rel: 'noreferrer' } : {})}
                  href={action.href} key={action.label}><span>{action.label === 'Email' ? t('Email', 'Почта') : action.label}</span><ArrowIcon /></a>
              ))}
            </nav>
            <p className="k-control__hint"><kbd>{shortcut}</kbd> {t('to open', 'открыть')} <span aria-hidden="true">·</span> <kbd>Esc</kbd> {t('to close', 'закрыть')}</p>
          </OverlayScrollArea>
        </div>
      </dialog>
    </>
  );
}
