<script lang="ts">
  import { FEEL } from '$lib/rack/motion.js';
  import { knock, Moving } from './moving.svelte.js';

  // A footswitch. With `on` it latches; without, it only tells you it was stepped on.
  type Props = { label: string; on?: boolean; onPress: () => void; size?: number; title?: string };
  let { label, on, onPress, size = 76, title }: Props = $props();

  const plunger = new Moving(() => 0, FEEL.stomp); // 1 is at the floor
  let under = false; // a pointer has already stepped on it

  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    plunger.send(1);
    knock(24);
    // Time is what a tap is for, so it counts from the moment it's hit
    if (on === undefined) { under = true; onPress(); }
  }
  function click() {
    if (on !== undefined) onPress();
    else if (!under) onPress();
    under = false;
  }
  function key(e: KeyboardEvent) {
    if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) plunger.send(1);
  }
  const up = () => plunger.send(0);
</script>

<button
  class="stomp"
  {title}
  role={on === undefined ? undefined : 'switch'}
  aria-checked={on}
  aria-label={label}
  style:--size="{size}px"
  style:--in={plunger.at}
  onpointerdown={down}
  onpointerup={up}
  onpointerleave={up}
  onpointercancel={() => { up(); under = false; }}
  onkeydown={key}
  onkeyup={up}
  onblur={up}
  onclick={click}
>
  <i class="shade"></i><i class="washer"></i><i class="nut"></i><i class="well"></i><i class="cap"></i>
</button>

<style>
  .stomp { position: relative; flex: none; width: var(--size); height: var(--size); padding: 0; border: 0; background: none; cursor: pointer; touch-action: manipulation; outline: none; }
  i { position: absolute; inset: 0; border-radius: 50%; }
  .shade { inset: 4%; background: rgb(18 14 52 / 0.44); transform: translate(calc(var(--size) * 0.1), calc(var(--size) * 0.13)); }
  .washer {
    border: 2px solid #17142b;
    background: conic-gradient(from -45deg, #fff, #a9acb8 12%, #6f7385 26%, #b9bcc8 40%, #f1f1ee 50%, #9295a4 64%, #63677a 76%, #b5b8c4 90%, #fff);
  }
  /* A six-sided nut, in ink with steel on top */
  .nut { inset: 9%; border-radius: 0; background: #17142b; clip-path: polygon(50% 0, 93.3% 25%, 93.3% 75%, 50% 100%, 6.7% 75%, 6.7% 25%); }
  .nut::after { content: ''; position: absolute; inset: 2.6px; background: linear-gradient(135deg, #fff, #c5c8d1 30%, #8b8fa1 62%, #6a6e80); clip-path: inherit; }
  .well { inset: 24%; background: #17142b; }
  /* The plunger stands proud, and its shadow shortens as it goes down */
  .cap {
    inset: 25.5%;
    border: 2px solid #17142b;
    background:
      radial-gradient(circle at 34% 28%, #fff 0 9%, rgb(255 255 255 / 0) 34%),
      radial-gradient(circle at 50% 50%, rgb(255 255 255 / 0) 52%, rgb(40 40 70 / 0.42) 78%),
      conic-gradient(from -45deg, #fff, #cfd1d9 12%, #8b8fa1 27%, #cdd0d8 42%, #fbfbf8 52%, #a7aab7 66%, #7d8192 78%, #d3d5dc 92%, #fff);
    box-shadow: calc((1 - var(--in)) * var(--size) * 0.075) calc((1 - var(--in)) * var(--size) * 0.095) 0 rgb(18 14 52 / 0.55);
    transform: translate(calc(var(--in) * 2% - 2%), calc(var(--in) * 5% - 5%)) scale(calc(1.06 - var(--in) * 0.1));
  }
  .stomp:focus-visible .washer { box-shadow: 0 0 0 3px var(--accent, #ffae2e); }
</style>
