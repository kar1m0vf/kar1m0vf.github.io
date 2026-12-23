import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SoundProvider } from '../../src/audio/SoundProvider';
import { RaceDemo } from '../../src/components/lab/RaceDemo';
import { DocumentDemo } from '../../src/components/lab/DocumentDemo';
import { WorkflowDemo } from '../../src/components/lab/WorkflowDemo';
import { LocaleProvider, type Locale } from '../../src/i18n';

const render = (component: ComponentType, locale: Locale) => renderToStaticMarkup(
  createElement(LocaleProvider, { locale }, createElement(SoundProvider, {}, createElement(component)))
);

describe('localized interactive demos', () => {
  it('keeps a numeric probe while displaying a decimal comma and translated map in Russian', () => {
    const ru = render(RaceDemo, 'ru');
    const en = render(RaceDemo, 'en');
    for (const html of [ru, en]) expect(html).toContain('data-p95="8.69"');
    expect(ru).toContain('8,69 мин.');
    expect(ru).toContain('Ближайший вход');
    expect(ru).toContain('По указателям');
    expect(ru).toContain('«Сахил» четыре турникета');
    expect(ru).not.toContain('Fixed signs');
    expect(en).toContain('8.69 min. All fans head to Sahil.');
  });

  it('keeps ABB phases and numbers stable in both languages', () => {
    const ru = render(DocumentDemo, 'ru');
    const en = render(DocumentDemo, 'en');
    for (const html of [ru, en]) expect(html).toContain('data-phase="draft" data-days="30" data-transactions="14"');
    for (const word of ['Выберите период', 'Черновик', 'Проверьте запрос', 'Выписка готова', 'Изменить период']) expect(ru).toContain(word);
    expect(en).toContain('Statement period');
  });

  it('shows truthful bilingual ShadowOps approval, recovery and rejection instructions', () => {
    const ru = render(WorkflowDemo, 'ru');
    const en = render(WorkflowDemo, 'en');
    for (const html of [ru, en]) expect(html).toContain('data-stage="draft"');
    for (const phrase of ['Списали дважды?', 'Подтвердить и запустить', 'Отклонить', 'не получил подтверждение', 'не повторять действие', 'Без вашего согласия']) expect(ru).toContain(phrase);
    expect(ru).toContain('48,00 ₼');
    expect(ru).not.toContain('Approve &amp; run');
    expect(en).toContain('Approve &amp; run');
  });
});
