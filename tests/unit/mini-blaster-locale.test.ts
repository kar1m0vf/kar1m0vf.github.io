import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SoundProvider } from '../../src/audio/SoundProvider';
import { LocaleProvider, type Locale } from '../../src/i18n';
import MiniBlaster from '../../src/components/blaster/MiniBlaster';
import { controlKey, resultScore, runAnnouncement, runTime, type RunNotice } from '../../src/components/blaster/copy';

const renderReady = (locale: Locale) => renderToStaticMarkup(
  createElement(LocaleProvider, { locale }, createElement(SoundProvider, {}, createElement(MiniBlaster))),
);

describe('localized Mini Blaster', () => {
  it('renders Russian HUD, instructions and accessible labels without translating engine state', () => {
    const html = renderReady('ru');
    for (const label of ['Играть 15 секунд', 'Показатели полёта', 'Игровое поле Blaster', 'Рекорд', 'Прочность корпуса: 3 из 3', 'Стрельба автоматическая', 'Blaster готов к полёту.']) {
      expect(html).toContain(label);
    }
    expect(html).toContain('data-phase="ready"');
    expect(html).toContain('data-wave="WAVE 01"');
    expect(html).not.toContain('Play right here');
    expect(renderReady('en')).toContain('Mini Blaster play area');
  });

  it('translates every notice independently from the game event and current score', () => {
    const events: RunNotice[] = ['ready','loading','loadedPaused','launched','paused','menu','hidden','blur','outside','resumed','failed','complete','error'];
    for (const event of events) {
      expect(runAnnouncement(event, 2500, 'ru')).toMatch(/[А-яЁё]/u);
      expect(runAnnouncement(event, 2500, 'en')).not.toMatch(/[А-яЁё]/u);
    }
    expect(runAnnouncement('complete', 50000, 'ru')).toContain('50000');
    expect(runAnnouncement('complete', 50000, 'en')).toBe('Micro run complete. Score 50000.');
  });

  it('preserves fixed-width score and bilingual decimal timer', () => {
    expect(resultScore(50000, 'ru')).toBe('Счёт: 50000.');
    expect(resultScore(500, 'en')).toBe('00500 points.');
    expect(runTime(11400,'ru')).toBe('11,4\u202fс');
    expect(runTime(11400,'en')).toBe('11.4s');
  });

  it('supports WASD and pause/restart on a Russian keyboard without remapping Latin controls', () => {
    for (const [key,code,expected] of [
      ['Ц','KeyW','w'], ['Ф','KeyA','a'], ['ы','KeyS','s'], ['в','KeyD','d'],
      ['з','KeyP','p'], ['к','KeyR','r'], ['ArrowLeft','ArrowLeft','arrowleft'],
      ['a','KeyQ','a'], ['ё','Backquote','ё'],
    ] as const) expect(controlKey(key,code)).toBe(expected);
  });
});
