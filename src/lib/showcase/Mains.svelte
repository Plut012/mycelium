<script lang="ts">
  import { audioState, switchMains } from '$lib/store/rack.svelte.js';
  import { BatSwitch, Lamp } from '$lib/ui/machine/index.js';

  const on = $derived(audioState.value === 'running');
</script>

<div class="mains">
  <Lamp lit={on} label="Mains" colour="amber" />
  <BatSwitch {on} label="Mains" onChange={switchMains} />
  <span>Mains</span>
</div>

<style>
  .mains {
    display: flex; align-items: center; gap: 12px;
    padding: 6px 20px 6px 16px; border-radius: 12px; background: var(--ink); color: var(--paper); font-weight: 600;
  }
  .mains > :global(.switch) { width: 40px; }
</style>
