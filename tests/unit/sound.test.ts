import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SoundEngine } from '../../src/audio/soundEngine';

const parameter = () => ({
  value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(),
  linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn(),
});
const node = () => ({ connect: vi.fn(), disconnect: vi.fn() });
const oscillator = () => ({
  ...node(), frequency: parameter(), start: vi.fn(), stop: vi.fn(), addEventListener: vi.fn(),
});

describe('portfolio audio', () => {
  const activation = { isActive: false };
  let engine: SoundEngine;
  let clock = 0;
  const context = {
    get currentTime() { return clock; },
    state: 'running',
    createBiquadFilter: () => ({ ...node(), frequency: parameter(), Q: parameter() }),
    createGain: () => ({ ...node(), gain: parameter() }),
    createOscillator: vi.fn(oscillator),
    suspend: vi.fn(async () => { context.state = 'suspended'; }),
    resume: vi.fn(async () => { context.state = 'running'; }),
    close: vi.fn(async () => { context.state = 'closed'; }),
  };
  const AudioContext = vi.fn(function () { return context; });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('navigator', { userActivation: activation });
    vi.stubGlobal('window', { AudioContext, setTimeout, clearTimeout });
    context.state = 'running';
    clock = 0;
    activation.isActive = true;
    engine = new SoundEngine();
  });

  afterEach(() => {
    engine.dispose();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it('does not create an audio context until a gesture, and unlocking alone never plays music', () => {
    activation.isActive = false;
    engine.play('select');
    expect(engine.setMusicEnabled(true)).toBe(false);
    expect(AudioContext).not.toHaveBeenCalled();
    activation.isActive = true;
    expect(engine.unlock()).toBe(true);
    expect(context.createOscillator).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps only one scheduler, pauses while hidden and releases the voices on fade-out', async () => {
    engine.setMusicEnabled(true);
    const initial = context.createOscillator.mock.calls.length;
    expect(initial).toBeGreaterThan(0);
    engine.setMusicEnabled(true);
    expect(context.createOscillator).toHaveBeenCalledTimes(initial);
    expect(vi.getTimerCount()).toBe(1);
    engine.setHidden(true);
    expect(context.suspend).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    engine.play('hit');
    expect(context.createOscillator).toHaveBeenCalledTimes(initial);
    engine.setHidden(false);
    await Promise.resolve();
    expect(context.resume).toHaveBeenCalled();
    clock = 6;
    vi.advanceTimersByTime(6000);
    expect(context.createOscillator.mock.calls.length).toBeGreaterThan(initial);
    engine.setMusicEnabled(false);
    expect(vi.getTimerCount()).toBe(0);
    for (const tone of context.createOscillator.mock.results) {
      const stop = tone.value.stop.mock.lastCall[0];
      expect(stop).toBeGreaterThan(clock);
      expect(stop).toBeLessThan(clock + .5);
    }
  });

  it('limits repeated input sounds and releases the shared context on disposal', () => {
    engine.play('select');
    const count = context.createOscillator.mock.calls.length;
    expect(count).toBeGreaterThan(0);
    engine.play('select');
    expect(context.createOscillator).toHaveBeenCalledTimes(count);
    clock = .1;
    engine.play('select');
    expect(context.createOscillator).toHaveBeenCalledTimes(count * 2);
    engine.setMusicEnabled(true);
    engine.dispose();
    expect(context.close).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
    expect(engine.setMusicEnabled(true)).toBe(false);
  });
});
