<script lang="ts">
  import { instrumentPacks } from '$lib/instruments/index.js';
  import { Dial, Needle, Plate, PushKeys, Readout, type MachineProps } from '$lib/ui/machine/index.js';
  import type { SamplerEngine } from './engine.js';
  import { samplerManifest as manifest } from './manifest.js';

  let { engine, powered, ...mount }: MachineProps<SamplerEngine> = $props();

  const attack = $derived(engine.getParameter<number>('attack'));
  const release = $derived(engine.getParameter<number>('release'));
  const brightness = $derived(engine.getParameter<number>('brightness'));
  const volume = $derived(engine.getParameter<number>('volume'));

  const tones = [
    { id: 'warm-pad', name: 'Pad' },
    { id: 'nylon', name: 'Nylon' },
    { id: 'bell', name: 'Bell' },
    { id: 'soft-keys', name: 'Keys' },
  ];
  const packs = Object.values(instrumentPacks).map(({ id, name }) => ({ id, name: name.split(' ').pop()! }));
  const keys = tones.flatMap((tone, i) => (packs[i] ? [tone, packs[i]] : [tone])); // built in left, recorded right

  // ── What is sounding, and what is on its way ──

  let pressed = $state(engine.getCurrentTone());
  let words = $state('');
  let timer: ReturnType<typeof setInterval> | undefined;

  /** The key for a recording stays down while it loads, and pops up if it can't. */
  function look() {
    const loading = engine.isInstrumentLoading();
    pressed = loading ? engine.getParameter<string>('instrument') : engine.getCurrentTone();
    const failed = engine.takeLoadError();
    if (failed) words = "Can't load it";
    else if (loading) words = `Loading ${Math.round(engine.getLoadProgress() * 100)}%`;
    else if (!words.startsWith("Can't")) words = '';
    if (!loading) clearInterval(timer);
  }
  function watch() {
    clearInterval(timer);
    timer = setInterval(look, 120);
    look();
  }
  function choose(id: string) {
    words = '';
    if (id in instrumentPacks) {
      engine.setParameter('instrument', id);
    } else {
      engine.setParameter('instrument', '');
      engine.setParameter('tone', id);
    }
    watch();
  }
  $effect(() => {
    void [engine.getParameter('instrument'), engine.getParameter('tone')]; // an undo may have changed them
    watch(); // and a save may still be loading its instrument
    return () => clearInterval(timer);
  });

  const nameOf = (id: string) => keys.find((k) => k.id === id)?.name ?? id;
</script>

<Plate
  {manifest}
  {...mount}
  maker="Borrowed voices"
  paint="#7b3a68"
  print="#fdf1d2"
  shapes={[
    { points: '0,0 58,0 0,48', fill: '#8a4676' },
    { points: '100,8 100,64 34,100 0,100 0,76', fill: '#672d5a' },
    { points: '100,64 100,100 34,100', fill: '#4c2147' },
  ]}
>
  <div class="face">
    <div class="left">
      <Needle analyser={engine.getAnalyserNode()} label="Level out" {powered} />
      <Readout {powered} label="Playing">{words || nameOf(pressed)}</Readout>
    </div>
    <PushKeys options={keys} value={pressed} label="Sound" onChange={choose} />
    <div class="dials">
      <Dial value={attack} min={0.001} max={1} label="Attack" unit=" s" size={60} onChange={(v) => engine.setParameter('attack', v)} />
      <Dial value={release} min={0.01} max={3} label="Release" unit=" s" size={60} onChange={(v) => engine.setParameter('release', v)} />
      <Dial value={brightness} min={0} max={1} label="Bright" size={60} onChange={(v) => engine.setParameter('brightness', v)} />
      <Dial value={volume} min={0} max={1} label="Volume" size={60} metal="steel" onChange={(v) => engine.setParameter('volume', v)} />
    </div>
  </div>
</Plate>

<style>
  .face { display: grid; grid-template-columns: 178px 1fr; gap: 0 18px; align-content: space-between; align-items: center; height: 100%; padding: 6px 0 10px; }
  .left { display: grid; gap: 13px; }
  .dials { grid-column: 1 / -1; display: flex; justify-content: space-between; }
</style>
