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

    <div class="fs-intervals">
      {#if intervals}<span class="interval-text">{intervals}</span>{/if}
    </div>
    <div class="fs-chord">
      {#if chordName}<span class="chord-name">{chordName}</span>{/if}
    </div>
    <div class="fs-octave">
      <button class="fs-btn" aria-label="Octave down" onclick={() => setOctave(Math.max(1, octave - 1))}>-</button>
      <span class="fs-octave-label">OCT {octave}</span>
      <button class="fs-btn" aria-label="Octave up" onclick={() => setOctave(Math.min(7, octave + 1))}>+</button>
    </div>
    <button class="fs-close" onclick={closeFullscreen} title="Exit fullscreen">EXIT</button>
  </div>
{/if}

<style>
  .face { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 20px; height: 100%; padding: 4px 0 8px; }
  .face > :global(.hexes) { min-height: 0; }
  .dials { display: grid; align-content: space-between; justify-items: center; padding-top: 16px; }
  .foot { display: flex; align-items: center; gap: 28px; margin-right: auto; }
  .foot > :global(output) { min-width: 190px; }

  /* ── Fullscreen overlay ─────────────────────────────────────────────────── */
  .fs-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: #0a0d0a;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  .fs-overlay > :global(.hexes) { padding: 8px; }

  .fs-intervals {
    position: absolute;
    top: 12px;
    left: 16px;
    pointer-events: none;
  }

  .interval-text {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 16px;
    font-weight: 600;
    color: var(--label-color, #a89880);
    letter-spacing: 0.06em;
    opacity: 0.85;
  }

  .fs-chord {
    position: absolute;
    top: 12px;
    left: 50%;
    transform: translateX(-50%);
    pointer-events: none;
  }
  .fs-chord .chord-name {
    font-family: var(--label-font);
    font-weight: 700;
    color: var(--knob-indicator, #7fba5c);
    font-size: 18px;
    text-shadow: 0 0 12px var(--knob-indicator, #7fba5c);
  }

  .fs-octave {
    position: absolute;
    bottom: 12px;
    left: 12px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .fs-octave-label {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 12px;
    color: var(--label-color, #a89880);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    min-width: 50px;
    text-align: center;
  }

  .fs-btn {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 16px;
    color: var(--label-color, #a89880);
    background: rgba(26, 18, 16, 0.8);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: var(--control-radius, 4px);
    width: 36px;
    height: 36px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: border-color 0.12s;
  }
  .fs-btn:hover { border-color: var(--knob-indicator, #7fba5c); }

  .fs-close {
    position: absolute;
    bottom: 12px;
    right: 12px;
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 10px;
    color: var(--label-color, #a89880);
    background: rgba(26, 18, 16, 0.8);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: var(--control-radius, 4px);
    padding: 8px 16px;
    cursor: pointer;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    transition: border-color 0.12s, color 0.12s;
  }
  .fs-close:hover { border-color: var(--label-color, #a89880); color: var(--module-title-color, #c8b89a); }
</style>
