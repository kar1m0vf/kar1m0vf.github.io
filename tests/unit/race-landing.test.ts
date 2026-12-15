import { describe, expect, it } from 'vitest';
import { passageTrajectory } from '../../src/components/thread/passageTrajectory';
import { raceLanding } from '../../src/components/thread/raceLanding';

const landing = (p: number, labTop = (1 - p) * 864) =>
  raceLanding(p, passageTrajectory(p, 1), 1, 1280, 720,
    { left: 619, top: labTop + 264, width: 560, height: 224 }, labTop);

describe('the last tunnel ring becomes the RaceFlow origin', () => {
  it('survives the camera reset and retraces the map in reverse', () => {
    const stops = [.56, .63, .67, .71, .77, .78, .85, .875, .94, .99];
    expect(stops.map(p => landing(p))).toEqual([...stops].reverse().map(p => landing(p)).reverse());
    expect(landing(.779999)?.lens).toBe(landing(.78)?.lens);
    expect(landing(.77)?.gain).toBe(1);
    expect(landing(.77)?.rim).toBe(1);
    expect(landing(.77)?.labels).toBe(0);
  });

  it('locks the live map before finishing the route and the wait readout', () => {
    expect(landing(.85)?.projection).toBe('translate3d(0.00px,0.00px,0) scale(1.0000)');
    expect(landing(.85)?.square).toBe(1);
    expect(landing(.9)?.trace).toBeGreaterThan(.5);
    expect(landing(.9)?.station).toBe(0);
    expect(landing(.96)?.trace).toBe(1);
    expect(landing(.988)?.readout).toBe(1);
    expect(landing(.99)).toBeNull();
    expect(landing(.3)).toBeNull();
  });

  it('skips projection for a hidden or offscreen instrument', () => {
    for (const width of [0, 560]) {
      const box = { left: 20, top: 350, width, height: 224 };
      expect(raceLanding(.77, passageTrajectory(.77, .5), .5, 844, 390, box, 82)).toBeNull();
    }
  });
});
