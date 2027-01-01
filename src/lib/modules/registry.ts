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
import { compressorManifest } from './compressor/manifest.js';
import { CompressorEngine } from './compressor/engine.js';
import CompressorModule from './compressor/Module.svelte';
import { gainManifest } from './gain/manifest.js';
import { GainEngine } from './gain/engine.js';
import GainModule from './gain/Module.svelte';

import { overdriveManifest } from './overdrive/manifest.js';
import { OverdriveEngine } from './overdrive/engine.js';
import OverdriveModule from './overdrive/Module.svelte';
import { fuzzManifest } from './fuzz/manifest.js';
import { FuzzEngine } from './fuzz/engine.js';
import FuzzModule from './fuzz/Module.svelte';
import { tapeWearManifest } from './tape-wear/manifest.js';
import { TapeWearEngine } from './tape-wear/engine.js';
import TapeWearModule from './tape-wear/Module.svelte';

import { echoManifest } from './echo/manifest.js';
import { EchoEngine } from './echo/engine.js';
import EchoModule from './echo/Module.svelte';
import { roomManifest } from './room/manifest.js';
import { RoomEngine } from './room/engine.js';
import RoomModule from './room/Module.svelte';
import { shimmerManifest } from './shimmer/manifest.js';
import { ShimmerEngine } from './shimmer/engine.js';
import ShimmerModule from './shimmer/Module.svelte';

import { lfoManifest } from './lfo/manifest.js';
import { LFOEngine } from './lfo/engine.js';
import LFOModule from './lfo/Module.svelte';
import { envelopeManifest } from './envelope/manifest.js';
import { EnvelopeEngine } from './envelope/engine.js';
import EnvelopeModule from './envelope/Module.svelte';
import { rhythmManifest } from './rhythm/manifest.js';
import { RhythmEngine } from './rhythm/engine.js';
import RhythmModule from './rhythm/Module.svelte';
import { arpeggiatorManifest } from './arpeggiator/manifest.js';
import { ArpeggiatorEngine } from './arpeggiator/engine.js';
import ArpeggiatorModule from './arpeggiator/Module.svelte';

import { scopeManifest } from './scope/manifest.js';
import { ScopeEngine } from './scope/engine.js';
import ScopeModule from './scope/Module.svelte';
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
  entry(compressorManifest, CompressorEngine, CompressorModule),
  entry(gainManifest, GainEngine, GainModule),
  entry(overdriveManifest, OverdriveEngine, OverdriveModule),
  entry(fuzzManifest, FuzzEngine, FuzzModule),
  entry(tapeWearManifest, TapeWearEngine, TapeWearModule),
  entry(echoManifest, EchoEngine, EchoModule),
  entry(roomManifest, RoomEngine, RoomModule),
  entry(shimmerManifest, ShimmerEngine, ShimmerModule),
  entry(lfoManifest, LFOEngine, LFOModule),
  entry(envelopeManifest, EnvelopeEngine, EnvelopeModule),
  entry(rhythmManifest, RhythmEngine, RhythmModule),
  entry(arpeggiatorManifest, ArpeggiatorEngine, ArpeggiatorModule),
  entry(scopeManifest, ScopeEngine, ScopeModule),
  entry(outputManifest, OutputEngine, OutputModule),
]);
