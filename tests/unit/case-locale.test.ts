import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticCaseStudy } from '../../src/components/CaseStudy';
import { LocaleProvider } from '../../src/i18n';
import { caseNotesFor } from '../../src/data/caseNotes';
import { projectWorlds, projectWorldsFor, galleryFor } from '../../src/data/projects';
import { selectedWork } from '../../src/data/work';

describe('localized project evidence', () => {
  it('keeps logical photo order stable, pairing authentic Russian and English captures for bilingual projects', () => {
    for (const work of selectedWork) {
      const en = galleryFor(work, 'en');
      const ru = galleryFor(work, 'ru');
      expect(ru).toHaveLength(en.length);
      for (const [index, photo] of en.entries()) {
        const { alt, caption, ...asset } = ru[index]!;
        if (work.scene === 'raceflow' || work.scene === 'shadowops') {
          expect(asset.src).not.toBe(photo.src);
          expect(asset.src).toContain(`/case/${work.scene}/ru-`);
          expect(asset.width).toBe(photo.width);
        } else expect(asset).toEqual((( { alt: _alt, caption: _caption, ...rest }) => rest)(photo));
        expect(alt).toMatch(/[а-яё]/i);
        expect(caption === work.title || /[а-яё]/i.test(caption)).toBe(true);
      }
    }
  });
  it('opens with the actual title screen followed by five official desktop release frames', () => {
    const work = selectedWork.find(item => item.scene === 'blaster')!;
    const shots = galleryFor(work);
    expect(shots).toHaveLength(6);
    expect(shots.map(shot => shot.src)).toEqual(['start-menu', 'ship-selection', 'pincer', 'escort', 'carrier-corridor', 'carrier-core'].map(file => `/riven-orbit/${file}.webp`));
    expect(shots.every(shot => shot.src.startsWith('/riven-orbit/') && shot.width === 1280 && shot.height === 720)).toBe(true);
  });
  it('keeps the public evidence links and app configuration the same', () => {
    for (const work of selectedWork) {
      const en = caseNotesFor(work.slug, 'en');
      const ru = caseNotesFor(work.slug, 'ru');
      expect(ru.proof.href).toBe(en.proof.href);
      for (const key of ['role', 'approach', 'result', 'scope'] as const) expect(ru[key]).toMatch(/[а-яё]/i);
    }
    expect(projectWorldsFor('en')).toBe(projectWorlds);
    for (const world of projectWorldsFor('ru')) {
      const original = projectWorlds.find(item => item.id === world.id)!;
      expect(world.links.map(link => link.href)).toEqual(original.links.map(link => link.href));
      expect(world.observatory?.simulation).toEqual(original.observatory?.simulation);
      expect(world.observatory?.gates.map(gate => gate.id)).toEqual(original.observatory?.gates.map(gate => gate.id));
    }
  });
  it('renders all six case articles in Russian without losing case order or language on internal links', () => {
    for (const [i, work] of selectedWork.entries()) {
      const markup = renderToStaticMarkup(h(LocaleProvider, { locale: 'ru' }, h(StaticCaseStudy, { work })));
      const neighbor = selectedWork[(i + 1) % selectedWork.length]!;
      expect(markup).toContain('Что я сделал');
      expect(markup).toContain('Границы проекта');
      expect(markup).toContain('/work/' + neighbor.slug + '/?lang=ru');
      expect(markup).toContain('/?project=' + work.slug + '&amp;lang=ru#work');
      expect(markup).toContain(galleryFor(work, 'ru')[0]!.src);
      expect(markup).not.toContain('What I built');
    }
  });
});
