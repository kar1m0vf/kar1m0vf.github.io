import type { Locale } from '../../i18n';

// Announcements are event IDs, not sentences stored when the run was started.
// Thus even a paused or finished flight can switch language without restarting.
const announcements = {
  ready: ['Mini Blaster ready.', 'Blaster готов к полёту.'],
  loadedPaused: ['Micro run loaded and paused outside the active view.', 'Игра загружена. Полёт на паузе, пока игровое поле не видно.'],
  launched: ['Micro run launched. Auto-fire enabled.', 'Полёт начался. Корабль стреляет автоматически.'],
  loading: ['Loading the micro run.', 'Загрузка игры.'],
  error: ['The micro run could not be loaded.', 'Не удалось загрузить игру.'],
  paused: ['Micro run paused.', 'Полёт на паузе.'],
  menu: ['Micro run paused while you navigate.', 'Полёт на паузе, пока открыто меню.'],
  hidden: ['Micro run paused while this page was hidden.', 'Страница скрыта. Полёт на паузе.'],
  blur: ['Micro run paused when the window lost focus.', 'Окно неактивно. Полёт на паузе.'],
  outside: ['Micro run paused outside the viewport.', 'Игровое поле вне экрана. Полёт на паузе.'],
  resumed: ['Micro run resumed.', 'Полёт продолжается.'],
} as const;

export type RunNotice = keyof typeof announcements | 'complete' | 'failed';

export function runAnnouncement(notice: RunNotice, score: number, locale: Locale) {
  if (notice === 'complete') return locale === 'ru' ? `Полёт завершён. Счёт: ${score}.` : `Micro run complete. Score ${score}.`;
  if (notice === 'failed') return locale === 'ru' ? `Корабль потерян. Счёт: ${score}.` : `Ship lost. Score ${score}.`;
  return announcements[notice][locale === 'ru' ? 1 : 0];
}

export function runTime(milliseconds: number, locale: Locale) {
  const time = (milliseconds / 1000).toFixed(1);
  return locale === 'ru' ? `${time.replace('.', ',')}\u202fс` : `${time}s`;
}

export function resultScore(score: number, locale: Locale) {
  const digits = String(score).padStart(5, '0');
  // Avoid awkward plural endings and preserve the score display's fixed width.
  return locale === 'ru' ? `Счёт: ${digits}.` : `${digits} points.`;
}

export function controlKey(key: string, code: string) {
  const logical = key.toLowerCase();
  // Preserve Latin bindings; in a Cyrillic layout keep physical WASD/P/R usable.
  return /^[а-яё]$/u.test(logical) && /^Key[WASDPR]$/.test(code) ? code.charAt(3).toLowerCase() : logical;
}
