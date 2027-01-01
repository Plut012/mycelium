<script lang="ts">
  import { BatSwitch, Dial, MainSwitch, Plate, Selector, type MachineProps } from '$lib/ui/machine/index.js';
  import type { RoomEngine } from './engine.js';
  import { roomManifest as manifest } from './manifest.js';
  import { ROOMS, type RoomName } from './rooms.js';

  let { engine, powered, ...mount }: MachineProps<RoomEngine> = $props();

  const room = $derived(engine.getParameter<RoomName>('room'));
  const decay = $derived(engine.getParameter<number>('decay'));
  const damp = $derived(engine.getParameter<number>('damp'));
  const dry = $derived(engine.getParameter<number>('dry'));
  const wet = $derived(engine.getParameter<number>('wet'));
  const dark = $derived(engine.getParameter<number>('dark') > 0.5);
  const engaged = $derived(engine.getParameter<number>('engaged') > 0.5);

  const rooms = ROOMS.map((id) => ({ id, name: id[0].toUpperCase() + id.slice(1) }));
</script>

<!-- A long empty room, seen from the door -->
<Plate
  {manifest}
  {...mount}
  maker="Nobody in"
  paint="#8fb3cb"
  print="#17142b"
  shapes={[
    { points: '0,0 100,0 64,38 36,38', fill: '#a9c8db' },
    { points: '0,100 100,100 64,60 36,60', fill: '#78a0bc' },
    { points: '100,0 100,100 64,60 64,38', fill: '#9cbed3' },
    { points: '36,38 64,38 64,60 36,60', fill: '#b9d3e2' },
  ]}
>
  <div class="face">
    <div class="room"><Selector options={rooms} value={room} label="Room" size={98} onChange={(r) => engine.setParameter('room', r)} /></div>
    <div class="main"><MainSwitch on={engaged} label="Room" {powered} onChange={(on) => engine.setParameter('engaged', on ? 1 : 0)} /></div>
    <div class="decay"><Dial value={decay} min={0.1} max={6} label="Decay" unit=" s" size={78} onChange={(v) => engine.setParameter('decay', v)} /></div>
    <div class="dark"><BatSwitch on={dark} label="Dark" onChange={(on) => engine.setParameter('dark', on ? 1 : 0)} />Dark</div>
    <div class="dials">
      <Dial value={damp} min={0} max={1} label="Damp" size={50} onChange={(v) => engine.setParameter('damp', v)} />
      <Dial value={dry} min={0} max={1} label="Dry" size={50} metal="steel" onChange={(v) => engine.setParameter('dry', v)} />
      <Dial value={wet} min={0} max={1} label="Wet" size={50} metal="steel" onChange={(v) => engine.setParameter('wet', v)} />
    </div>
  </div>
</Plate>

<style>
  .face { display: grid; grid-template: 'room room main' auto 'decay dark main' 1fr 'decay dials dials' auto / 122px 1fr 100px; height: 100%; }
  .room { grid-area: room; margin: -6px 0 0 6px; }
  .main { grid-area: main; justify-self: end; --main: 92px; }
  .decay { grid-area: decay; align-self: end; }
  .dark { grid-area: dark; display: flex; align-items: center; justify-content: center; gap: 12px; font-size: 13px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
  .dark > :global(.switch) { width: 50px; }
  .dials { grid-area: dials; display: flex; justify-content: space-between; }
</style>
