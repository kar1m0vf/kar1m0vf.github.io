import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider, type Locale } from '../../src/i18n';
import { RivenChapter } from '../../src/components/RivenChapter';

// The chapter outputs gallery triggers in its HTML; the actual gallery lives
// in a document.body portal. Its own tests cover captions and controls.
vi.mock('../../src/components/MediaLightbox', () => ({ MediaLightbox: () => null }));

function chapter(locale: Locale) {
  return renderToStaticMarkup(createElement(LocaleProvider, { locale },
    createElement(RivenChapter, { renderShip: null, game: null, links: null })));
}

describe('localized Riven transmission and field manual', () => {
  it('carries the Russian signal through flight, controls, game and field notes', () => {
    const html = chapter('ru');
    for (const phrase of ['Есть кто на связи?', 'Свет всё ещё горит.', 'Ответить кораблю Vanguard световым сигналом',
      'Скачать для Windows', 'Как устроена игра на ПК', 'Четыре звена.', 'Найти просвет',
      'Сравнить построения противника', 'Открыть снимок: Эскорт', 'Уклоняйтесь движением пальца']) {
      expect(html).toContain(phrase);
    }
    expect(html).not.toContain('You left it on.');
    expect(html).not.toContain('Open full view: ');
    expect(html).not.toContain('Play 15s demo');
  });
  it('keeps original English copy, gallery images, selection and anchors', () => {
    const en = chapter('en');
    const ru = chapter('ru');
    for (const phrase of ['You left it on.', 'Same controls. Three very different ways to survive.', 'Open full view: Escort relay']) expect(en).toContain(phrase);
    for (const invariant of ['id="blaster-hangar"', 'id="blaster-escort"', 'id="blaster-commander"',
      'data-focus="0"', 'data-riven-frame="escort"', '/riven-orbit/carrier-core.webp',
      'Riven Orbit', 'Interceptor', 'Vanguard', 'Lancer', 'CORE EXPOSED']) {
      expect(ru).toContain(invariant);
      expect(en).toContain(invariant);
    }
  });
});
