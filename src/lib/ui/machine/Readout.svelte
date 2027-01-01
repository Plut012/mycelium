<script lang="ts">
  import type { Snippet } from 'svelte';

  // A little lit window with words in it. Dark when the mains are off.
  type Props = { powered: boolean; label: string; children: Snippet };
  let { powered, label, children }: Props = $props();
</script>

<output class:powered aria-label={label}><span>{@render children()}</span></output>

<style>
  output {
    display: grid;
    place-items: center;
    height: 34px;
    padding: 0 12px;
    border: 2px solid #17142b;
    border-radius: 8px;
    background: #a89a7c;
    box-shadow: inset 0 3px 0 rgb(18 14 52 / 0.28), 0 0 0 2.5px #b9bcc4, 0 0 0 4.5px #17142b;
    color: #17142b;
    font-size: 15px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    transition: background-color 0.5s;
  }
  .powered { background: #ffdf9b; }
  span { opacity: 0; }
  .powered span { opacity: 1; }
</style>
