import { ModuleEngine } from '$lib/engine/Module.js';

export class FilterEngine extends ModuleEngine {
  private filter: BiquadFilterNode | null = null;
  /** Passes the cutoff CV on unchanged, so the front can see where it stands. */
  private cv: GainNode | null = null;
  private cvTap: AnalyserNode | null = null;
  /** Never heard. It's set like the real one, CV and all, and asked for its curve. */
  private twin: BiquadFilterNode | null = null;
  private currentFrequency = 1000;
  private currentQ = 1;
  private currentType: BiquadFilterType = 'lowpass';

  create(ctx: AudioContext): void {
    this.filter = ctx.createBiquadFilter();
    this.filter.frequency.value = this.currentFrequency;
    this.filter.Q.value = this.currentQ;
    this.filter.type = this.currentType;

    this.cv = ctx.createGain();
    this.cv.connect(this.filter.frequency);
    this.cvTap = ctx.createAnalyser();
    this.cvTap.fftSize = 256;
    this.cv.connect(this.cvTap);
    this.twin = ctx.createBiquadFilter();

    this.registerInputNode('audio_in', this.filter);
    this.registerInputNode('cutoff_cv', this.cv);
    this.registerOutputNode('audio_out', this.filter);
  }

  protected applyParameter(name: string, value: number | string): void {
    switch (name) {
      case 'frequency':
        this.currentFrequency = value as number;
        if (this.filter) this.filter.frequency.value = value as number;
        break;
      case 'Q':
        this.currentQ = value as number;
        if (this.filter) this.filter.Q.value = value as number;
        break;
      case 'type':
        this.currentType = value as BiquadFilterType;
        if (this.filter) this.filter.type = value as BiquadFilterType;
        break;
    }
  }

  getAnalyserNode(): AnalyserNode | null {
    return null;
  }

  private moment = new Float32Array(256);

  /** How much of each pitch gets through just now. 1 is unchanged. */
  getResponse(pitches: Float32Array<ArrayBuffer>): Float32Array {
    const gains = new Float32Array(pitches.length);
    if (!this.twin || !this.cvTap) return gains;
    this.cvTap.getFloatTimeDomainData(this.moment);
    const { twin } = this;
    twin.type = this.currentType;
    twin.Q.value = this.currentQ;
    twin.frequency.value = Math.max(0, Math.min(twin.frequency.maxValue, this.currentFrequency + this.moment.at(-1)!));
    twin.getFrequencyResponse(pitches, gains, new Float32Array(pitches.length));
    return gains;
  }

  destroy(): void {
    if (this.filter) {
      this.filter.disconnect();
      this.filter = null;
    }
    this.cv?.disconnect();
    this.cv = this.cvTap = this.twin = null;
    this.inputNodes.clear();
    this.outputNodes.clear();
  }
}
