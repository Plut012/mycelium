<script lang="ts">
  import type { Snippet } from 'svelte';

  // A dark glass window in a steel frame. What's behind it lights up with the mains.
  type Props = { powered: boolean; label: string; children: Snippet };
  let { powered, label, children }: Props = $props();
</script>

<div class="glass" class:powered role="img" aria-label={label}><div class="lit">{@render children()}</div></div>

<style>
  .glass {
    position: relative;
    height: 100%;
    border: 2px solid #17142b;
    border-radius: 9px;
    overflow: hidden;
    background: linear-gradient(#2b1626, #3a1d2c);
    box-shadow: 0 0 0 2.5px #b9bcc4, 0 0 0 4.5px #17142b, 9px 11px 0 2px rgb(18 14 52 / 0.36);
  }
  .glass::before { content: ''; position: absolute; z-index: 2; inset: 0 0 auto; height: 5px; background: rgb(0 0 0 / 0.35); }
  /* the same low sun that slides across the meters */
  .glass::after { content: ''; position: absolute; z-index: 2; inset: 0; background: linear-gradient(118deg, transparent 9%, rgb(255 255 255 / 0.07) 9.4% 30%, transparent 30.4%); }
  .lit { position: absolute; inset: 0; opacity: 0; transition: opacity 0.4s ease-out; }
  .powered .lit { opacity: 1; transition: opacity 0.8s ease-in 0.1s; }
</style>
