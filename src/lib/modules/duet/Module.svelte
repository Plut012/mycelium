<script lang="ts">
  import { NOTE_NAMES } from '$lib/music/theory.js';
  import { rms } from '$lib/rack/level.js';
  import { Dial, follow, Plate, PushButton, type MachineProps } from '$lib/ui/machine/index.js';
  import { SCALE_NAMES, type DuetEngine } from './engine.js';
  import { duetManifest as manifest } from './manifest.js';

  let { engine, powered, wake, ...mount }: MachineProps<DuetEngine> = $props();

  let scale = $state(SCALE_NAMES.indexOf(engine.getParameter<string>('scale')));
  let root = $state(engine.getParameter<number>('root'));
  let octave = $state(engine.getParameter<number>('octave'));
  let intonation = $state(engine.getParameter<number>('intonation'));
  let vibrato = $state(engine.getParameter<number>('vibrato'));
  let level = $state(engine.getParameter<number>('level'));

  /** Short enough to print around the knob. */
  const SCALE_PRINT = ['Chrom', 'Hijaz', 'Bayati', 'Rast', 'Phr dom', 'Phryg', 'H min'];

  const STRINGS = [0, 1, 2] as const;

  // What the strings are tuned to, and where the scale lies on them
  const openStrings = $derived((void root, void octave, engine.getOpenStrings()));
  const scaleMarks = $derived((void scale, void root, engine.getScaleMarks()));

  // ── The strings on the front ──────────────────────────────────────────────
  // Along a string is pitch, highest at the right. Across it is a gentle bend.

  const LENGTH = 1000;
  const ROW = 58;
  const BEND_FREE = 12; // pixels at 100% before a bend starts
  const PEARLS = [7, 12, 19]; // semitones up each string

  interface Touch { pos: number; bend: number; y: number }

  let board: HTMLElement;
  let touches = $state<(Touch | null)[]>([null, null, null]);
  let shake = $state([0, 0, 0]);
  let wobble = $state(1);
  let note = $state(['', '', '']);
  const stringOf = new Map<number, number>(); // pointer to string
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const middle = (i: number) => (2 - i + 0.5) * ROW; // the highest string is at the top

  function locate(e: PointerEvent, i?: number): { string: number; touch: Touch } {
    const box = board.getBoundingClientRect();
    const y = ((e.clientY - box.top) / box.height) * 3 * ROW;
    const busy = new Set(stringOf.values());
    const string = i ?? STRINGS.filter((s) => !busy.has(s))
      .reduce((a, b) => (Math.abs(y - middle(b)) < Math.abs(y - middle(a)) ? b : a));
    const across = y - middle(string);
    return {
      string,
      touch: {
        pos: Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)),
        bend: Math.max(0, Math.min(1, (Math.abs(across) - BEND_FREE) / (ROW * 1.2))),
        y: Math.max(-16, Math.min(16, across)),
      },
    };
  }
  function press(i: number, touch: Touch) {
    wake();
    touches[i] = touch;
    engine.stringOn(i, touch.pos, touch.bend);
    listen();
  }
  function slide(i: number, touch: Touch) {
    touches[i] = touch;
    engine.stringMove(i, touch.pos, touch.bend);
  }
  function rest(i: number) {
    touches[i] = null;
    engine.stringOff(i);
  }
  function boardDown(e: PointerEvent) {
    if (stringOf.size === 3) return;
    e.preventDefault();
    board.setPointerCapture(e.pointerId);
    const { string, touch } = locate(e);
    stringOf.set(e.pointerId, string);
    press(string, touch);
  }
  function boardMove(e: PointerEvent) {
    const i = stringOf.get(e.pointerId);
    if (i !== undefined) slide(i, locate(e, i).touch);
  }
  function boardUp(e: PointerEvent) {
    const i = stringOf.get(e.pointerId);
    if (i === undefined) return;
    stringOf.delete(e.pointerId);
    rest(i);
  }

  // From the keyboard: hold Space on a string, and the arrows slide
  const keyPos = [0.5, 0.5, 0.5];
  function stringKey(e: KeyboardEvent, i: number) {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (way) {
      keyPos[i] = Math.max(0, Math.min(1, keyPos[i] + way / 24));
      if (touches[i]) slide(i, { pos: keyPos[i], bend: 0, y: 0 });
    } else if (e.key !== ' ' && e.key !== 'Enter') return;
    else if (!e.repeat) press(i, { pos: keyPos[i], bend: 0, y: 0 });
    e.preventDefault();
  }

  // Each string shakes as far as it really sounds, and the clock stops when none does
  const samples = new Float32Array(1024);
  let stop: (() => void) | undefined;
  function listen() {
    stop ??= follow(() => {
      const states = engine.getStringStates();
      shake = STRINGS.map((i) => {
        engine.getStringAnalyser(i)?.getFloatTimeDomainData(samples);
        return powered ? Math.min(13, rms(samples) * 60) : 0;
      });
      note = states.map((s) => s.noteName + (s.cents ? ` ${s.cents > 0 ? '+' : ''}${s.cents}` : ''));
      wobble = calm ? 1 : -wobble;
      if (touches.every((t) => !t) && shake.every((s) => s < 0.05)) {
        shake = [0, 0, 0];
        stop?.();
        stop = undefined;
      }
      return true;
    });
  }
  $effect(() => () => stop?.());

  /** The sounding part runs from the finger to the bridge at the right. */
  function wire(i: number, swing: number): string {
    const t = touches[i];
    const from = t ? t.pos * LENGTH : 0;
    const y = middle(i) + (t?.y ?? 0);
    const lead = t ? `M0 ${middle(i)} L${from} ${y}` : `M0 ${middle(i)}`;
    return `${lead} Q${(from + LENGTH) / 2} ${(y + middle(i)) / 2 + swing * 2} ${LENGTH} ${middle(i)}`;
  }
  function blur(i: number): string {
    const t = touches[i];
    const from = t ? t.pos * LENGTH : 0;
    const y = middle(i) + (t?.y ?? 0);
    const mid = (y + middle(i)) / 2;
    const x = (from + LENGTH) / 2;
    return `M${from} ${y} Q${x} ${mid - shake[i] * 2} ${LENGTH} ${middle(i)} Q${x} ${mid + shake[i] * 2} ${from} ${y}Z`;
  }

  // ── Full screen ───────────────────────────────────────────────────────────

  type StringState = { active: boolean; pos: number; noteName: string; cents: number };
  let states = $state<StringState[]>(engine.getStringStates());

  let fullscreen = $state(false);
  let fullscreenEl: HTMLDivElement | undefined = $state();
  let surfaceW = $state(0);
  let surfaceH = $state(0);

  // Finger positions in surface pixels, per string, for rendering
  let fingers = $state<({ x: number; y: number } | null)[]>(STRINGS.map(() => null));

  const pointerString = new Map<number, number>();

  // Bassiest string (index 0) all the way to the right
  const stringX = (i: number) => surfaceW * (0.78 - i * 0.28);
  const BEND_DEAD_PX = 12;

  function surfacePoint(e: { clientX: number; clientY: number }): { x: number; y: number } {
    const rect = fullscreenEl!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function posBend(stringIdx: number, x: number, y: number): { pos: number; bend: number } {
    const pos = Math.min(1, Math.max(0, 1 - y / surfaceH));
    const dx = Math.abs(x - stringX(stringIdx));
    const span = surfaceW * 0.18;
    const bend = Math.min(1, Math.max(0, (dx - BEND_DEAD_PX) / span));
    return { pos, bend };
  }

  function onPointerDown(e: PointerEvent) {
    if (!fullscreenEl) return;
    // Let the EXIT button be a button — preventDefault here would suppress
    // its click event, and the touch would claim a string
    if ((e.target as HTMLElement).closest('.fs-close')) return;
    e.preventDefault();
    wake();
    fullscreenEl.setPointerCapture(e.pointerId);
    const { x, y } = surfacePoint(e);
    // Claim the nearest free string — capture holds for the whole phrase
    const taken = new Set(pointerString.values());
    const free = STRINGS.filter((i) => !taken.has(i));
    if (free.length === 0) return; // all strings busy
    const idx = free.reduce((best, i) =>
      Math.abs(x - stringX(i)) < Math.abs(x - stringX(best)) ? i : best
    );
    pointerString.set(e.pointerId, idx);
    fingers[idx] = { x, y };
    const { pos, bend } = posBend(idx, x, y);
    engine.stringOn(idx, pos, bend);
  }

  function onPointerMove(e: PointerEvent) {
    const idx = pointerString.get(e.pointerId);
    if (idx === undefined) return;
    e.preventDefault();
    // Coalesced events recover full digitizer-rate samples — this is what
    // lets finger micro-motion (vibrato) survive frame-rate batching
    const samples = e.getCoalescedEvents?.() ?? [e];
    for (const s of samples.length > 0 ? samples : [e]) {
      const { x, y } = surfacePoint(s);
      const { pos, bend } = posBend(idx, x, y);
      engine.stringMove(idx, pos, bend);
    }
    fingers[idx] = surfacePoint(e);
  }

  function onPointerUp(e: PointerEvent) {
    const idx = pointerString.get(e.pointerId);
    if (idx !== undefined) {
      engine.stringOff(idx);
      pointerString.delete(e.pointerId);
      fingers[idx] = null;
    }
    try { fullscreenEl?.releasePointerCapture(e.pointerId); }
    catch { /* already released */ }
  }

  function releaseAllPointers() {
    engine.releaseAll();
    pointerString.clear();
    fingers = STRINGS.map(() => null);
  }

  // Notes and cents, only while this is on screen
  $effect(() => {
    if (!fullscreen) return;
    let frame = requestAnimationFrame(function poll() {
      states = engine.getStringStates();
      frame = requestAnimationFrame(poll);
    });
    return () => cancelAnimationFrame(frame);
  });

  async function openFullscreen() {
    fullscreen = true;
    await new Promise((r) => requestAnimationFrame(r));
    if (fullscreenEl) {
      try { await fullscreenEl.requestFullscreen(); }
      catch { /* Fullscreen API unsupported — fixed overlay still works */ }
    }
  }

  function closeFullscreen() {
    fullscreen = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    releaseAllPointers();
  }

  $effect(() => {
    function onFsChange() {
      if (!document.fullscreenElement && fullscreen) {
        fullscreen = false;
        releaseAllPointers();
      }
    }
    function onBlur() {
      releaseAllPointers();
      stringOf.clear();
      touches = [null, null, null];
    }
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('blur', onBlur);
    };
  });

  // ── Fingerboard inlays ────────────────────────────────────────────────────
  // Diamonds inlaid in the surface between the strings (strings draw over
  // them). Interval heights are identical on every string, so the marks
  // belong to the fingerboard — like fret inlays. Octave = double diamond
  // (both gaps); fifths = single smaller diamond, alternating gaps so
  // nothing reads as a row.

  const gapX = (g: number) => (stringX(g) + stringX(g + 1)) / 2; // g: 0=right gap, 1=left gap
  const inlayY = (semis: number) => (1 - semis / 24) * surfaceH;

  // [semitones, gap or 'both', half-diagonal px]
  const INLAYS: [number, 0 | 1 | 'both', number][] = [
    [7, 0, 5],
    [12, 'both', 7],
    [19, 1, 5],
  ];

  let inlays = $derived(
    INLAYS.flatMap(([semis, gap, r], row) => {
      const y = inlayY(semis);
      const near = fingers.some((f) => f && Math.abs(f.y - y) < 48);
      const gaps = gap === 'both' ? [0, 1] : [gap];
      return gaps.map((g) => ({ x: gapX(g), y, r, near, row }));
    })
  );

  function diamondPath(x: number, y: number, r: number): string {
    return `M ${x} ${y - r} L ${x + r * 0.7} ${y} L ${x} ${y + r} L ${x - r * 0.7} ${y} Z`;
  }

  /** String path — bows toward the finger while played */
  function stringPath(i: number): string {
    const sx = stringX(i);
    const f = fingers[i];
    if (!f) return `M ${sx} 0 L ${sx} ${surfaceH}`;
    // Visual displacement capped well below the finger's actual drift
    const dx = Math.max(-28, Math.min(28, f.x - sx));
    return `M ${sx} 0 Q ${sx + dx} ${f.y} ${sx} ${surfaceH}`;
  }
</script>

<Plate
  {manifest}
  {...mount}
  maker="Three strings"
  paint="#8c2f2b"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 46,0 20,100 0,100', fill: '#a33d2d' },
    { points: '70,0 100,0 100,100 44,100', fill: '#6d2230' },
  ]}
>
  {#snippet foot()}<div class="play"><PushButton label="Play" title="Play it full screen" onPress={openFullscreen} /></div>{/snippet}
  <div class="face">
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="board"
      data-control
      bind:this={board}
      onpointerdown={boardDown}
      onpointermove={boardMove}
      onpointerup={boardUp}
      onpointercancel={boardUp}
    >
      <svg viewBox="0 0 {LENGTH} {ROW * 3}" preserveAspectRatio="none" aria-hidden="true">
        {#each STRINGS as i}
          <path d={blur(i)} class="blur" />
          <path d={wire(i, shake[i] * wobble)} class="wire-ink" style:stroke-width={9 - i * 1.2} />
          <path d={wire(i, shake[i] * wobble)} class="wire" style:stroke-width={4.6 - i * 1.1} />
        {/each}
      </svg>
      {#each STRINGS as i}
        {@const t = touches[i]}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <div
          class="string"
          role="application"
          tabindex="0"
          aria-label="String {openStrings[i]}. Hold Space to play, arrows to slide."
          style:top="{((2 - i) * 100) / 3}%"
          onkeydown={(e) => stringKey(e, i)}
          onkeyup={(e) => { if (e.key === ' ' || e.key === 'Enter') rest(i); }}
          onblur={() => { if (touches[i] && ![...stringOf.values()].includes(i)) rest(i); }}
        >
          <span class="open">{openStrings[i]}</span>
          {#if scaleMarks.length}
            {#each scaleMarks.filter((m) => m.string === i) as mark}
              <i class="bead w{mark.weight}" class:quarter={mark.quarter} style:left="{mark.pos * 100}%"></i>
            {/each}
          {:else}
            {#each PEARLS as semis}<i class="bead w{semis === 12 ? 3 : 2}" style:left="{(semis / 24) * 100}%"></i>{/each}
          {/if}
          {#if t}
            <i class="finger" style:left="{t.pos * 100}%" style:margin-top="{t.y}px"></i>
            <span class="note" class:left={t.pos > 0.8} style:left="{t.pos * 100}%">{note[i]}</span>
          {/if}
        </div>
      {/each}
    </div>
    <div class="dials">
      <div class="scale">
        <Dial value={scale} min={0} max={SCALE_NAMES.length - 1} step={1} format={(v) => SCALE_NAMES[v]} print={(v) => SCALE_PRINT[v]} label="Scale" size={64} onChange={(v) => { scale = v; engine.setParameter('scale', SCALE_NAMES[v]); }} />
      </div>
      <Dial value={root} min={0} max={11} step={1} format={(v) => NOTE_NAMES[v]} print={(v) => (NOTE_NAMES[v].length > 1 ? '' : NOTE_NAMES[v])} label="Root" size={64} onChange={(v) => { root = v; engine.setParameter('root', v); }} />
      <Dial value={octave} min={2} max={5} step={1} label="Octave" size={64} onChange={(v) => { octave = v; engine.setParameter('octave', v); }} />
      <Dial value={intonation} min={0} max={1} label="Tune" size={64} onChange={(v) => { intonation = v; engine.setParameter('intonation', v); }} />
      <Dial value={vibrato} min={0} max={1} label="Vibrato" size={64} onChange={(v) => { vibrato = v; engine.setParameter('vibrato', v); }} />
      <Dial value={level} min={0} max={1} label="Level" size={64} metal="steel" onChange={(v) => { level = v; engine.setParameter('level', v); }} />
    </div>
  </div>
</Plate>

{#if fullscreen}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="fs-overlay"
    data-control data-play-view
    bind:this={fullscreenEl}
    bind:clientWidth={surfaceW}
    bind:clientHeight={surfaceH}
    style="touch-action: none;"
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
  >
    <svg class="fs-strings" width={surfaceW} height={surfaceH}>
      <!-- Inlays first: the strings pass over them -->
      {#each inlays as inlay}
        <path
          d={diamondPath(inlay.x, inlay.y, inlay.r)}
          class="fs-inlay"
          class:near={inlay.near}
          style:animation-delay="{inlay.row * -1.7}s"
        />
      {/each}

      <!-- Scale-tone beads on each string: tonic always shown, the rest
           lantern-revealed around the finger. Quarter-tone degrees are
           half-lit diamonds — notes that live between the semitones. -->
      {#each scaleMarks as mark}
        {@const mx = stringX(mark.string)}
        {@const my = (1 - mark.pos) * surfaceH}
        {@const lit = mark.weight === 3 || fingers.some((f) => f && Math.abs(f.y - my) < 130)}
        {#if mark.quarter}
          <path d={diamondPath(mx, my, mark.weight === 2 ? 4.5 : 3.5)} class="scale-mark outline" class:lit />
          <path d={`M ${mx} ${my - (mark.weight === 2 ? 4.5 : 3.5)} L ${mx} ${my + (mark.weight === 2 ? 4.5 : 3.5)} L ${mx - (mark.weight === 2 ? 4.5 : 3.5) * 0.7} ${my} Z`} class="scale-mark half" class:lit />
        {:else if mark.weight >= 2}
          <path d={diamondPath(mx, my, mark.weight === 3 ? 5 : 3.5)} class="scale-mark" class:lit />
        {:else}
          <circle cx={mx} cy={my} r="2" class="scale-mark" class:lit />
        {/if}
      {/each}
      {#each STRINGS as i}
        <path d={stringPath(i)} class="fs-string" class:sounding={states[i].active} />
        {#if fingers[i]}
          <circle cx={fingers[i].x} cy={fingers[i].y} r="22" class="fs-finger-halo" />
          <circle cx={fingers[i].x} cy={fingers[i].y} r="7" class="fs-finger" />
          <text
            x={fingers[i].x + (fingers[i].x > surfaceW / 2 ? -44 : 44)}
            y={fingers[i].y + 5}
            text-anchor="middle"
            class="fs-note"
          >{states[i].noteName}{states[i].cents !== 0 ? ` ${states[i].cents > 0 ? '+' : ''}${states[i].cents}` : ''}</text>
        {/if}
        <text x={stringX(i)} y={surfaceH - 14} text-anchor="middle" class="fs-open-label">{openStrings[i]}</text>
      {/each}
    </svg>

    <button class="fs-close" onclick={closeFullscreen} title="Exit fullscreen">EXIT</button>
  </div>
{/if}

<style>
  .face { display: flex; flex-direction: column; justify-content: space-between; height: 100%; padding: 4px 0 2px; }

  .board {
    position: relative;
    height: 178px;
    border: 2px solid #17142b;
    border-radius: 10px;
    background: linear-gradient(#2b1626, #3a1d2c);
    box-shadow: inset 0 5px 0 rgb(0 0 0 / 0.35), 0 0 0 2.5px #b9bcc4, 0 0 0 4.5px #17142b;
    cursor: pointer;
    touch-action: none;
    overflow: hidden;
  }
  .board svg { position: absolute; z-index: 1; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .board path { fill: none; vector-effect: non-scaling-stroke; }
  .wire-ink { stroke: #17142b; }
  .wire { stroke: #f6d27e; }
  .board .blur { fill: rgb(246 210 126 / 0.34); }
  .string { position: absolute; left: 0; right: 0; height: 33.33%; outline: none; }
  .string:focus-visible { box-shadow: inset 0 0 0 3px var(--accent, #ffae2e); border-radius: 8px; }
  .string i, .note, .open { position: absolute; top: 50%; pointer-events: none; }
  .open { z-index: 2; left: 10px; transform: translateY(-135%); font-size: 12px; font-weight: 600; color: #e8cfa6; }
  /* pearl set into the wood: where the scale lies */
  .bead { width: 14px; height: 14px; margin: -7px; transform: rotate(45deg); background: #7d5566; }
  .bead.w1 { width: 7px; height: 7px; margin: -3.5px; border-radius: 50%; }
  .bead.w3 { width: 19px; height: 19px; margin: -9.5px; background: #d8bfae; }
  .bead.quarter { background: none; border: 1.5px solid #b98c96; }
  .finger { z-index: 2; width: 20px; height: 20px; translate: -50% -50%; border-radius: 50%; border: 2px solid #17142b; background: #fff4d6; }
  .note {
    z-index: 3; translate: 16px -50%; padding: 1px 8px; border-radius: 5px; border: 2px solid #17142b; background: #fff4d6; color: #17142b;
    font-size: 14px; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums;
  }
  .note.left { translate: calc(-100% - 16px) -50%; }

  .play { margin-right: auto; }
  .dials { display: flex; justify-content: space-between; }
  .scale { padding: 0 42px 0 50px; }

  /* ── Fullscreen surface ─────────────────────────────────────────────────── */

  .fs-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: radial-gradient(ellipse at 50% 40%, #16130f 0%, #0b0908 70%);
    overflow: hidden;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  .fs-strings {
    display: block;
    width: 100%;
    height: 100%;
  }

  /* Inlaid mother-of-pearl: near-invisible fill, a thin edge catching light,
     breathing slowly. Blooms when a finger's height comes near. */
  .fs-inlay {
    fill: color-mix(in srgb, var(--knob-indicator, #7fba5c) 7%, transparent);
    stroke: color-mix(in srgb, var(--knob-indicator, #7fba5c) 30%, transparent);
    stroke-width: 1;
    animation: inlay-breathe 5.2s ease-in-out infinite alternate;
    transition: fill 0.4s, stroke 0.4s;
  }

  .fs-inlay.near {
    fill: color-mix(in srgb, var(--knob-indicator, #7fba5c) 20%, transparent);
    stroke: color-mix(in srgb, var(--knob-indicator, #7fba5c) 55%, transparent);
  }

  @keyframes inlay-breathe {
    from { opacity: 0.55; }
    to { opacity: 1; }
  }

  /* Scale beads: invisible until the lantern reveal brings them up */
  .scale-mark {
    fill: color-mix(in srgb, var(--knob-indicator, #7fba5c) 30%, transparent);
    opacity: 0;
    transition: opacity 0.5s;
  }

  .scale-mark.outline {
    fill: none;
    stroke: color-mix(in srgb, var(--knob-indicator, #7fba5c) 45%, transparent);
    stroke-width: 1;
  }

  .scale-mark.half {
    fill: color-mix(in srgb, var(--knob-indicator, #7fba5c) 55%, transparent);
  }

  .scale-mark.lit {
    opacity: 1;
  }

  .fs-string {
    fill: none;
    stroke: var(--port-stroke, #5a4a3a);
    stroke-width: 2.5;
    transition: stroke 0.15s;
  }

  .fs-string.sounding {
    stroke: var(--knob-indicator, #7fba5c);
    filter: drop-shadow(0 0 6px var(--knob-indicator, #7fba5c));
  }

  .fs-finger {
    fill: var(--knob-indicator, #7fba5c);
  }

  .fs-finger-halo {
    fill: color-mix(in srgb, var(--knob-indicator, #7fba5c) 12%, transparent);
  }

  .fs-note {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 15px;
    font-weight: 700;
    fill: var(--label-color, #a89880);
    pointer-events: none;
  }

  .fs-open-label {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 12px;
    fill: var(--label-color, #a89880);
    opacity: 0.5;
    pointer-events: none;
  }

  .fs-close {
    position: absolute;
    bottom: 12px;
    right: 12px;
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 10px;
    color: var(--label-color, #a89880);
    background: rgba(20, 16, 14, 0.8);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: var(--control-radius, 4px);
    padding: 8px 16px;
    cursor: pointer;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
</style>
