import { ModuleEngine } from '$lib/engine/Module.js';

/** Whether anything is being heard: still asking for permission, listening, or turned down. */
export type Mic = 'asking' | 'live' | 'refused';

/**
 * Captures microphone/line input via getUserMedia.
 * It asks for permission once the mains are on; the user may deny it.
 * If denied, the output is silent — no crash.
 */
export class AudioInputEngine extends ModuleEngine {
  private gainNode: GainNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private currentGain = 1;
  private mic: Mic = 'asking';
  private onChange: ((mic: Mic) => void) | null = null;

  create(ctx: AudioContext): void {
    this.gainNode = ctx.createGain();
    this.gainNode.gain.value = this.currentGain;

    this.analyser = ctx.createAnalyser();
    this.gainNode.connect(this.analyser);

    this.registerOutputNode('audio_out', this.gainNode);

    if (ctx.state === 'running') this.ask(ctx);
    else ctx.addEventListener('statechange', () => this.ask(ctx), { once: true });
  }

  private ask(ctx: AudioContext): void {
    if (!this.gainNode) return; // removed before the mains came on
    navigator.mediaDevices
      .getUserMedia({ audio: true, video: false })
      .then((stream) => {
        this.stream = stream;
        if (!this.gainNode) return stream.getTracks().forEach((t) => t.stop()); // removed while it asked
        this.sourceNode = ctx.createMediaStreamSource(stream);
        this.sourceNode.connect(this.gainNode);
        this.setMic('live');
        stream.getAudioTracks()[0]?.addEventListener('ended', () => this.setMic('refused')); // unplugged
      })
      .catch(() => this.setMic('refused')); // and silent
  }

  private setMic(mic: Mic): void {
    this.mic = mic;
    this.onChange?.(mic);
  }

  /** Be told now, and whenever it changes. Returns what stops it. */
  onMic(listener: (mic: Mic) => void): () => void {
    this.onChange = listener;
    listener(this.mic);
    return () => { this.onChange = null; };
  }

  protected applyParameter(name: string, value: number | string): void {
    if (name === 'gain') {
      this.currentGain = value as number;
      if (this.gainNode) this.gainNode.gain.value = value as number;
    }
  }

  getAnalyserNode(): AnalyserNode | null {
    return this.analyser;
  }

  destroy(): void {
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.gainNode) {
      this.gainNode.disconnect();
      this.gainNode = null;
    }
    this.analyser = null;
    this.inputNodes.clear();
    this.outputNodes.clear();
  }
}
