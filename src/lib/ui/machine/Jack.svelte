<script lang="ts">
  import type { PortDefinition } from '$lib/engine/Port.js';
  import type { Answer } from '$lib/rack/patching.svelte.js';

  type Props = {
    port: PortDefinition;
    moduleId: string;
    /** The plugged cable's colour, if there is one. */
    cable?: string;
    /** Its name goes above it, where there's no room beside. */
    stacked?: boolean;
    /** Whether it would take the cable in someone's hand. */
    answer?: Answer;
  };
  let { port, moduleId, cable, stacked = false, answer }: Props = $props();

  const label = $derived(port.name.replace(/^Audio | CV$/, ''));
</script>

<!--
  The label sits on the side the cable doesn't come from. The wall answers presses,
  as most are the start of a drag.
-->
<span class="jack {port.type} {port.direction} {answer}" class:stacked>
  <button
    aria-label="{port.direction} {port.type} port: {label}"
    aria-pressed={!!cable}
    data-port-jack
    data-port-id={port.id}
    data-module-id={moduleId}
    style:--cable={cable}
  ><i class="nut"></i><i class="hole" class:plugged={cable}></i></button>
  <span>{label}</span>
</span>

<style>
  .jack { display: inline-flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
  .output { flex-direction: row-reverse; }
  .stacked { flex-direction: column-reverse; gap: 5px; font-size: 11px; line-height: 12px; letter-spacing: 0.08em; }
  button { position: relative; flex: none; width: 32px; height: 32px; padding: 0; border: 0; background: none; cursor: pointer; outline: none; touch-action: none; }
  button::after { content: ''; position: absolute; inset: -8px; } /* room for a fingertip */
  i { position: absolute; border-radius: 50%; }
  .hole {
    inset: 1px;
    border: 2px solid #17142b;
    background:
      radial-gradient(circle, #17142b 0 32%, #8b8fa1 34% 44%, transparent 45%),
      conic-gradient(from -45deg, #fff, #8b8fa1 25%, #e5e5e2 50%, #666a7e 75%, #fff);
  }
  .plugged {
    background:
      radial-gradient(circle, var(--cable) 0 46%, #17142b 48% 54%, transparent 55%),
      conic-gradient(from -45deg, #fff, #8b8fa1 25%, #e5e5e2 50%, #666a7e 75%, #fff);
  }
  .nut { inset: 1px; box-shadow: 4px 5px 0 rgb(18 14 52 / 0.4); }
  /* What a jack carries shows in its nut: round for sound, square for control, six-sided for notes */
  .control .nut, .spore .nut { inset: -2px; }
  .control .nut { border-radius: 5px; border: 2px solid #17142b; background: linear-gradient(135deg, #fff, #a3a7b6 50%, #7d8192); }
  .spore .nut { inset: -4px; border-radius: 0; box-shadow: none; filter: drop-shadow(3px 4px 0 rgb(18 14 52 / 0.4)); }
  .spore .nut::before, .spore .nut::after { content: ''; position: absolute; clip-path: polygon(50% 0, 93.3% 25%, 93.3% 75%, 50% 100%, 6.7% 75%, 6.7% 25%); }
  .spore .nut::before { inset: 0; background: #17142b; }
  .spore .nut::after { inset: 2.5px; background: linear-gradient(135deg, #fff3c4, #d9a94f 45%, #94662a); }
  .control .hole, .spore .hole { inset: 4px; }
  /* With a cable in the hand, those that can take it light up and the rest go quiet */
  .jack { --near: max(1, calc(0.8 / var(--rack-zoom, 1))); transition: opacity 0.16s; } /* still seen from far away */
  .quiet { opacity: 0.28; }
  .ready button::before, .caught button::before {
    content: ''; position: absolute; inset: calc(-17px * var(--near)); border-radius: 50%;
    background: radial-gradient(circle, #ffd98a 36%, rgb(255 174 46 / 0.85) 48%, rgb(255 174 46 / 0.35) 60%, transparent 70%);
    animation: ready 1.1s ease-in-out infinite alternate;
  }
  .caught button::before { inset: calc(-26px * var(--near)); background: radial-gradient(circle, #fff6d8 40%, #ffc968 50%, rgb(255 174 46 / 0.5) 60%, transparent 70%); animation: none; }
  @keyframes ready { from { opacity: 0.6; transform: scale(0.94); } to { opacity: 1; transform: scale(1.06); } }
  @media (prefers-reduced-motion: reduce) { .jack { transition: none; } .ready button::before { animation: none; } }
  button:hover .hole, button:focus-visible .hole { outline: 3px solid var(--accent, #ffae2e); outline-offset: 1px; }
</style>
