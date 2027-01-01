<script lang="ts">
  import { onMount } from 'svelte';
  import { drawerIds, drawerNames, machinesIn } from '$lib/rack/drawers.svelte.js';
  import { modules, openRack, rackOf, switchMains } from '$lib/store/rack.svelte.js';
  import Mains from './Mains.svelte';
  import Stand from './Stand.svelte';

  // Every machine there is, straight from the registry, so a new one turns up by itself
  const groups = drawerIds.map((id) => [drawerNames[id], machinesIn(id).map((m) => m.id)] as const);
  openRack(rackOf({
    id: 'machines', name: 'Every machine', description: '', connections: [],
    modules: groups.flatMap(([, types]) => types.map((type) => ({ type }))),
  }));
  void switchMains(false); // they wait for someone to switch them on
  const machine = (type: string) => modules.value.find((m) => m.type === type)!;

  // A plucked note goes through each one that takes sound, so its meters have
  // something to show. Nobody hears it.
  onMount(() => {
    const fed = modules.value.flatMap(({ engine, manifest }) => {
      const port = manifest.inputs.find((p) => p.type === 'audio');
      return port ? [{ into: engine.getInputNode(port.id) as AudioNode, out: manifest.outputs[0] && engine.getOutputNode(manifest.outputs.at(-1)!.id) }] : [];
    });
    const ctx = fed[0].into.context;
    const note = new OscillatorNode(ctx, { type: 'triangle', frequency: 220 });
    const pluck = new GainNode(ctx, { gain: 0 });
    const nowhere = new GainNode(ctx, { gain: 0 });
    note.connect(pluck);
    nowhere.connect(ctx.destination);
    for (const { into, out } of fed) {
      pluck.connect(into);
      out?.connect(nowhere);
    }
    note.start();
    const hand = setInterval(() => {
      if (ctx.state !== 'running') return;
      pluck.gain.setValueAtTime(0.5, ctx.currentTime);
      pluck.gain.setTargetAtTime(0, ctx.currentTime + 0.02, 0.35);
    }, 1500);
    return () => {
      clearInterval(hand);
      note.stop();
      for (const node of [note, pluck, nowhere]) node.disconnect();
    };
  });
</script>

<div class="every">
  <Mains />
  {#each groups as [drawer, types] (drawer)}
    <h2>{drawer}</h2>
    <div class="row">{#each types as type (type)}<Stand instance={machine(type)} />{/each}</div>
  {/each}
</div>

<style>
  .every { display: grid; gap: 30px; justify-items: center; width: 100%; padding-bottom: 20px; }
  h2 { margin: 12px 0 -10px; padding: 2px 16px; border-radius: 8px; background: var(--ink); color: var(--paper); font-size: 15px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
  .row { display: flex; flex-wrap: wrap; gap: 40px 44px; justify-content: center; align-items: flex-start; }
</style>
