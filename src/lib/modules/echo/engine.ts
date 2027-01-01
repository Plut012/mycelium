import { ModuleEngine } from '$lib/engine/Module.js';

/**
 * EchoEngine — a delay line with a voice in its feedback loop.
 *
 *   in ─┬─ dry ───────────────────────────────────────────┬─ out
 *       └─ send ─ delay ─ tone ─ voice ─┬─ wet ─ engaged ─┘
 *                   └──── feedback ─────┘
 *
 * The voice sits inside the loop, so what it does to a repeat it does again to the next:
 *  - clean: a straight wire
 *  - warm:  mild saturation and a fixed 3.5 kHz lowpass, as bucket-brigade chips have
 *  - radio: a bandpass and a staircase, for a small wireless with a bad valve
 *
 * Time is the beat, and Beat picks the part of it you hear. Changes glide, so the pitch
 * swoops as tape does. The voices and the tap follow the Walrus ARP-87.
 */

export type EchoVoice = 'clean' | 'warm' | 'radio';
export type Beat = keyof typeof BEATS;

/** How much of a beat each setting is. */
export const BEATS = { '1/4': 1, '1/8d': 0.75, '1/8': 0.5, '1/16d': 0.375, '1/16': 0.25 };

/** Taps further apart than this aren't the same rhythm, in seconds. */
const TAPS = { closest: 0.1, furthest: 2 };
const LONGEST = 2;

/** Nothing in the loop may grow past this, however it is fed. */
const CEILING = 4;

function curveOf(shape: (x: number) => number): Float32Array<ArrayBuffer> {
  const n = 1024;
  return Float32Array.from({ length: n }, (_, i) => shape((i / (n - 1)) * 2 - 1));
}

export class EchoEngine extends ModuleEngine {
  private ctx: AudioContext | null = null;
  private nodes: ReturnType<EchoEngine['build']> | null = null;

  private time = 0.5;
  private beat: Beat = '1/4';
  private voice: EchoVoice = 'clean';
  private repeats = 0.4;
  private tone = 0.6;
  private wobble = 0.2;
  private dry = 1;
  private wet = 0.5;
  private trails = true;
  private engaged = true;

  /**
   * Feedback past unity, for as long as its switch is thrown. It's something you do and
   * not a setting, so it isn't kept: a wall always opens with it off.
   */
  private runaway = false;
  private lastTap = -Infinity;

  create(ctx: AudioContext): void {
    this.ctx = ctx;
    const n = this.nodes = this.build(ctx);
    this.applyAll();
    this.registerInputNode('audio_in', n.input);
    this.registerInputNode('time_cv', n.timeCv);
    this.registerInputNode('repeats_cv', n.repeatsCv);
    this.registerInputNode('wobble_cv', n.wobbleCv);
    this.registerOutputNode('audio_out', n.output);
  }

  private build(ctx: AudioContext) {
    const gain = (value = 1) => new GainNode(ctx, { gain: value });
    const n = {
      input: gain(), output: gain(), dry: gain(), send: gain(),
      delay: new DelayNode(ctx, { maxDelayTime: LONGEST }),
      tone: new BiquadFilterNode(ctx, { type: 'lowpass', Q: 0.4 }),
      clean: gain(0), warm: gain(0), radio: gain(0), voiced: gain(),
      saturate: new WaveShaperNode(ctx, { curve: curveOf((x) => Math.tanh(1.5 * x)) }),
      dull: new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 3500 }),
      band: new BiquadFilterNode(ctx, { type: 'bandpass', frequency: 1200 }),
      crush: new WaveShaperNode(ctx, { curve: curveOf((x) => Math.round(x * 12) / 12) }),
      // Both ways back are turned down by the ceiling, and their curves turn them up again
      feedback: gain(0), ceiling: new WaveShaperNode(ctx, { curve: curveOf((x) => x * CEILING) }),
      swell: gain(0), swelling: new WaveShaperNode(ctx, { curve: curveOf((x) => Math.tanh(x * CEILING)) }),
      wet: gain(), engaged: gain(),
      wobble: new OscillatorNode(ctx, { frequency: 0.45 }), depth: gain(0),
      timeCv: gain(0.25), repeatsCv: gain(0.5 / CEILING), wobbleCv: gain(), wobbleCvDepth: gain(0.004), wobbleCvBand: gain(3),
    };
    n.input.connect(n.dry).connect(n.output);
    n.input.connect(n.send).connect(n.delay).connect(n.tone);
    n.tone.connect(n.clean).connect(n.voiced);
    n.tone.connect(n.saturate).connect(n.dull).connect(n.warm).connect(n.voiced);
    n.tone.connect(n.band).connect(n.crush).connect(n.radio).connect(n.voiced);
    n.voiced.connect(n.feedback).connect(n.ceiling).connect(n.delay);
    n.voiced.connect(n.swell).connect(n.swelling).connect(n.delay);
    n.voiced.connect(n.wet).connect(n.engaged).connect(n.output);

    n.wobble.connect(n.depth).connect(n.delay.delayTime);
    n.wobble.start();
    // ±1 of control: 250 ms of time, half of Repeats, and Wobble both ways it works
    n.timeCv.connect(n.delay.delayTime);
    n.repeatsCv.connect(n.feedback.gain);
    n.wobbleCv.connect(n.wobbleCvDepth).connect(n.depth.gain);
    n.wobbleCv.connect(n.wobbleCvBand).connect(n.band.Q);
    return n;
  }

  // ── Tapping and running away ──────────────────────────────────────────────

  /** Two of these in time set the beat. */
  tap(): void {
    const now = performance.now() / 1000;
    const apart = now - this.lastTap;
    this.lastTap = now;
    if (apart >= TAPS.closest && apart <= TAPS.furthest) this.setParameter('time', apart);
  }

  setRunaway(on: boolean): void {
    this.runaway = on;
    this.applyAll();
  }

  isRunaway(): boolean {
    return this.runaway;
  }

  /** From one repeat to the next, in seconds. */
  getDelay(): number {
    return this.time * BEATS[this.beat];
  }

  // ── Settings ──────────────────────────────────────────────────────────────

  private glide(param: AudioParam, to: number, seconds = 0.02): void {
    param.setTargetAtTime(to, this.ctx!.currentTime, seconds);
  }

  private applyAll(): void {
    const n = this.nodes;
    if (!n || !this.ctx) return;
    for (const voice of ['clean', 'warm', 'radio'] as const) n[voice].gain.value = voice === this.voice ? 1 : 0;
    this.glide(n.delay.delayTime, this.getDelay(), 0.03);
    // All the way up it lets everything through
    this.glide(n.tone.frequency, Math.min(800 * 30 ** this.tone, this.ctx.sampleRate / 2));
    // A radio has no wobble, so there the knob opens its band instead
    const radio = this.voice === 'radio';
    this.glide(n.depth.gain, radio ? 0 : this.wobble * 0.006);
    if (radio) this.glide(n.band.Q, 0.4 + (1 - this.wobble) * 5);

    const runs = this.runaway && this.engaged;
    this.glide(n.feedback.gain, runs ? 0 : (this.repeats * 1.05) / CEILING, 0.05);
    this.glide(n.swell.gain, runs ? 1.08 / CEILING : 0, 0.05);

    this.glide(n.dry.gain, this.engaged ? this.dry : 1);
    this.glide(n.wet.gain, this.wet);
    this.glide(n.send.gain, this.engaged ? 1 : 0, 0.005);
    this.glide(n.engaged.gain, this.engaged || this.trails ? 1 : 0, 0.005);
  }

  protected applyParameter(name: string, value: number | string): void {
    if (name === 'beat') this.beat = value as Beat;
    else if (name === 'voice') this.voice = value as EchoVoice;
    else if (name === 'engaged') this.engaged = (value as number) > 0.5;
    else if (name === 'trails') this.trails = (value as number) > 0.5;
    else if (name === 'time' || name === 'repeats' || name === 'tone' || name === 'wobble' || name === 'dry' || name === 'wet') this[name] = value as number;
    this.applyAll();
  }

  getAnalyserNode(): AnalyserNode | null {
    return null;
  }

  destroy(): void {
    this.nodes?.wobble.stop();
    for (const node of Object.values(this.nodes ?? {})) node.disconnect();
    this.nodes = null;
    this.ctx = null;
    this.inputNodes.clear();
    this.outputNodes.clear();
  }
}
