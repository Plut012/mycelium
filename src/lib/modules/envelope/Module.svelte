<script lang="ts">
  import { Dial, followInView, Glass, Plate, type MachineProps } from '$lib/ui/machine/index.js';
  import type { EnvelopeEngine } from './engine.js';
  import { envelopeManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<EnvelopeEngine> = $props();

  let attack = $state(engine.getParameter<number>('attack'));
  let decay = $state(engine.getParameter<number>('decay'));
  let sustain = $state(engine.getParameter<number>('sustain'));
  let release = $state(engine.getParameter<number>('release'));

  /** Only whole seconds, so the numbers of neighbours don't run together. */
  const whole = (v: number) => (v % 1 > 0.01 ? '' : String(Math.round(v)));

  // The shape runs left to right in time. Holding has no length of its own, so it
  // gets a fixed share, marked as a break.
  const HOLD = 18; // percent of the width
  const LEFT = 3;
  const perSecond = $derived((100 - 2 * LEFT - HOLD) / (attack + decay + release));
  const peakAt = $derived(LEFT + attack * perSecond);
  const holdAt = $derived(peakAt + decay * perSecond);
  const y = (level: number) => 90 - 76 * level;
  const shape = $derived(`M${LEFT} ${y(0)} L${peakAt} ${y(1)} L${holdAt} ${y(sustain)} H${holdAt + HOLD} L${100 - LEFT} ${y(0)}`);

  // The bead is the envelope itself: its height is measured from what goes out
  let glass: HTMLElement;
  let bead = $state({ x: LEFT, y: y(0) });

  $effect(() => {
    const source = powered ? engine.getAnalyserNode() : null;
    if (!source) return;
    const samples = new Float32Array(source.fftSize);
    return followInView(glass, () => {
      source.getFloatTimeDomainData(samples);
      const level = samples.at(-1)!;
      const gate = engine.getGate();
      let x = LEFT;
      if (gate?.open) {
        const held = gate.seconds - attack - decay;
        x = held < 0 ? LEFT + gate.seconds * perSecond : holdAt + Math.min(1, held) * HOLD;
      } else if (gate && level > 0.002) x = Math.min(100 - LEFT, holdAt + HOLD + gate.seconds * perSecond);
      const next = { x, y: y(level) };
      if (Math.abs(next.x - bead.x) + Math.abs(next.y - bead.y) < 0.05) return false;
      bead = next;
      return true;
    });
  });
</script>

<Plate
  {manifest}
  {...mount}
  maker="Every note's whole life"
  paint="#3d5687"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 30,0 0,58', fill: '#47629a' },
    { points: '0,100 26,42 44,66 74,66 100,100', fill: '#304672' },
  ]}
>
  <div class="face">
    <div class="glass" bind:this={glass}>
      <Glass {powered} label="The envelope's shape, and where it is">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 {y(1)}H100" class="grid" /><path d="M0 {y(0)}H100" class="grid" />
          <path d="{shape}Z" class="under" />
          <path d={shape} class="line" />
          <path d="M{holdAt} {y(sustain)}h{HOLD}" class="hold" />
        </svg>
        <i style:left="{bead.x}%" style:top="{bead.y}%"></i>
      </Glass>
    </div>
    <div class="dials">
      <Dial value={attack} min={0.001} max={2} print={whole} label="Attack" unit=" s" size={60} onChange={(v) => { attack = v; engine.setParameter('attack', v); }} />
      <Dial value={decay} min={0.001} max={2} print={whole} label="Decay" unit=" s" size={60} onChange={(v) => { decay = v; engine.setParameter('decay', v); }} />
      <Dial value={sustain} min={0} max={1} label="Sustain" size={60} metal="steel" onChange={(v) => { sustain = v; engine.setParameter('sustain', v); }} />
      <Dial value={release} min={0.001} max={3} label="Release" unit=" s" size={60} onChange={(v) => { release = v; engine.setParameter('release', v); }} />
    </div>
  </div>
</Plate>

<style>
  .face { display: flex; flex-direction: column; justify-content: space-between; height: 100%; padding: 6px 0 4px; }
  .glass { height: 104px; margin: 0 5px; }
  svg { display: block; width: 100%; height: 100%; }
  path { fill: none; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
  .grid { stroke: rgb(255 217 138 / 0.18); stroke-width: 1; }
  .under { fill: rgb(255 174 46 / 0.2); }
  .line { stroke: #ffe2a0; stroke-width: 2.6; }
  .hold { stroke: #2b1626; stroke-width: 3.4; stroke-dasharray: 4 5; }
  i { position: absolute; width: 15px; height: 15px; margin: -7.5px; border-radius: 50%; border: 2px solid #17142b; background: radial-gradient(circle at 35% 30%, #fff, #ffae2e 60%); }
  .dials { display: flex; justify-content: space-between; }
</style>
