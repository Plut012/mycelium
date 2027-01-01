<script lang="ts">
  import { onMount } from 'svelte';
  import type { NoteSpore } from '$lib/music/notes.js';
  import { hexesAt } from '$lib/music/hexes.js';
  import { Dial, HexField, Plate, PushButton, Readout, type MachineProps } from '$lib/ui/machine/index.js';
  import type { HexKeyboardEngine } from './engine.js';
  import { hexKeyboardManifest as manifest } from './manifest.js';

  let { engine, powered, wake, ...mount }: MachineProps<HexKeyboardEngine> = $props();

  let octave = $state(engine.getParameter<number>('octave'));
  let velocity = $state(engine.getParameter<number>('velocity'));

  function setOctave(v: number) {
    octave = v;
    engine.setParameter('octave', v);
  }

  const places = [-2, -1, 0, 1, 2].flatMap((r) => Array.from({ length: 11 }, (_, i) => ({ q: i - 5, r })));
  const hexes = $derived(hexesAt(places, octave));

  // ── What is playing ───────────────────────────────────────────────────────

  const INTERVALS = ['I', 'bII', 'II', 'bIII', 'III', 'IV', 'bV', 'V', 'bVI', 'VI', 'bVII', 'VII'];

  let playing = $state.raw<ReadonlySet<number>>(new Set(engine.getActiveNotes()));
  let chordName = $state<string | null>(null);
  let notes = $state('');
  let intervals = $state('');

  onMount(() => engine.onSpore('note_data', (data) => {
    const spore = data as unknown as NoteSpore;
    playing = new Set(spore.activeNotes);
    chordName = spore.chordName;
    notes = spore.noteNames.join(' ');
    intervals = spore.intervals.length > 1 ? spore.intervals.map((n) => INTERVALS[n % 12]).join('  ') : '';
    if (spore.activeNotes.length) wake();
  }));

  // ── Full screen ───────────────────────────────────────────────────────────

  let fullscreen = $state(false);
  let fullscreenEl: HTMLDivElement | undefined = $state();

  async function openFullscreen() {
    fullscreen = true;
    await new Promise((r) => requestAnimationFrame(r)); // once it's on the page
    try { await fullscreenEl?.requestFullscreen(); }
    catch { /* No full screen here. The overlay still covers the page. */ }
  }

  function closeFullscreen() {
    fullscreen = false; // the keys let go of their notes as they leave
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  $effect(() => {
    const onChange = () => { if (!document.fullscreenElement) fullscreen = false; };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  });
</script>

{#snippet keys(label: string)}
  <HexField {hexes} {playing} {label} onNoteOn={(n) => engine.noteOn(n)} onNoteOff={(n) => engine.noteOff(n)} />
{/snippet}

<Plate
  {manifest}
  {...mount}
  maker="One shape, every chord"
  paint="#f09bbd"
  print="#17142b"
  shapes={[
    { points: '0,0 34,0 8,100 0,100', fill: '#f7bcd2' },
    { points: '60,0 100,0 100,100 34,100', fill: '#ef8577' },
    { points: '88,0 100,0 100,100 62,100', fill: '#f7d3a0' },
  ]}
>
  {#snippet foot()}
    <div class="foot">
      <PushButton label="Play" title="Play it full screen" onPress={openFullscreen} />
      <Readout {powered} label="Chord">{chordName ?? notes}</Readout>
    </div>
  {/snippet}
  <div class="face">
    <div class="dials">
      <Dial value={octave} min={1} max={7} step={1} label="Octave" size={58} onChange={setOctave} />
      <Dial value={velocity} min={0} max={1} label="Velocity" size={58} metal="steel" onChange={(v) => { velocity = v; engine.setParameter('velocity', v); }} />
    </div>
    {@render keys('Hexagon keys')}
  </div>
</Plate>

{#if fullscreen}
  <div class="fs-overlay" data-control data-play-view bind:this={fullscreenEl}>
    {@render keys('Hexagon keys, full screen')}

    <div class="fs-intervals">{intervals}</div>
    <div class="fs-chord">{chordName}</div>
    <div class="fs-octave">
      <button aria-label="Octave down" onclick={() => setOctave(Math.max(1, octave - 1))}>−</button>
      Octave {octave}
      <button aria-label="Octave up" onclick={() => setOctave(Math.min(7, octave + 1))}>+</button>
    </div>
    <div class="fs-close"><PushButton label="Exit" title="Leave full screen" onPress={closeFullscreen} /></div>
  </div>
{/if}

<style>
  .face { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 20px; height: 100%; padding: 4px 0 8px; }
  .face > :global(.hexes) { min-height: 0; }
  .dials { display: grid; align-content: space-between; justify-items: center; padding-top: 16px; }
  .foot { display: flex; align-items: center; gap: 28px; margin-right: auto; }
  .foot > :global(output) { min-width: 190px; }

  /* ── Full screen ────────────────────────────────────────────────────────── */
  .fs-overlay {
    position: fixed; inset: 0; z-index: 9999; display: grid; place-items: center; overflow: hidden;
    background: #17142b; color: #f7e0b0; font: 600 15px 'Jost Variable', sans-serif;
  }
  .fs-overlay > :global(.hexes) { padding: 8px; }
  .fs-intervals, .fs-chord, .fs-octave, .fs-close { position: absolute; }
  .fs-intervals { top: 12px; left: 16px; pointer-events: none; }
  .fs-chord { top: 10px; left: 50%; transform: translateX(-50%); font-size: 20px; color: #ffd98a; pointer-events: none; }
  .fs-octave { bottom: 14px; left: 16px; display: flex; align-items: center; gap: 10px; }
  .fs-octave button { width: 44px; height: 44px; padding: 0; border: 2px solid #f7e0b0; border-radius: 50%; background: #2a2644; color: inherit; font: inherit; font-size: 20px; cursor: pointer; }
  .fs-octave button:focus-visible { outline: 3px solid var(--accent, #ffae2e); }
  .fs-close { bottom: 14px; right: 16px; }
</style>
