// Two bars at 64 bpm. The six voicings and the four bell patterns meet on
// different downbeats until the phrase resolves after twelve changes.
const BEAT = 60 / 64;
const PHRASE = BEAT * 8;
const harmonies = [
  [38, 45, 54, 64], // D add9
  [35, 47, 54, 62], // B minor
  [31, 43, 54, 59], // G maj7
  [38, 45, 52, 57], // D sus2
  [40, 47, 55, 62], // E minor 7
  [33, 45, 52, 62], // A sus4
] as const;
const bells = [
  [[0, 69], [2.5, 64], [6, 62]],
  [[1, 62], [4, 59]],
  [[1.5, 74], [3, 69], [5.5, 71]],
  [[3.5, 64]],
] as const;
const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** Optional, entirely synthesized. No downloads or work on the animation loop. */
export class AmbientScore {
  private readonly bus: GainNode;
  private readonly voices = new Set<OscillatorNode>();
  private readonly field: AudioNode[];
  private timer?: number;
  private beat = 0;
  private next: number;
  private stopped = false;

  constructor(private readonly context: AudioContext, target: AudioNode) {
    this.bus = context.createGain();
    this.bus.gain.setValueAtTime(0, context.currentTime);
    this.bus.gain.linearRampToValueAtTime(1, context.currentTime + .45);
    this.bus.connect(target);
    // Place the fundamentals and their detuned companions slightly apart.
    this.field = [-.42, .42].map((pan) => {
      if (typeof context.createStereoPanner !== 'function') return this.bus;
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      panner.connect(this.bus);
      return panner;
    });
    this.next = context.currentTime + .04;
    this.schedule();
  }

  private schedule = () => {
    if (this.stopped) return;
    if (this.next - this.context.currentTime > 2.05) {
      this.resume();
      return;
    }
    // Schedule ahead in audio time. If the machine slept, skip the gap instead
    // of playing a backlog of notes when the event loop becomes available.
    const start = Math.max(this.next, this.context.currentTime + .02);
    const chord = harmonies[this.beat % harmonies.length]!;
    const melody = bells[this.beat % bells.length]!;
    chord.forEach((note, part) => {
      const hz = frequency(note);
      const side = part % 2;
      const level = part === 0 ? .112 : .071;
      this.voice(hz, start + part * .14, 2.2, PHRASE + 3.8, level, side);
      // A slightly detuned companion breathes against the sustained note.
      this.voice(hz * 1.002, start + .28, 3.4, PHRASE + 3, level * .48, 1 - side);
    });
    melody.forEach(([offset, note], i) => {
      const hz = frequency(note);
      const time = start + offset * BEAT + .2;
      const side = (this.beat + i) % 2;
      this.voice(hz, time, .085, 4.5, .093, side);
      this.voice(hz * 2.004, time, .036, 1.4, .018, side);
      this.voice(hz, time + .75 * BEAT, .16, 4.6, .024, 1 - side);
    });
    this.beat++;
    this.next = start + PHRASE;
    this.resume();
  };

  pause() {
    window.clearTimeout(this.timer);
  }

  resume() {
    this.pause();
    if (!this.stopped) {
      this.timer = window.setTimeout(this.schedule, Math.max(0, this.next - this.context.currentTime - 2) * 1000);
    }
  }

  private voice(hz: number, start: number, attack: number, duration: number, gain: number, side: number) {
    const tone = this.context.createOscillator();
    const volume = this.context.createGain();
    tone.frequency.value = hz;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(gain, start + attack);
    if (attack > 1) volume.gain.linearRampToValueAtTime(gain * .6, start + PHRASE - 1);
    volume.gain.exponentialRampToValueAtTime(.00001, start + duration);
    tone.connect(volume);
    volume.connect(this.field[side]!);
    tone.onended = () => {
      tone.disconnect();
      volume.disconnect();
      this.voices.delete(tone);
      if (this.stopped && !this.voices.size) this.disconnect();
    };
    this.voices.add(tone);
    tone.start(start);
    tone.stop(start + duration + .01);
  }

  stop(fade = .45) {
    if (this.stopped) return;
    this.stopped = true;
    this.pause();
    const now = this.context.currentTime;
    const level = this.bus.gain.value;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setValueAtTime(level, now);
    this.bus.gain.linearRampToValueAtTime(0, now + fade);
    for (const tone of this.voices) tone.stop(now + fade + .01);
    if (!fade || !this.voices.size) this.disconnect();
  }

  private disconnect() {
    this.field.forEach(node => node.disconnect());
    this.bus.disconnect();
  }
}
