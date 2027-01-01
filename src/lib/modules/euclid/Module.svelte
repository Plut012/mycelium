<script lang="ts">
  import { BatSwitch, Dial, followInView, Lamp, Plate, Readout, type MachineProps } from '$lib/ui/machine/index.js';
  import { euclideanPattern, type EuclidEngine } from './engine.js';
  import { euclidManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<EuclidEngine> = $props();

  let tempo = $state(engine.getParameter<number>('tempo'));
  let steps = $state(engine.getParameter<number>('steps'));
  let fills = $state(engine.getParameter<number>('fills'));
  let rotate = $state(engine.getParameter<number>('rotate'));
  let running = $state(engine.getParameter<number>('running') > 0.5);

  // A clock face with a hole for every step. Each hit has a brass pin in it, and a
  // thread runs round the pins. The hand is where the pattern has got to.
  const pattern = $derived(euclideanPattern(steps, fills, rotate));
  const hole = (i: number, r = 74) => {
    const a = (i / steps) * 2 * Math.PI;
    return { x: r * Math.sin(a), y: -r * Math.cos(a) };
  };
  const thread = $derived(pattern.flatMap((hit, i) => (hit ? [hole(i)] : [])).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));

  let face: HTMLElement;
  let hand: SVGGElement;
  let struck = $state(-1); // the pin whose gate is open now

  const show = () => {
    const at = engine.getPlayhead();
    hand.setAttribute('transform', `rotate(${(at * 360).toFixed(1)})`);
    return at * steps;
  };
  $effect(() => {
    if (!powered || !running) {
      struck = -1;
      show();
      return;
    }
    return followInView(face, () => {
      const at = show();
      const step = Math.floor(at);
      struck = pattern[step] && at - step < 0.5 ? step : -1;
      return true;
    });
  });

  const some = (...shown: number[]) => (v: number) => (shown.includes(v) ? String(v) : '');
</script>

<Plate
  {manifest}
  {...mount}
  maker="Evenly, whatever you ask"
  paint="#322d4d"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 58,0 0,70', fill: '#3d375c' },
    { points: '100,24 100,100 30,100', fill: '#28243f' },
    { points: '100,70 100,100 74,100', fill: '#7a3b52' },
  ]}
>
  {#snippet foot()}
    <div class="run">
      <BatSwitch on={running} label="Run" onChange={(on) => { running = on; engine.setParameter('running', on ? 1 : 0); }} />
      <Lamp lit={powered && running} label="Running" colour="green" />
      Run
    </div>
  {/snippet}
  <div class="face">
    <div class="clock" bind:this={face}>
      <svg viewBox="-100 -100 200 200" role="img" aria-label="{Math.min(fills, steps)} hits spread over {steps} steps">
        <defs>
          <linearGradient id="euclid-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#fff3c4" /><stop offset=".35" stop-color="#b98539" /><stop offset=".6" stop-color="#f8dd95" /><stop offset="1" stop-color="#84591f" />
          </linearGradient>
          <radialGradient id="euclid-pin" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3c4" /><stop offset=".45" stop-color="#d9a94f" /><stop offset="1" stop-color="#84591f" /></radialGradient>
          <radialGradient id="euclid-lit"><stop offset="0" stop-color="#fff" /><stop offset=".5" stop-color="#ff8a5c" /><stop offset="1" stop-color="#e2402f" /></radialGradient>
        </defs>
        <circle cx="6" cy="8" r="97" class="shade" />
        <circle r="97" fill="url(#euclid-rim)" class="ink" />
        <circle r="89" class="ink paper" class:powered />
        <path d="M-63 -63 A89 89 0 0 1 20 -86.7 L-20 86.7 A89 89 0 0 1 -77 44Z" fill="#fff" opacity=".16" />
        {#each pattern as _, i}{@const p = hole(i)}<circle cx={p.x} cy={p.y} r="3.4" fill="#17142b" />{/each}
        <polygon points={thread} class="thread" />
        <g bind:this={hand}>
          <path d="M5 8 L9 -48 L7 8Z" class="shade" />
          <path d="M-4.5 16 L-2 -57 L0 -63 L2 -57 L4.5 16Z" class="hand" />
        </g>
        <circle r="8" fill="url(#euclid-pin)" class="ink" />
        {#each pattern as hit, i}
          {#if hit}
            {@const p = hole(i)}
            {#if struck === i}<circle cx={p.x} cy={p.y} r="15" fill="#ff8a5c" opacity=".5" />{/if}
            <circle cx={p.x + 2} cy={p.y + 3} r="8" class="shade" />
            <circle cx={p.x} cy={p.y} r="8" fill="url(#euclid-{struck === i ? 'lit' : 'pin'})" class="ink" />
          {/if}
        {/each}
      </svg>
    </div>
    <div class="side">
      <Dial value={tempo} min={40} max={240} label="Tempo" format={(v) => `${Math.round(v)} bpm`} print={String} size={82} onChange={(v) => { tempo = Math.round(v); engine.setParameter('tempo', tempo); }} />
      <Readout {powered} label="Pattern">{Math.min(fills, steps)} in {steps}</Readout>
    </div>
    <div class="dials">
      <Dial value={steps} min={1} max={16} step={1} label="Steps" print={some(1, 4, 8, 12, 16)} size={56} onChange={(v) => { steps = v; engine.setParameter('steps', v); }} />
      <Dial value={fills} min={0} max={16} step={1} label="Fills" print={some(0, 4, 8, 12, 16)} size={56} onChange={(v) => { fills = v; engine.setParameter('fills', v); }} />
      <Dial value={rotate} min={0} max={15} step={1} label="Rotate" print={some(0, 5, 10, 15)} size={56} metal="steel" onChange={(v) => { rotate = v; engine.setParameter('rotate', v); }} />
    </div>
  </div>
</Plate>

<style>
  .face { display: grid; grid-template-columns: 206px 1fr; gap: 0 20px; align-content: space-between; height: 100%; padding: 2px 4px 2px 0; }
  .side { display: grid; justify-items: center; align-content: center; gap: 14px; }
  .side > :global(output) { min-width: 96px; }
  .dials { grid-column: 1 / -1; display: flex; justify-content: space-around; }
  svg { display: block; width: 100%; overflow: visible; }
  .ink { stroke: #17142b; stroke-width: 2; }
  .shade { fill: rgb(18 14 52 / 0.38); }
  .paper { fill: #a89a7c; transition: fill 0.5s; }
  .paper.powered { fill: #ffe6ad; }
  .thread { fill: rgb(179 32 42 / 0.1); stroke: #b3202a; stroke-width: 2.6; stroke-linejoin: round; }
  .hand { fill: #17142b; }
  .run { order: -1; display: flex; align-items: center; gap: 12px; font-size: 13px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
  .run > :global(.switch) { width: 34px; }
</style>
