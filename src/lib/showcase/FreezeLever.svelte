<script lang="ts">
  import { onMount } from 'svelte';
  import { audioState, loadStarter, modules, toggleAudio } from '$lib/store/rack.svelte.js';
  import { duet } from '$lib/starters/duet.js';
  import type { DuetEngine } from '$lib/modules/duet/engine.js';
  import type { FreezeEngine } from '$lib/modules/freeze/engine.js';
  import type { HaloEngine } from '$lib/modules/halo/engine.js';
  import { cablePoints, type Span } from '$lib/rack/cable.js';
  import { rms } from '$lib/rack/level.js';
  import { BatSwitch, Lamp } from '$lib/ui/machine/index.js';
  import FreezeMachine from './FreezeMachine.svelte';
  import HaloMachine from './HaloMachine.svelte';

  // The same patch the app opens with, not a copy of it
  loadStarter(duet);
  const engine = <T,>(type: string) => modules.value.find((m) => m.type === type)!.engine as T;
  const strings = engine<DuetEngine>('duet');
  const freeze = engine<FreezeEngine>('freeze');
  const halo = engine<HaloEngine>('halo');

  let on = $state(false);
  async function power(next: boolean) {
    on = next;
    if ((audioState.value === 'running') !== next) await toggleAudio();
  }

  // ── The cable ──
  let stage: HTMLElement;
  let out: HTMLElement | undefined = $state();
  let into: HTMLElement | undefined = $state();
  let cable = $state('');
  function hang() {
    if (!out || !into) return;
    const from = stage.getBoundingClientRect();
    const centre = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - from.left, y: r.top + r.height / 2 - from.top };
    };
    const span: Span = { from: centre(out), to: centre(into) };
    // One above the other, a deep sag would hang across the machine below
    const stacked = Math.abs(span.to.x - span.from.x) > Math.abs(span.to.y - span.from.y) && span.to.x < span.from.x;
    cable = cablePoints(span, stacked ? 0.03 : 0.3).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  }

  // ── The string ──
  const KEYS = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k'];
  let wire: HTMLElement;
  let wave = $state('M0 20 H1000');
  let finger: number | null = $state(null); // 0..1 along the string
  let pointer: number | null = null;
  let key: string | null = null;

  const along = (e: PointerEvent) => {
    const r = wire.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  };
  function bow(at: number, start: boolean) {
    finger = at;
    if (start) strings.stringOn(1, at, 0);
    else strings.stringMove(1, at, 0);
  }
  function rest() {
    finger = null;
    strings.stringOff(1);
  }
  function down(e: PointerEvent) {
    pointer = e.pointerId;
    wire.setPointerCapture(e.pointerId);
    if (!on) void power(true);
    bow(along(e), true);
  }
  function move(e: PointerEvent) { if (pointer === e.pointerId) bow(along(e), false); }
  function up(e: PointerEvent) { if (pointer === e.pointerId) { pointer = null; rest(); } }
  function keydown(e: KeyboardEvent) {
    const i = KEYS.indexOf(e.key.toLowerCase());
    if (i < 0 || e.repeat || e.ctrlKey || e.metaKey) return;
    key = e.key.toLowerCase();
    if (!on) void power(true);
    bow((i + 0.5) / KEYS.length, true);
  }
  function keyup(e: KeyboardEvent) { if (e.key.toLowerCase() === key) { key = null; rest(); } }

  onMount(() => {
    hang();
    const watch = new ResizeObserver(hang);
    watch.observe(stage);
    document.fonts.ready.then(hang);

    // The wire shakes as hard as the string really sounds
    const samples = new Float32Array(strings.getAnalyserNode()?.fftSize ?? 0);
    let frame = requestAnimationFrame(function draw(now) {
      strings.getAnalyserNode()?.getFloatTimeDomainData(samples);
      const shake = Math.min(15, rms(samples) * 110) * Math.sin(now / 11);
      const stop = finger ?? 0.5;
      const x = stop * 1000;
      wave = finger === null
        ? `M0 20 Q500 ${20 + shake * 2} 1000 20`
        : `M0 20 L${x} 24 Q${(x + 1000) / 2} ${24 + shake * 2} 1000 20`;
      frame = requestAnimationFrame(draw);
    });
    return () => { cancelAnimationFrame(frame); watch.disconnect(); strings.releaseAll(); };
  });
</script>

<svelte:window onkeydown={keydown} onkeyup={keyup} />

<div class="stage" bind:this={stage}>
  <div class="mains">
    <Lamp lit={on && audioState.value === 'running'} label="Mains" colour="amber" />
    <BatSwitch {on} label="Mains" onChange={power} />
    <span>Mains</span>
  </div>
  <div class="machines">
    <FreezeMachine engine={freeze} powered={on} bind:out />
    <HaloMachine engine={halo} powered={on} bind:in_={into} />
  </div>
  <svg class="cable" aria-hidden="true">
    <polyline points={cable} class="fall" />
    <polyline points={cable} class="line" />
    <polyline points={cable} class="cloth" />
    <polyline points={cable} class="braid" />
  </svg>
  <div class="rail"><div
    class="string"
    bind:this={wire}
    role="application"
    aria-label="String. Hold and slide, or use the keys A to K."
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
  >
    <svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
      <path d={wave} class="wire-ink" /><path d={wave} class="wire" />
    </svg>
    <i class="peg"></i><i class="peg end"></i>
    {#if finger !== null}<i class="finger" style:left="{finger * 100}%"></i>{/if}
  </div></div>
</div>

<style>
  .stage { position: relative; display: grid; gap: 26px; justify-items: center; }
  .machines { display: flex; flex-wrap: wrap; gap: 46px; justify-content: center; align-items: center; }
  .machines > :global(.plate) { width: min(388px, calc(100vw - 24px)); }
  .mains {
    display: flex; align-items: center; gap: 12px; justify-self: end;
    padding: 8px 20px 8px 18px; border-radius: 14px; border: 2px solid #17142b;
    background: #8c2f2b; color: #f6e9cb; box-shadow: inset 2px 2px 0 rgb(255 220 180 / 0.3), 8px 10px 0 rgb(18 14 52 / 0.4);
    font: 600 12px 'Jost Variable', sans-serif; letter-spacing: 0.16em; text-transform: uppercase;
  }
  .mains > :global(.switch) { width: 46px; }
  .cable { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 5; }
  polyline { fill: none; stroke-linecap: round; stroke-linejoin: round; }
  .fall { stroke: rgb(18 14 52 / 0.38); stroke-width: 10; transform: translate(12px, 16px); }
  .line { stroke: #17142b; stroke-width: 12; }
  .cloth { stroke: #f08bb4; stroke-width: 8; }
  .braid { stroke: #b6487c; stroke-width: 8; stroke-dasharray: 2 7; stroke-linecap: butt; }
  .rail {
    width: min(880px, calc(100vw - 24px)); padding: 0 34px; border-radius: 14px; border: 2px solid #17142b;
    background: linear-gradient(#a33a31 0 46%, #8c2f2b 46%);
    box-shadow: inset 2px 2px 0 rgb(255 220 180 / 0.3), 12px 14px 0 rgb(18 14 52 / 0.4);
  }
  .string { position: relative; height: 84px; touch-action: none; cursor: pointer; user-select: none; -webkit-user-select: none; }
  .string svg { position: absolute; left: 0; top: 22px; width: 100%; height: 40px; overflow: visible; }
  path { fill: none; vector-effect: non-scaling-stroke; }
  .wire-ink { stroke: #17142b; stroke-width: 7; }
  .wire { stroke: #f6d27e; stroke-width: 3; }
  .peg, .finger { position: absolute; top: 42px; border-radius: 50%; border: 2px solid #17142b; }
  .peg { left: 0; width: 26px; height: 26px; margin: -13px; background: radial-gradient(circle at 34% 30%, #fff3c4, #c8953f 45%, #7d5418); box-shadow: 4px 5px 0 rgb(18 14 52 / 0.4); }
  .peg.end { left: 100%; }
  .finger { width: 18px; height: 18px; margin: -5px -9px; background: #fff4d6; pointer-events: none; }
  @media (max-width: 860px) {
    .machines { gap: 34px; }
    .stage { gap: 18px; }
    .mains { justify-self: center; }
    .rail { position: fixed; left: 12px; bottom: 10px; z-index: 6; }
    .stage { padding-bottom: 0; }
  }
</style>
