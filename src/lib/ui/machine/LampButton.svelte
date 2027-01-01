<script lang="ts">
  import { FEEL } from '$lib/rack/motion.js';
  import { knock, Moving } from './moving.svelte.js';

  // A big push button with a lamp inside it. It counts from the moment it's hit, as
  // time is what a tap is for.
  type Props = {
    label: string;
    title?: string;
    lit: boolean;
    /** Blinks this often, in ms. Left out, it burns steadily. */
    beat?: number;
    onPress: () => void;
  };
  let { label, title, lit, beat, onPress }: Props = $props();

  const plunger = new Moving(() => 0, FEEL.button); // 1 is at the floor
  let under = false; // a pointer has already pressed it

  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    plunger.send(1);
    knock(20);
    under = true;
    onPress();
  }
  function click() {
    if (!under) onPress();
    under = false;
  }
  const up = () => plunger.send(0);
</script>

<button
  {title}
  style:--in={plunger.at}
  onpointerdown={down}
  onpointerup={up}
  onpointerleave={up}
  onpointercancel={() => { up(); under = false; }}
  onkeydown={(e) => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) plunger.send(1); }}
  onkeyup={up}
  onblur={up}
  onclick={click}
>
  <span class="seat"><i class="collar"></i>{#key beat}<i class="cap" class:lit class:beating={lit && beat} style:--beat="{beat}ms"></i>{/key}</span>
  {label}
</button>

<style>
  button {
    display: grid; justify-items: center; gap: 7px; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; touch-action: manipulation; outline: none;
    font: 600 13px/18px 'Jost Variable', sans-serif; letter-spacing: 0.12em; text-transform: uppercase;
  }
  .seat { position: relative; width: var(--button, 66px); aspect-ratio: 1; }
  i { position: absolute; inset: 0; border-radius: 50%; }
  .collar {
    border: 2px solid #17142b;
    background: radial-gradient(circle, #17142b 0 56%, transparent 57%), conic-gradient(from -45deg, #fff, #a9acb8 12%, #6f7385 26%, #b9bcc8 40%, #f1f1ee 50%, #9295a4 64%, #63677a 76%, #b5b8c4 90%, #fff);
    box-shadow: 7px 9px 0 rgb(18 14 52 / 0.42);
  }
  /* A glass dome that stands proud; its shadow shortens as it goes in */
  .cap {
    inset: 15%; border: 2px solid #17142b;
    background: radial-gradient(circle at 34% 28%, rgb(255 255 255 / 0.8) 0 7%, transparent 15%), radial-gradient(circle, #8a4d10, #6b3a08 70%);
    box-shadow: calc((1 - var(--in)) * 4px) calc((1 - var(--in)) * 6px) 0 rgb(18 14 52 / 0.6);
    transform: translate(calc(var(--in) * 2px - 1.5px), calc(var(--in) * 3px - 3px)) scale(calc(1.05 - var(--in) * 0.08));
  }
  .lit { background: radial-gradient(circle at 34% 28%, #fff 0 7%, transparent 15%), radial-gradient(circle, #fff3c4, #ffae2e 62%, #e38a12); }
  .beating { animation: beat var(--beat) linear infinite; }
  @keyframes beat { 0%, 22% { filter: none; } 34%, 100% { filter: brightness(0.45) saturate(1.2); } }
  button:focus-visible .collar { outline: 3px solid var(--accent, #ffae2e); outline-offset: 1px; }
  @media (prefers-reduced-motion: reduce) { .beating { animation: none; } }
</style>
