import { ModuleEngine } from '$lib/engine/Module.js';
import { isBare, ring, type RoomName } from './rooms.js';

/**
 * RoomEngine — a convolver, with a room worked out from its settings.
 *
 *   in ─┬─ dry ──────────────────────────┬─ out
 *       └─ convolver ─ dark ─ wet ─ engaged ─┘
 *
 * Hall, studio and plate follow Fender's Hammertone reverb. There are no trails: out of
 * circuit, the tail is cut. A new room takes a moment to work out, so it waits until the
 * hand is still, and nothing can modulate it.
 */

/** Work a room out once its settings have been still this long, in ms. */
const STILL = 100;
/** Wet all the way up is a little more than the sound itself. */
const WETTEST = 1.4;

export class RoomEngine extends ModuleEngine {
  private ctx: AudioContext | null = null;
  private nodes: ReturnType<RoomEngine['build']> | null = null;

  private room: RoomName = 'hall';
  private decay = 2.5;
  private damp = 0.5;
  private dry = 1;
  private wet = 0.35;
  private dark = false;
  private engaged = true;
  private soon: ReturnType<typeof setTimeout> | undefined;

  create(ctx: AudioContext): void {
    this.ctx = ctx;
    const n = this.nodes = this.build(ctx);
    this.applyAll();
    this.fill();
    this.registerInputNode('audio_in', n.input);
    this.registerInputNode('wet_cv', n.wetCv);
    this.registerOutputNode('audio_out', n.output);
  }

  private build(ctx: AudioContext) {
    const gain = (value = 1) => new GainNode(ctx, { gain: value });
    const n = {
      input: gain(), output: gain(), dry: gain(),
      convolver: new ConvolverNode(ctx),
      dark: new BiquadFilterNode(ctx, { type: 'lowpass', Q: 0.5 }),
      wet: gain(0), engaged: gain(),
      wetCv: gain(0.6),
    };
    n.input.connect(n.dry).connect(n.output);
    n.input.connect(n.convolver).connect(n.dark).connect(n.wet).connect(n.engaged).connect(n.output);
    n.wetCv.connect(n.wet.gain);
    return n;
  }

  private fill(): void {
    if (!this.ctx || !this.nodes) return;
    const { sampleRate } = this.ctx;
    const sides = [0, 1].map(() => ring(this.room, this.decay, this.damp, sampleRate));
    const buffer = new AudioBuffer({ numberOfChannels: 2, length: sides[0].length, sampleRate });
    sides.forEach((side, i) => buffer.copyToChannel(side, i));
    this.nodes.convolver.buffer = buffer;
  }

  private applyAll(): void {
    const n = this.nodes;
    if (!n || !this.ctx) return;
    const glide = (param: AudioParam, to: number, seconds = 0.02) => param.setTargetAtTime(to, this.ctx!.currentTime, seconds);
    // A bare room's own sound has no top to take off
    n.dark.frequency.value = this.dark ? 2800 : isBare(this.room) ? this.ctx.sampleRate / 2 : 12000;
    glide(n.wet.gain, this.wet * WETTEST);
    glide(n.dry.gain, this.engaged ? this.dry : 1);
    glide(n.engaged.gain, this.engaged ? 1 : 0, 0.005);
  }

  protected applyParameter(name: string, value: number | string): void {
    if (name === 'room') this.room = value as RoomName;
    else if (name === 'engaged') this.engaged = (value as number) > 0.5;
    else if (name === 'dark') this.dark = (value as number) > 0.5;
    else if (name === 'decay' || name === 'damp' || name === 'dry' || name === 'wet') this[name] = value as number;
    this.applyAll();
    if (name === 'room' || name === 'decay' || name === 'damp') {
      clearTimeout(this.soon);
      this.soon = setTimeout(() => this.fill(), STILL);
    }
  }

  getAnalyserNode(): AnalyserNode | null {
    return null;
  }

  destroy(): void {
    clearTimeout(this.soon);
    for (const node of Object.values(this.nodes ?? {})) node.disconnect();
    this.nodes = null;
    this.ctx = null;
    this.inputNodes.clear();
    this.outputNodes.clear();
  }
}
