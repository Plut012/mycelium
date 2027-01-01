<script lang="ts">
  import { knock } from './moving.svelte.js';

  type Props = { label: string; title?: string; onPress: () => void };
  let { label, title, onPress }: Props = $props();
</script>

<button {title} onclick={() => { knock(12); onPress(); }}><i></i>{label}</button>

<style>
  button {
    display: inline-flex; align-items: center; gap: 10px; padding: 0; border: 0; background: none; color: inherit; cursor: pointer;
    font: 600 13px 'Jost Variable', sans-serif; letter-spacing: 0.12em; text-transform: uppercase; touch-action: manipulation; outline: none;
  }
  i {
    width: 36px; height: 36px; border-radius: 50%; border: 2px solid #17142b;
    background:
      radial-gradient(circle at 36% 30%, rgb(255 255 255 / 0.85) 0 5%, transparent 12%),
      radial-gradient(circle, #e2402f 0 40%, #9c1420 50%, #17142b 52% 57%, transparent 58%),
      conic-gradient(from -45deg, #fff, #8b8fa1 25%, #e5e5e2 50%, #666a7e 75%, #fff);
    box-shadow: 5px 6px 0 rgb(18 14 52 / 0.4);
  }
  button:active i { box-shadow: 2px 2px 0 rgb(18 14 52 / 0.4); transform: translate(1px, 2px); }
  button:focus-visible i { outline: 3px solid var(--accent, #ffae2e); outline-offset: 1px; }
</style>
