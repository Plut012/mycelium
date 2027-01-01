import type { Component } from 'svelte';
import type { ModuleEngine, ModuleManifest } from '$lib/engine/Module.js';

import { duetManifest } from './duet/manifest.js';
import { DuetEngine } from './duet/engine.js';
import DuetModule from './duet/Module.svelte';
import { hexKeyboardManifest } from './hex-keyboard/manifest.js';
import { HexKeyboardEngine } from './hex-keyboard/engine.js';
import HexKeyboardModule from './hex-keyboard/Module.svelte';
import { qwertyHexManifest } from './hex-qwerty/manifest.js';
import { QwertyHexEngine } from './hex-qwerty/engine.js';
import QwertyHexModule from './hex-qwerty/Module.svelte';

import { oscillatorManifest } from './oscillator/manifest.js';
import { OscillatorEngine } from './oscillator/engine.js';
import OscillatorModule from './oscillator/Module.svelte';
import { samplerManifest } from './sampler/manifest.js';
import { SamplerEngine } from './sampler/engine.js';
import SamplerModule from './sampler/Module.svelte';
import { tinVoiceManifest } from './tin-voice/manifest.js';
import { TinVoiceEngine } from './tin-voice/engine.js';
import TinVoiceModule from './tin-voice/Module.svelte';
import { audioInputManifest } from './audio-input/manifest.js';
import { AudioInputEngine } from './audio-input/engine.js';
import AudioInputModule from './audio-input/Module.svelte';

import { filterManifest } from './filter/manifest.js';
import { FilterEngine } from './filter/engine.js';
import FilterModule from './filter/Module.svelte';
import { wahManifest } from './wah/manifest.js';
import { WahEngine } from './wah/engine.js';
import WahModule from './wah/Module.svelte';
import { squeezerManifest } from './squeezer/manifest.js';
import { SqueezerEngine } from './squeezer/engine.js';
import SqueezerModule from './squeezer/Module.svelte';
import { gainManifest } from './gain/manifest.js';
import { GainEngine } from './gain/engine.js';
import GainModule from './gain/Module.svelte';

import { kingOfToneManifest } from './king-of-tone/manifest.js';
import { KingOfToneEngine } from './king-of-tone/engine.js';
import KingOfToneModule from './king-of-tone/Module.svelte';
import { bluesbreakerManifest } from './bluesbreaker/manifest.js';
import { BluesbreakerEngine } from './bluesbreaker/engine.js';
import BluesbreakerModule from './bluesbreaker/Module.svelte';
import { rustBucketManifest } from './rust-bucket/manifest.js';
import { RustBucketEngine } from './rust-bucket/engine.js';
import RustBucketModule from './rust-bucket/Module.svelte';
import { xFactorManifest } from './x-factor/manifest.js';
import { XFactorEngine } from './x-factor/engine.js';
import XFactorModule from './x-factor/Module.svelte';

import { delayManifest } from './delay/manifest.js';
import { DelayEngine } from './delay/engine.js';
import DelayModule from './delay/Module.svelte';
import { arp87Manifest } from './arp87/manifest.js';
import { Arp87Engine } from './arp87/engine.js';
import Arp87Module from './arp87/Module.svelte';
import { reverbManifest } from './reverb/manifest.js';
import { ReverbEngine } from './reverb/engine.js';
import ReverbModule from './reverb/Module.svelte';
import { hammertoneManifest } from './hammertone/manifest.js';
import { HammertoneEngine } from './hammertone/engine.js';
import HammertoneModule from './hammertone/Module.svelte';
import { haloManifest } from './halo/manifest.js';
import { HaloEngine } from './halo/engine.js';
import HaloModule from './halo/Module.svelte';

import { lfoManifest } from './lfo/manifest.js';
import { LFOEngine } from './lfo/engine.js';
import LFOModule from './lfo/Module.svelte';
import { envelopeManifest } from './envelope/manifest.js';
import { EnvelopeEngine } from './envelope/engine.js';
import EnvelopeModule from './envelope/Module.svelte';
import { euclidManifest } from './euclid/manifest.js';
import { EuclidEngine } from './euclid/engine.js';
import EuclidModule from './euclid/Module.svelte';
import { bloomManifest } from './bloom/manifest.js';
import { BloomEngine } from './bloom/engine.js';
import BloomModule from './bloom/Module.svelte';

import { monitorManifest } from './monitor/manifest.js';
import { MonitorEngine } from './monitor/engine.js';
import MonitorModule from './monitor/Module.svelte';
import { outputManifest } from './output/manifest.js';
import { OutputEngine } from './output/engine.js';
import OutputModule from './output/Module.svelte';

export interface RegistryEntry {
  manifest: ModuleManifest;
  /** Construct a new engine instance, for a module that is added to the rack. */
  createEngine: () => ModuleEngine;
  /** The Svelte component that draws its front. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: Component<any>;
}

const entry = (manifest: ModuleManifest, Engine: new () => ModuleEngine, component: RegistryEntry['component']): [string, RegistryEntry] =>
  [manifest.id, { manifest, createEngine: () => new Engine(), component }];

/** Every module, in the order they lie in their drawers. */
export const moduleRegistry = new Map<string, RegistryEntry>([
  entry(duetManifest, DuetEngine, DuetModule),
  entry(hexKeyboardManifest, HexKeyboardEngine, HexKeyboardModule),
  entry(qwertyHexManifest, QwertyHexEngine, QwertyHexModule),
  entry(oscillatorManifest, OscillatorEngine, OscillatorModule),
  entry(samplerManifest, SamplerEngine, SamplerModule),
  entry(tinVoiceManifest, TinVoiceEngine, TinVoiceModule),
  entry(audioInputManifest, AudioInputEngine, AudioInputModule),
  entry(filterManifest, FilterEngine, FilterModule),
  entry(wahManifest, WahEngine, WahModule),
  entry(squeezerManifest, SqueezerEngine, SqueezerModule),
  entry(gainManifest, GainEngine, GainModule),
  entry(kingOfToneManifest, KingOfToneEngine, KingOfToneModule),
  entry(bluesbreakerManifest, BluesbreakerEngine, BluesbreakerModule),
  entry(rustBucketManifest, RustBucketEngine, RustBucketModule),
  entry(xFactorManifest, XFactorEngine, XFactorModule),
  entry(delayManifest, DelayEngine, DelayModule),
  entry(arp87Manifest, Arp87Engine, Arp87Module),
  entry(reverbManifest, ReverbEngine, ReverbModule),
  entry(hammertoneManifest, HammertoneEngine, HammertoneModule),
  entry(haloManifest, HaloEngine, HaloModule),
  entry(lfoManifest, LFOEngine, LFOModule),
  entry(envelopeManifest, EnvelopeEngine, EnvelopeModule),
  entry(euclidManifest, EuclidEngine, EuclidModule),
  entry(bloomManifest, BloomEngine, BloomModule),
  entry(monitorManifest, MonitorEngine, MonitorModule),
  entry(outputManifest, OutputEngine, OutputModule),
]);
