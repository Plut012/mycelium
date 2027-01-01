<script lang="ts">
  import { onMount } from 'svelte';
  import type { NoteSpore } from '$lib/music/notes.js';
  import { hexesAt } from '$lib/music/hexes.js';
  import { Dial, HexField, Plate, Readout, Selector, whole, type MachineProps } from '$lib/ui/machine/index.js';
  import { QWERTY_HEX_LAYOUT, type QwertyHexEngine } from './engine.js';
  import { qwertyHexManifest as manifest } from './manifest.js';

  let { engine, powered, wake, ...mount }: MachineProps<QwertyHexEngine> = $props();

  const octave = $derived(engine.getParameter<number>('octave'));
  const velocity = $derived(engine.getParameter<number>('velocity'));
  const octaves = whole(1, 7);

  const places = QWERTY_HEX_LAYOUT.map(({ q, r, label }) => ({ q, r, key: label }));
  const hexes = $derived(hexesAt(places, octave));

  let playing = $state.raw<ReadonlySet<number>>(new Set(engine.getActiveNotes()));
  let chord = $state('');

  // The engine hears the keyboard itself, and tells everyone through its notes
  onMount(() => engine.onSpore('note_data', (data) => {
    const { activeNotes, chordName, noteNames } = data as unknown as NoteSpore;
    playing = new Set(activeNotes);
    chord = chordName ?? noteNames.join(' ');
    if (activeNotes.length) wake();
  }));
</script>

<Plate
  {manifest}
  {...mount}
  maker="Chords by typewriter"
  paint="#9aa53c"
  print="#17142b"
  shapes={[
    { points: '0,0 52,0 18,100 0,100', fill: '#b3bd55' },
    { points: '78,0 100,0 100,100 52,100', fill: '#d9a13a' },
    { points: '100,52 100,100 74,100', fill: '#e07b3c' },
  ]}
>
  {#snippet foot()}<div class="chord"><Readout {powered} label="Chord">{chord}</Readout></div>{/snippet}
  <div class="face">
    <div class="dials">
      <Selector options={octaves} value={octave} label="Octave" size={58} onChange={(v) => engine.setParameter('octave', v)} />
      <Dial value={velocity} min={0} max={1} label="Velocity" size={58} metal="steel" onChange={(v) => engine.setParameter('velocity', v)} />
    </div>
    <HexField {hexes} {playing} label="Hexagon keys" onNoteOn={(n) => engine.noteOn(n)} onNoteOff={(n) => engine.noteOff(n)} />
  </div>
</Plate>

<style>
  .face { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 20px; height: 100%; padding: 4px 0 8px; }
  .face > :global(.hexes) { min-height: 0; }
  .dials { display: grid; align-content: space-between; justify-items: center; }
  .chord { margin-left: 124px; margin-right: auto; }
  .chord > :global(output) { min-width: 190px; }
</style>
