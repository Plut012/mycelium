<script lang="ts">
  import { BatSwitch, Dial, GuardedSwitch, KnifeSwitch, LampButton, MainSwitch, Selector, Thumbwheel, whole } from '$lib/ui/machine/index.js';

  // Every part a hand can move, set to nothing in particular. Machines use these same ones.
  const scales = ['Chromatic', 'Hijaz', 'Bayati', 'Rast', 'Phrygian'].map((name) => ({ id: name, name }));
  const voices = [{ id: 'open', name: 'Open' }, { id: 'warm', name: 'Warm' }];

  let amount = $state(0.4);
  let scale = $state('Hijaz');
  let voice = $state('open');
  let count = $state(8);
  let circuit = $state(true);
  let knife = $state(false);
  let little = $state(false);
  let runaway = $state(false);
  let pressed = $state(false);
</script>

<div class="panel">
  <figure><Dial value={amount} min={0} max={1} label="Smooth" size={92} onChange={(v) => (amount = v)} /><figcaption>An amount</figcaption></figure>
  <figure><Selector options={scales} value={scale} label="Scale" size={84} onChange={(v) => (scale = v)} /><figcaption>A choice</figcaption></figure>
  <figure><Selector options={voices} value={voice} label="Voice" size={84} onChange={(v) => (voice = v)} /><figcaption>A choice of two</figcaption></figure>
  <figure><Thumbwheel options={whole(1, 16)} value={count} label="Steps" onChange={(v) => (count = v)} /><figcaption>A number</figcaption></figure>
  <figure><MainSwitch on={circuit} label="Circuit" powered onChange={(on) => (circuit = on)} /><figcaption>In and out of circuit</figcaption></figure>
  <figure><KnifeSwitch on={knife} label="Knife switch" onChange={(on) => (knife = on)} /><figcaption>The same, with glee</figcaption></figure>
  <figure><GuardedSwitch on={runaway} label="Guarded switch" onChange={(on) => (runaway = on)} /><figcaption>Lift the cover first</figcaption></figure>
  <figure><BatSwitch on={little} label="Little switch" onChange={(on) => (little = on)} /><figcaption>On and off</figcaption></figure>
  <figure><LampButton label="Push" lit={pressed} onPress={() => (pressed = !pressed)} /><figcaption>Now</figcaption></figure>
</div>

<style>
  .panel {
    --print: #17142b;
    display: flex; flex-wrap: wrap; gap: 36px 52px; align-items: flex-end; justify-content: center; max-width: 900px; padding: 44px 34px 30px;
    border: 2px solid #17142b; border-radius: 16px; color: var(--print); font-family: 'Jost Variable', sans-serif;
    background: linear-gradient(118deg, #a9c8db 0 38%, #9cbed3 38.2% 64%, #8fb3cb 64.2%);
    box-shadow: inset 0 0 0 4px #b9bcc4, inset 0 0 0 6px #17142b, 14px 18px 0 -2px rgb(var(--board-shadow) / 0.5);
  }
  figure { display: grid; justify-items: center; gap: 12px; margin: 0; }
  figcaption { font-size: 14px; font-weight: 500; }
</style>
