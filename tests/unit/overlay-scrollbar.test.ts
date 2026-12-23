import { describe, expect, it } from 'vitest';
import { keyScrollTarget, pageScrollStep, scrollbarMetrics, scrollbarProgress, thumbScroll, trackPageTarget } from '../../src/utils/overlayScrollbar';

describe('custom rail uses the real native viewport geometry', () => {
  it('projects the full scroll span including subpixel and elastic overscroll', () => {
    const m = scrollbarMetrics(200, 1000, 184);
    expect(m.maximum).toBe(800);
    expect(m.thumbHeight).toBeCloseTo(36.8);
    expect(scrollbarProgress(-12, m.maximum)).toBe(0);
    expect(scrollbarProgress(399.5, m.maximum)).toBeCloseTo(.499375);
    expect(scrollbarProgress(799.5, m.maximum)).toBe(1);
    expect(scrollbarProgress(820, m.maximum)).toBe(1);
    expect(thumbScroll(m.thumbHeight * .3, .3, m)).toBeCloseTo(0);
    expect(thumbScroll(m.travel + m.thumbHeight * .3, .3, m)).toBeCloseTo(800);
  });

  it('keeps meaningful drag travel on a short touch rail', () => {
    const m = scrollbarMetrics(50, 500, 34, 44);
    expect(m.travel).toBeGreaterThan(0);
    expect(m.thumbHeight).toBeLessThan(34);
    expect(thumbScroll(34, .5, m)).toBe(450);
    expect(scrollbarMetrics(500, 500, 480).travel).toBe(0);
  });

  it('pages toward a track click, never beyond its thumb position', () => {
    const m = scrollbarMetrics(200, 2000, 184);
    const y = m.travel * .8 + m.thumbHeight;
    expect(trackPageTarget(y, 0, 200, m)).toBe(175);
    const target = thumbScroll(y, 1, m);
    expect(trackPageTarget(y, target - 20, 200, m)).toBeCloseTo(target);
    expect(trackPageTarget(y, target, 200, m)).toBeCloseTo(target);
    expect(trackPageTarget(0, 1000, 200, m)).toBe(825);
  });

  it('supports both page keys, space and shift-space as well as endpoints', () => {
    expect(pageScrollStep(160)).toBe(140);
    expect(pageScrollStep(452)).toBe(412);
    expect(keyScrollTarget(' ', false, 200, 300, 1000)).toBe(462.5);
    expect(keyScrollTarget(' ', true, 200, 300, 1000)).toBe(0);
    expect(keyScrollTarget('PageDown', false, 900, 300, 1000)).toBe(1000);
    expect(keyScrollTarget('PageUp', false, 800, 300, 1000)).toBe(537.5);
    expect(keyScrollTarget('ArrowUp', false, 100, 300, 1000)).toBe(60);
    expect(keyScrollTarget('Home', false, 100, 300, 1000)).toBe(0);
    expect(keyScrollTarget('End', false, 100, 300, 1000)).toBe(1000);
    expect(keyScrollTarget('Escape', false, 100, 300, 1000)).toBeUndefined();
  });
});

import { recordThumbSample, thumbReleaseVelocity, thumbInertiaAt, type ThumbSample } from '../../src/utils/overlayScrollbar';

describe('touch thumb momentum', () => {
  it('uses recent gesture velocity, rejects taps and releases after a pause', () => {
    const samples: ThumbSample[] = [];
    recordThumbSample(samples, 10, 0);
    recordThumbSample(samples, 22, 40);
    recordThumbSample(samples, 34, 80);
    expect(thumbReleaseVelocity(samples, 80)).toBeCloseTo(.3);
    expect(thumbReleaseVelocity(samples, 110)).toBeGreaterThan(0);
    expect(thumbReleaseVelocity(samples, 180)).toBe(0);
    expect(thumbReleaseVelocity([{ position: 10, time: 0 }, { position: 11, time: 40 }], 40)).toBe(0);
    expect(thumbReleaseVelocity([{ position: 50, time: 0 }, { position: 20, time: 30 }], 30)).toBeLessThan(0);
  });
  it('decelerates over real time, preserves direction and never crosses an endpoint', () => {
    const first = thumbInertiaAt(30, .2, 100, 300);
    const second = thumbInertiaAt(30, .2, 200, 300);
    const third = thumbInertiaAt(30, .2, 300, 300);
    expect(second.position).toBeGreaterThan(first.position);
    expect(second.position - first.position).toBeGreaterThan(third.position - second.position);
    expect(thumbInertiaAt(30, .2, 1500, 300).done).toBe(true);
    expect(thumbInertiaAt(290, .9, 100, 300)).toEqual({ position: 300, done: true });
    expect(thumbInertiaAt(5, -.9, 100, 300)).toEqual({ position: 0, done: true });
  });
});
