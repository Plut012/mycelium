<script lang="ts">
  import { BatSwitch, Dial, Lamp, Needle, Plate, type MachineProps } from '$lib/ui/machine/index.js';
  import type { TinVoiceEngine, TinVoiceName } from './engine.js';
  import { tinVoiceManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<TinVoiceEngine> = $props();

  const VOICES: TinVoiceName[] = ['sine-pad', 'kalimba', 'flute', 'saw', 'bell'];
  const NAMES = ['Pad', 'Kalimba', 'Flute', 'Saw', 'Bell'];

  let voice = $state(VOICES.indexOf(engine.getParameter<TinVoiceName>('voice')));
  let sub = $state(engine.getParameter<number>('sub') > 0.5);
  let level = $state(engine.getParameter<number>('level'));
</script>

<Plate
  {manifest}
  {...mount}
  maker="Five throats"
  paint="#c3d0d4"
  print="#17142b"
  shapes={[
    { points: '0,0 40,0 0,62', fill: '#dbe4e5' },
    { points: '0,100 0,78 100,30 100,58 12,100', fill: '#ef8a4c' },
    { points: '12,100 100,58 100,100', fill: '#a9bac1' },
  ]}
>
  <div class="face">
    <div class="meter"><Needle analyser={engine.getAnalyserNode()} label="Level out" {powered} /></div>
    <div class="sub">
      <div><Lamp lit={powered && sub} label="Sub" colour="amber" /><BatSwitch on={sub} label="Sub octave" onChange={(on) => { sub = on; engine.setParameter('sub', on ? 1 : 0); }} /></div>
      Sub
    </div>
    <div class="dials">
      <div class="voice">
        <Dial value={voice} min={0} max={VOICES.length - 1} step={1} format={(v) => NAMES[v]} label="Voice" size={86} onChange={(v) => { voice = v; engine.setParameter('voice', VOICES[v]); }} />
      </div>
      <Dial value={level} min={0} max={1} label="Level" size={74} metal="steel" onChange={(v) => { level = v; engine.setParameter('level', v); }} />
    </div>
  </div>
</Plate>

<style>
  .face { display: grid; grid-template-columns: 1fr 112px; gap: 0 20px; align-content: space-between; align-items: center; height: 100%; padding: 4px 0 8px; }
  .sub { display: grid; justify-items: center; font-size: 13px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
  .sub div { display: flex; align-items: center; gap: 12px; }
  .dials { grid-column: 1 / -1; display: flex; align-items: flex-end; justify-content: space-between; padding: 0 6px 0 52px; }
</style>
