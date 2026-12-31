<script lang="ts">
  import { tick } from 'svelte';
  import { saves } from '$lib/rack/saves.svelte.js';
  import { rackName } from '$lib/store/rack.svelte.js';

  let dialog: HTMLDialogElement | undefined = $state();
  let nameField: HTMLInputElement | undefined = $state();
  let name = $state('');

  $effect(() => {
    if (!dialog) return;
    if (saves.view && !dialog.open) {
      name = rackName.value;
      dialog.showModal();
      tick().then(() => nameField?.select()); // once it holds the name
    } else if (!saves.view && dialog.open) {
      dialog.close();
    }
  });

  function when(savedAt: number): string {
    if (!savedAt) return 'No date (older save)';
    return new Date(savedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }

  function save(e: Event) {
    e.preventDefault();
    saves.save(name);
  }
</script>

<!-- Keys pressed in here stop here, so they don't play notes or act on the rack. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<dialog
  bind:this={dialog}
  aria-labelledby="saves-title"
  onkeydown={(e) => e.stopPropagation()}
  oncancel={(e) => { e.preventDefault(); saves.close(); }}
  onclose={() => saves.close()}
  onclick={(e) => { if (e.target === dialog) saves.close(); }}
>
  {#if saves.view}
    <div class="content">
      <h2 id="saves-title">
        {saves.view === 'save' ? 'Save rack' : saves.view === 'load' ? 'Open a save' : 'Unsaved changes'}
      </h2>

      {#if saves.error}
        <p class="error" role="alert">{saves.error}</p>
      {/if}

      {#if saves.view === 'save'}
        <form onsubmit={save}>
          <label>
            Name
            <input bind:this={nameField} bind:value={name} maxlength="80" autocomplete="off" />
          </label>
          {#if saves.current}
            <p>Save replaces “{saves.current.name}”, from {when(saves.current.savedAt)}.</p>
          {/if}
          <div class="actions">
            <button type="submit" class="primary" disabled={saves.busy || !name.trim()}>Save</button>
            {#if saves.current}
              <button type="button" disabled={saves.busy || !name.trim()} onclick={() => saves.save(name, true)}>
                Save as new
              </button>
            {/if}
            <button type="button" onclick={() => saves.close()}>Cancel</button>
          </div>
        </form>

      {:else if saves.view === 'load'}
        {#if saves.list.length === 0 && !saves.busy && !saves.error}
          <p>No saves yet.</p>
        {/if}
        <ul>
          {#each saves.list as entry (entry.id)}
            <li>
              {#if saves.deleting === entry.id}
                <span class="question">Delete “{entry.name}”?</span>
                <button class="danger" disabled={saves.busy} onclick={() => saves.confirmDelete()}>Delete</button>
                <button onclick={() => saves.askDelete(null)}>Keep</button>
              {:else}
                <button class="open" disabled={saves.busy} onclick={() => saves.load(entry.id)}>
                  <span class="name">{entry.name}</span>
                  <span class="date">{when(entry.savedAt)}</span>
                </button>
                <button aria-label="Delete {entry.name}" title="Delete" onclick={() => saves.askDelete(entry.id)}>&times;</button>
              {/if}
            </li>
          {/each}
        </ul>
        <div class="actions">
          <button onclick={() => saves.close()}>Cancel</button>
        </div>

      {:else}
        {@const next = saves.replacement?.name}
        <p>
          “{rackName.value}” has changes you haven't saved.
          {next ? `Opening “${next}”` : 'Starting a new rack'} loses them.
        </p>
        <div class="actions">
          <button class="danger" disabled={saves.busy} onclick={() => saves.confirmReplace()}>
            {next ? 'Open anyway' : 'Start new'}
          </button>
          <button onclick={() => saves.open('save')}>Save first</button>
          <button onclick={() => saves.close()}>Cancel</button>
        </div>
      {/if}
    </div>
  {/if}
</dialog>

<style>
  dialog {
    padding: 0;
    width: min(420px, calc(100vw - 32px));
    background: #241a15;
    color: var(--label-color, #a89880);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: 6px;
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 13px;
  }
  dialog::backdrop { background: rgba(0, 0, 0, 0.7); }

  .content { padding: 20px; }
  h2 { margin: 0 0 16px; font-size: 14px; color: var(--module-title-color, #c8b89a); }
  p { margin: 12px 0; line-height: 1.4; }
  .error { color: #f08070; }

  label { display: flex; flex-direction: column; gap: 6px; }

  input, button {
    font: inherit;
    color: var(--module-title-color, #c8b89a);
    background: rgba(26, 18, 16, 0.8);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: 3px;
    padding: 9px 12px;
  }
  /* Below 16px, iPhones zoom the page when the field is focused */
  input { font-size: 16px; }
  button { cursor: pointer; }
  button:disabled { opacity: 0.4; cursor: default; }
  .primary { border-color: var(--knob-indicator, #7fba5c); color: var(--knob-indicator, #7fba5c); }
  .danger { border-color: #c04040; color: #f08070; }

  .actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; margin-top: 16px; }

  ul { list-style: none; margin: 0; padding: 0; max-height: 50vh; overflow-y: auto; }
  li { display: flex; align-items: stretch; gap: 6px; margin-bottom: 6px; }
  .open { flex: 1; min-width: 0; text-align: left; display: flex; flex-direction: column; gap: 3px; }
  .name, .question { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .question { flex: 1; align-self: center; }
  .name { width: 100%; }
  .date { font-size: 11px; opacity: 0.8; }
</style>
