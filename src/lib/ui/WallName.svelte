<script lang="ts">
  import { tick } from 'svelte';
  import { walls } from '$lib/rack/walls.svelte.js';
  import { rackName } from '$lib/store/rack.svelte.js';

  let writing = $state(false);
  let name = $state('');
  let field: HTMLInputElement | undefined = $state();
  let plate: HTMLButtonElement | undefined = $state();

  async function write() {
    name = rackName.value;
    writing = true;
    await tick();
    field?.select();
  }
  async function done(keep: boolean) {
    if (!writing) return;
    writing = false;
    if (keep) walls.rename(name);
  }
  async function key(e: KeyboardEvent) {
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.preventDefault(); // or the same press would click the name, once it has the focus
    e.stopPropagation();
    done(e.key === 'Enter');
    await tick();
    plate?.focus();
  }
</script>

<!-- The wall's name. Click it to write another. -->
<div class="name">
  {#if writing}
    <input bind:this={field} bind:value={name} aria-label="Wall name" maxlength="80" autocomplete="off" onkeydown={key} onblur={() => done(true)} />
  {:else}
    <button bind:this={plate} onclick={write} title="Rename this wall">{rackName.value}</button>
  {/if}
</div>

<style>
  .name { flex: 1; min-width: 0; display: flex; }
  button, input {
    min-width: 0; height: 38px; padding: 0 12px; border: 0; border-radius: 8px; background: none; color: inherit;
    font: 600 18px 'Jost Variable', sans-serif;
  }
  button { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: text; }
  button:hover { background: var(--ink-raised); }
  input { width: min(340px, 100%); background: #fff7e2; color: var(--ink); }
  button:focus-visible, input:focus-visible { outline: 3px solid var(--accent); outline-offset: -1px; }
</style>
