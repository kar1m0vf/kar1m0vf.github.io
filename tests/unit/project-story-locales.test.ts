import type { DemoId } from '../../src/data/work';
import { getProjectBuild, projectBuilds } from '../../src/data/projectBuilds';
import { getProjectStory, projectStories } from '../../src/data/projectStories';

const projects: DemoId[] = ['raceflow', 'abb', 'shadowops', 'nar', 'trendyol', 'blaster'];
const cyrillic = /[а-яё]/i;

describe('localized project explanations', () => {
  it.each(projects)('keeps the original English records for %s', (id) => {
    expect(getProjectStory(id)).toBe(projectStories[id]);
    expect(getProjectBuild(id)).toBe(projectBuilds[id]);
  });

  it.each(projects)('provides a complete Russian decision, experiment and five-step flow for %s', (id) => {
    const { flow, decision, reason, tryIt } = getProjectStory(id, 'ru');
    expect(flow).toHaveLength(5);
    for (const value of [...flow, decision, reason, tryIt]) expect(value).toMatch(cyrillic);
  });

  it.each(projects)('retains all original evidence links and translates all three build layers for %s', (id) => {
    const original = getProjectBuild(id);
    const translated = getProjectBuild(id, 'ru');
    expect(translated.title).toMatch(cyrillic);
    expect(translated.layers).toHaveLength(3);
    translated.layers.forEach((layer, n) => {
      expect(layer.source.href).toBe(original.layers[n].source.href);
      for (const value of [layer.label, layer.detail, layer.proof, ...layer.points, layer.source.label, ...layer.stack.map(tech => tech.purpose)]) {
        expect(value).toMatch(cyrillic);
      }
    });
  });
});
