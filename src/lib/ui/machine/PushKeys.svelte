<script lang="ts">
  import { knock } from './moving.svelte.js';

  // A bank of keys like an old radio's: press one and whichever was down pops up
  type Props = {
    options: { id: string; name: string }[];
    value: string;
    label: string;
    columns?: number;
    onChange: (id: string) => void;
  };
  let { options, value, label, columns = 2, onChange }: Props = $props();

  function press(id: string) {
    knock(12);
    onChange(id);
  }
</script>

<div class="keys" role="group" aria-label={label} style:--columns={columns}>
  {#each options as { id, name } (id)}
    <button aria-pressed={value === id} onclick={() => press(id)}><span>{name}</span></button>
  {/each}
</div>

<style>
  .keys {
    display: grid;
    grid-template-columns: repeat(var(--columns), 1fr);
    gap: 3px;
    padding: 4px;
    border: 2px solid #17142b;
    border-radius: 9px;
    background: #17142b;
    box-shadow: 6px 8px 0 rgb(18 14 52 / 0.4);
  }
  button { height: var(--key, 31px); padding: 0 0 4px; border: 0; background: none; cursor: pointer; touch-action: manipulation; outline: none; font: inherit; }
  span {
    display: grid;
    place-items: center;
    height: 100%;
    border-radius: 5px;
    background: linear-gradient(#fffaf0, #f0e3c4 70%, #d9c79d);
    box-shadow: 0 4px 0 #9a875c;
    color: #17142b;
    font-size: 13px;
    font-weight: 600;
    transition: transform 0.07s, box-shadow 0.07s;
  }
  [aria-pressed='true'] span {
    transform: translateY(4px);
    background: linear-gradient(#e2a53d, #ffc968);
    box-shadow: 0 0 0 #9a875c, inset 0 3px 3px rgb(60 30 0 / 0.35);
  }
  button:focus-visible span { outline: 3px solid var(--accent, #ffae2e); outline-offset: -1px; }
  @media (prefers-reduced-motion: reduce) { span { transition: none; } }
</style>
