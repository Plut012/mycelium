<script lang="ts">
  import { NOTE_NAMES } from '$lib/music/theory.js';
  import { BatSwitch, followInView, Glass, Needle, Plate, PushButton, Scope, type MachineProps } from '$lib/ui/machine/index.js';
  import type { MonitorEngine } from './engine.js';
  import { monitorManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<MonitorEngine> = $props();

  let fifths = $state(engine.getParameter<number>('fifths') > 0.5); // how the ring of notes is arranged
  function setFifths(on: boolean) {
    fifths = on;
    engine.setParameter('fifths', on ? 1 : 0);
  }

  // ── What the sound is made of ─────────────────────────────────────────────

  const LOWEST = 65.406; // C2, at the bottom of the picture
  const OCTAVES = 5; // up to C7
  const HIGHEST_NOTE = 5000; // Hz. Above this a note's name means little
  const WIDTH = 480; // moments of history
  const HEIGHT = 240;

  /** From the dark of the glass, through the colours of a fire, to white. */
  const HEAT = [[0, 43, 22, 38], [0.3, 110, 40, 84], [0.58, 227, 110, 58], [0.82, 255, 198, 104], [1, 255, 246, 220]];
  const colours = Uint8ClampedArray.from({ length: 256 * 4 }, (_, i) => {
    const at = ((i >> 2) / 255) ** 1.3;
    const to = HEAT.findIndex(([stop]) => stop >= at) || 1;
    const [a, b] = [HEAT[to - 1], HEAT[to]];
    const channel = i % 4;
    return channel === 3 ? 255 : a[channel + 1] + ((b[channel + 1] - a[channel + 1]) * (at - a[0])) / (b[0] - a[0]);
  });

  let strength = $state<number[]>(new Array(12).fill(0)); // of each note of the octave
  let strongest = $state<number | null>(null);
  let screen: HTMLCanvasElement | undefined = $state();
  let history: HTMLCanvasElement | null = null; // kept while the picture moves to full screen

  function blank() {
    history = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT });
    const ctx = history.getContext('2d')!;
    ctx.fillStyle = '#2b1626';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    return history;
  }

  function addMoment(loudness: Uint8Array, hzPerBin: number, to: HTMLCanvasElement) {
    const past = history ?? blank();
    const ctx = past.getContext('2d')!;
    ctx.drawImage(past, -1, 0);
    const column = ctx.createImageData(1, HEIGHT);
    for (let y = 0; y < HEIGHT; y++) {
      const hz = LOWEST * 2 ** ((OCTAVES * (HEIGHT - 1 - y)) / (HEIGHT - 1));
      const from = loudness[Math.min(Math.round(hz / hzPerBin), loudness.length - 1)] * 4;
      column.data.set(colours.subarray(from, from + 4), y * 4);
    }
    ctx.putImageData(column, WIDTH - 1, 0);
    to.getContext('2d')!.drawImage(past, 0, 0);
  }

  function weighNotes(loudness: Uint8Array, hzPerBin: number) {
    const energy = new Array<number>(12).fill(0);
    const last = Math.min(Math.floor(HIGHEST_NOTE / hzPerBin), loudness.length - 1);
    for (let bin = Math.ceil(LOWEST / hzPerBin); bin <= last; bin++) {
      const share = loudness[bin] / 255;
      if (share < 0.08) continue;
      energy[(Math.round(12 * Math.log2((bin * hzPerBin) / 440)) + 69) % 12] += share * share;
    }
    const most = Math.max(...energy);
    strength = strength.map((was, i) => {
      const now = Math.max(most > 0.001 ? energy[i] / most : 0, was * 0.88);
      return now < 0.01 ? 0 : now;
    });
    strongest = most > 0.02 ? energy.indexOf(most) : null;
  }

  $effect(() => {
    const source = powered ? engine.getAnalyserNode() : null;
    const canvas = screen;
    if (!source || !canvas) return;
    if (history) canvas.getContext('2d')!.drawImage(history, 0, 0);
    const loudness = new Uint8Array(source.frequencyBinCount);
    const hzPerBin = engine.getSampleRate() / source.fftSize;
    let quiet = WIDTH; // moments since it last heard anything
    return followInView(canvas, () => {
      source.getByteFrequencyData(loudness);
      quiet = loudness.some((v) => v > 4) ? 0 : quiet + 1;
      if (quiet > WIDTH) return false; // nothing left in the picture to move
      addMoment(loudness, hzPerBin, canvas);
      weighNotes(loudness, hzPerBin);
      return true;
    });
  });

  // ── The ring of notes ─────────────────────────────────────────────────────

  const slotOf = (note: number) => (fifths ? (note * 7) % 12 : note);
  const around = (slot: number, r: number) => {
    const a = (slot / 6) * Math.PI;
    return `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
  };
  const window = (slot: number) =>
    `M${around(slot - 0.44, 62)}A62 62 0 0 1 ${around(slot + 0.44, 62)}L${around(slot + 0.41, 40)}A40 40 0 0 0 ${around(slot - 0.41, 40)}Z`;

  // ── Full screen ───────────────────────────────────────────────────────────

  let fullscreen = $state(false);
  let overlay: HTMLDivElement | undefined = $state();

  async function openFullscreen() {
    fullscreen = true;
    await new Promise((r) => requestAnimationFrame(r)); // once it's on the page
    try { await overlay?.requestFullscreen(); }
    catch { /* No full screen here. The overlay still covers the page. */ }
  }
  function closeFullscreen() {
    fullscreen = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  $effect(() => {
    const onChange = () => { if (!document.fullscreenElement) fullscreen = false; };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  });
</script>

{#snippet screens()}
  <div class="screens">
    <div class="wave"><Scope analyser={engine.getAnalyserNode()} label="The wave" span={1100} {powered} /></div>
    <div class="spectrum">
      <Glass {powered} label="Which pitches sounded, lately">
        <canvas bind:this={screen} width={WIDTH} height={HEIGHT}></canvas>
        {#each [6, 5, 4, 3] as octave}<span style:top="{((7 - octave) / OCTAVES) * 100}%">C{octave}</span>{/each}
      </Glass>
    </div>
    <svg class="ring" viewBox="-85 -85 170 170" role="img" aria-label="How strong each note is">
      <circle cx="5" cy="6" r="68" class="shade" />
      <circle r="68" class="rim" /><circle r="65" class="ink" />
      {#each NOTE_NAMES as name, note}
        {@const slot = slotOf(note)}
        {@const [x, y] = around(slot, 77).split(' ')}
        <path d={window(slot)} class="unlit" />
        <path d={window(slot)} class="lit" style:opacity={powered ? strength[note] : 0} />
        <text {x} {y} dy="4">{name}</text>
      {/each}
      <circle r="34" class="middle" class:powered />
      {#if powered && strongest !== null}<text class="strongest" y="10">{NOTE_NAMES[strongest]}</text>{/if}
    </svg>
    <div class="level"><Needle analyser={engine.getAnalyserNode()} label="Level" {powered} /></div>
  </div>
{/snippet}

{#snippet fifthsSwitch()}
  <div class="fifths"><BatSwitch on={fifths} label="Notes in fifths" onChange={setFifths} />Fifths</div>
{/snippet}

<Plate
  {manifest}
  {...mount}
  maker="Seeing is hearing"
  paint="#8fb0a2"
  print="#17142b"
  shapes={[
    { points: '0,0 36,0 12,100 0,100', fill: '#a3c1b4' },
    { points: '70,0 100,0 100,100 46,100', fill: '#7fa294' },
    { points: '92,0 100,0 100,100 68,100', fill: '#e6a24c' },
  ]}
>
  {#snippet foot()}
    <div class="foot">{@render fifthsSwitch()}<PushButton label="Full" title="Fill the screen with it" onPress={openFullscreen} /></div>
  {/snippet}
  {#if !fullscreen}{@render screens()}{/if}
</Plate>

{#if fullscreen}
  <div class="overlay" data-control data-play-view bind:this={overlay}>
    {@render screens()}
    <div class="bar">{@render fifthsSwitch()}<PushButton label="Exit" onPress={closeFullscreen} /></div>
  </div>
{/if}

<style>
  .screens {
    display: grid; grid-template: 'wave ring' 76px 'spectrum ring' 1fr 'spectrum level' auto / 1fr 176px;
    gap: 16px 24px; height: 100%; padding: 6px 0 8px 5px;
  }
  .wave { grid-area: wave; min-height: 0; }
  .spectrum { grid-area: spectrum; min-height: 0; }
  .ring { grid-area: ring; display: block; width: 100%; height: 100%; overflow: visible; }
  .level { grid-area: level; }
  canvas { display: block; width: 100%; height: 100%; }
  .spectrum span { position: absolute; left: 7px; transform: translateY(-50%); font-size: 11px; font-weight: 600; color: #f3dcae; text-shadow: 0 0 3px #2b1626, 0 0 3px #2b1626; }

  .shade { fill: rgb(18 14 52 / 0.36); }
  .rim { fill: #b9bcc4; stroke: #17142b; stroke-width: 2; }
  .ink { fill: #17142b; }
  .unlit { fill: #4a2840; }
  .lit { fill: #ffbe55; }
  .middle { fill: #a89a7c; transition: fill 0.5s; }
  .middle.powered { fill: #ffdf9b; }
  .ring text { fill: var(--print); font: 600 11.5px 'Jost Variable', sans-serif; text-anchor: middle; }
  .ring .strongest { fill: #17142b; font-size: 29px; }

  .foot { display: flex; align-items: center; gap: 34px; }
  .fifths { display: flex; align-items: center; gap: 10px; font: 600 13px 'Jost Variable', sans-serif; letter-spacing: 0.12em; text-transform: uppercase; }
  .fifths > :global(.switch) { width: 34px; }

  .overlay {
    --print: #f7e0b0;
    position: fixed; inset: 0; z-index: 9999; display: flex; flex-direction: column; gap: 14px;
    padding: 20px 22px calc(14px + env(safe-area-inset-bottom)); background: #17142b; color: #f7e0b0;
  }
  .overlay .screens { flex: 1; min-height: 0; grid-template: 'wave ring' 22% 'spectrum ring' 1fr 'spectrum level' auto / 1fr clamp(150px, 24vw, 340px); gap: 22px 28px; padding: 0; }
  .bar { display: flex; align-items: center; justify-content: space-between; }
  @media (orientation: portrait) {
    .overlay .screens { grid-template: 'wave wave' 17% 'spectrum spectrum' 1fr 'ring level' auto / 1fr 1fr; align-items: center; }
    .overlay .wave, .overlay .spectrum { height: 100%; }
  }
</style>
