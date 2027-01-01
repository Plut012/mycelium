<script lang="ts">
  import { NOTE_NAMES } from '$lib/music/theory.js';
  import type { NoteSpore } from '$lib/music/notes.js';
  import { Dial, Plate, Readout, type MachineProps } from '$lib/ui/machine/index.js';
  import { bloomRate, bloomZone, type BloomEngine } from './engine.js';
  import { bloomManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<BloomEngine> = $props();

  let time = $state(engine.getParameter<number>('time'));

  const NAMES = { drone: 'Drone', arp: 'Arp', wash: 'Wash' };
  const motion = (v: number) => {
    const rate = bloomRate(v);
    return NAMES[bloomZone(v)] + (rate ? ` ${rate.toFixed(1)} Hz` : '');
  };

  // One petal for each note of the octave. It opens when that note is sent on.
  let sent = $state.raw(engine.getLastEmitted());
  const open = $derived(new Set(powered ? sent?.activeNotes.map((n) => n % 12) : []));
  $effect(() => engine.onSpore('note_out', (data) => { sent = data as unknown as NoteSpore; }));
</script>

<Plate
  {manifest}
  {...mount}
  maker="Breathes for you"
  paint="#2f6b4f"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 52,0 30,34 0,44', fill: '#37795b' },
    { points: '100,100 100,42 72,58 44,100', fill: '#265a42' },
    { points: '0,100 0,72 26,80 44,100', fill: '#265a42' },
  ]}
>
  <div class="face">
    <div class="time">
      <Dial value={time} min={0} max={1} label="Time" format={motion} print={(v) => NAMES[bloomZone(v)]} size={86} onChange={(v) => { time = v; engine.setParameter('time', v); }} />
      <Readout {powered} label="Motion">{motion(time)}</Readout>
    </div>
    <div class="flower">
      <svg viewBox="-77 -77 154 154" role="img" aria-label="Notes being sent">
        {#each NOTE_NAMES as name, pc}
          <g transform="rotate({pc * 30})" class:open={open.has(pc)}>
            <path d="M0 -22 C-17 -38 -15 -62 0 -74 C15 -62 17 -38 0 -22Z" class="shade" transform="rotate({-pc * 30}) translate(4 5) rotate({pc * 30})" />
            <path d="M0 -22 C-17 -38 -15 -62 0 -74 C15 -62 17 -38 0 -22Z" class="petal" />
            <text transform="translate(0 -52) rotate({-pc * 30})" y="4">{name}</text>
          </g>
        {/each}
        <circle r="21" class="heart" /><circle r="13" class="seed" />
      </svg>
      <Readout {powered} label="Sending">{sent?.noteNames.join(' ')}</Readout>
    </div>
  </div>
</Plate>

<style>
  .face { display: grid; grid-template-columns: 138px 1fr; gap: 10px; align-items: end; height: 100%; padding-bottom: 8px; }
  .time { display: grid; gap: 12px; justify-items: center; }
  .time > :global(output) { width: 128px; }
  .flower { display: grid; gap: 10px; }
  svg { display: block; width: 100%; overflow: visible; }
  .shade { fill: rgb(18 14 52 / 0.35); }
  .petal { fill: #7d3450; stroke: #17142b; stroke-width: 1.8; transform-origin: 0 -22px; transform: scale(0.9); transition: transform 0.16s cubic-bezier(0.3, 1.7, 0.5, 1), fill 0.12s; }
  .open .petal { fill: #ffa9cb; transform: scale(1.06); }
  text { fill: #fbd9e4; font: 600 10.5px 'Jost Variable', sans-serif; text-anchor: middle; }
  .open text { fill: #17142b; }
  .heart { fill: #17142b; }
  .seed { fill: #d9a94f; stroke: #fff3c4; stroke-width: 1.5; }
  @media (prefers-reduced-motion: reduce) { .petal { transition: none; } }
</style>
