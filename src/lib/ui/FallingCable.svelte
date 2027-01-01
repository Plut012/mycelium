<script lang="ts">
  import { onMount } from 'svelte';
  import { FALL, fallen, type Span } from '$lib/rack/cable.js';
  import PatchCable from './PatchCable.svelte';

  // A cable that came out of its jacks, on its way to the floor
  type Props = { span: Span; colour: string; onLanded: () => void };
  let { span, colour, onLanded }: Props = $props();

  let seconds = $state(0);
  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return onLanded();
    const start = performance.now();
    let frame = requestAnimationFrame(function drop(now) {
      seconds = Math.max(0, now - start) / 1000;
      if (seconds > FALL) onLanded();
      else frame = requestAnimationFrame(drop);
    });
    return () => cancelAnimationFrame(frame);
  });
</script>

<div style:opacity={Math.min(1, (FALL - seconds) * 6)}><PatchCable {...fallen(span, seconds)} {colour} /></div>
