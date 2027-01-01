import { ModuleEngine } from '$lib/engine/Module.js';

/**
 * OverdriveEngine — soft clipping after an op-amp drive with diodes in its feedback
 * loop, in two voices. Open follows the King side of a King of Tone, Warm its
 * Bluesbreaker side.
 *
 * Chain: in → tightening highpass → mid push → drive → WaveShaper (asymmetric soft
 * clip, 4× oversampled) → lowpass (Tone) → peaking (Presence) → [gentle compressor,
 * Warm only] → level → out. Out of circuit, the sound goes round it all.
 *
 * It answers touch by itself: the curve depends on level, so playing softer, or turning
 * down whatever comes before, cleans it up.
 */

export type DriveVoice = 'open' | 'warm';
export type Clip = 'soft' | 'medium' | 'hard';

interface Voicing {
  /** Mid emphasis before clipping, in dB. */
  midPush: number;
  /** How steep the curve is, above and below zero. */
  clip: Record<Clip, [number, number]>;
  /** What Tone sweeps, in Hz. */
  tone: [number, number];
  /** The most the sound is multiplied by before it clips. */
  mostDrive: number;
}

const VOICINGS: Record<DriveVoice, Voicing> = {
  open: {
    midPush: 0,
    clip: { soft: [1.15, 1.0], medium: [2.4, 1.7], hard: [4.5, 3.4] },
    tone: [800, 8000],
    mostDrive: 30,
  },
  warm: {
    midPush: 3,
    clip: { soft: [1.1, 1.0], medium: [2.0, 1.5], hard: [3.8, 3.0] },
    tone: [650, 6500],
    mostDrive: 22,
  },
};

/** How far the sound is multiplied at a place on the Gain knob, which has more room at the quiet end. */
export const driveAt = (gain: number, voice: DriveVoice): number => 1 + gain * gain * (VOICINGS[voice].mostDrive - 1);

function clipCurve([above, below]: [number, number]): Float32Array<ArrayBuffer> {
  const n = 2048;
  return Float32Array.from({ length: n }, (_, i) => {
    const x = (i / (n - 1)) * 2 - 1;
    return Math.tanh((x >= 0 ? above : below) * x);
  });
}

interface Nodes {
  input: GainNode;
  midPush: BiquadFilterNode;
  drive: GainNode;
  shaper: WaveShaperNode;
  tone: BiquadFilterNode;
  presence: BiquadFilterNode;
  /** The two ways on from there: straight, or through the compressor. */
  straight: GainNode;
  squeezed: GainNode;
  level: GainNode;
  wet: GainNode;
  dry: GainNode;
}

export class OverdriveEngine extends ModuleEngine {
  private ctx: AudioContext | null = null;
  private nodes: Nodes | null = null;
  private all: AudioNode[] = [];

  private voice: DriveVoice = 'open';
  private clip: Clip = 'medium';
  private gain = 0.3;
  private tone = 0.5;
  private presence = 0.3;
  private level = 0.6;
  private engaged = true;

  create(ctx: AudioContext): void {
    this.ctx = ctx;
    const filter = (type: BiquadFilterType, frequency: number, Q: number) => new BiquadFilterNode(ctx, { type, frequency, Q });
    const gain = (value = 1) => new GainNode(ctx, { gain: value });

    const output = gain();
    const tighten = filter('highpass', 90, 0.7);
    const squeeze = new DynamicsCompressorNode(ctx, { ratio: 2, threshold: -30, knee: 15, attack: 0.01, release: 0.15 });
    const n: Nodes = this.nodes = {
      input: gain(),
      midPush: filter('peaking', 650, 1),
      drive: gain(),
      shaper: new WaveShaperNode(ctx, { oversample: '4x' }),
      tone: filter('lowpass', 2500, 0.6),
      presence: filter('peaking', 1100, 0.9),
      straight: gain(), squeezed: gain(0), level: gain(), wet: gain(), dry: gain(0),
    };
    n.input.connect(tighten).connect(n.midPush).connect(n.drive).connect(n.shaper).connect(n.tone).connect(n.presence);
    n.presence.connect(n.straight).connect(n.level);
    n.presence.connect(squeeze).connect(n.squeezed).connect(n.level);
    n.level.connect(n.wet).connect(output);
    n.input.connect(n.dry).connect(output);

    // ±1 of control swings the drive by 8 times, and the level by 0.4
    const gainCv = gain(8);
    gainCv.connect(n.drive.gain);
    const levelCv = gain(0.4);
    levelCv.connect(n.level.gain);

    this.all = [...Object.values(n), tighten, squeeze, gainCv, levelCv, output];
    this.applyClip();
    this.applyAll();

    this.registerInputNode('audio_in', n.input);
    this.registerInputNode('gain_cv', gainCv);
    this.registerInputNode('level_cv', levelCv);
    this.registerOutputNode('audio_out', output);
  }

  private glide(param: AudioParam, to: number, seconds = 0.02): void {
    param.setTargetAtTime(to, this.ctx!.currentTime, seconds);
  }

  /** Only when it changes, as a new curve can click. */
  private applyClip(): void {
    if (this.nodes) this.nodes.shaper.curve = clipCurve(VOICINGS[this.voice].clip[this.clip]);
  }

  private applyAll(): void {
    const n = this.nodes;
    if (!n) return;
    const { midPush, tone: [low, high] } = VOICINGS[this.voice];
    const warm = this.voice === 'warm';
    n.midPush.gain.value = midPush;
    this.glide(n.drive.gain, driveAt(this.gain, this.voice));
    this.glide(n.tone.frequency, low * (high / low) ** this.tone);
    this.glide(n.presence.gain, this.presence * 7);
    this.glide(n.straight.gain, warm ? 0 : 1, 0.005);
    this.glide(n.squeezed.gain, warm ? 1 : 0, 0.005);
    this.glide(n.level.gain, this.level * 0.9);
    this.glide(n.wet.gain, this.engaged ? 1 : 0, 0.005);
    this.glide(n.dry.gain, this.engaged ? 0 : 1, 0.005);
  }

  protected applyParameter(name: string, value: number | string): void {
    if (name === 'voice') this.voice = value as DriveVoice;
    else if (name === 'clip') this.clip = value as Clip;
    else if (name === 'engaged') this.engaged = (value as number) > 0.5;
    else if (name === 'gain' || name === 'tone' || name === 'presence' || name === 'level') this[name] = value as number;
    if (name === 'voice' || name === 'clip') this.applyClip();
    this.applyAll();
  }

  getAnalyserNode(): AnalyserNode | null {
    return null;
  }

  destroy(): void {
    for (const node of this.all) node.disconnect();
    this.all = [];
    this.nodes = null;
    this.ctx = null;
    this.inputNodes.clear();
    this.outputNodes.clear();
  }
}
