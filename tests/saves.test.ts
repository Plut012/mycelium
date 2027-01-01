import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import type { RackState } from '$lib/engine/Rack.js';
import type { Starter } from '$lib/starters/types.js';
import { stored } from './fakes.js';

vi.mock('$lib/modules/registry.js', async () => (await import('./fakes.js')).fakeRegistry);
vi.mock('$lib/rack/storage.js', async () => (await import('./fakes.js')).fakeStorage);
vi.stubGlobal('AudioContext', class { state = 'running'; });

const { saves } = await import('$lib/rack/saves.svelte.js');
const { shareRack } = await import('$lib/rack/sharing.js');
const { notice } = await import('$lib/rack/notice.svelte.js');
const store = await import('$lib/store/rack.svelte.js');
const { addModule, modules, newRack, rackId, rackName } = store;

const { activeTheme } = await import('$lib/store/theme.js');
const { view } = await import('$lib/rack/view.svelte.js');

const starter: Starter = {
  id: 'pair', name: 'Pair', description: '',
  modules: [{ type: 'fake', key: 'a' }, { type: 'fake', key: 'b', params: { level: 0.2 } }],
  connections: [{ from: { key: 'a', port: 'out' }, to: { key: 'b', port: 'in' } }],
};

const add = () => addModule('fake', { x: 0, y: 0 })!;
const level = () => modules.value[0].engine.getParameter('level');

let now = 1000;
beforeEach(() => {
  vi.spyOn(Date, 'now').mockImplementation(() => (now += 1000));
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  stored.clear();
  newRack();
  saves.close();
});
afterEach(() => { vi.restoreAllMocks(); });

describe('saves', () => {
  it('keeps three named saves apart when opening, overwriting and deleting', async () => {
    for (const [name, value] of [['One', 0.1], ['Two', 0.2], ['Three', 0.3]] as const) {
      newRack();
      add().engine.setParameter('level', value);
      await saves.save(name);
    }
    await saves.open('load');
    expect(saves.list.map((s) => s.name)).toEqual(['Three', 'Two', 'One']);
    const [three, two, one] = saves.list.map((s) => s.id);

    await saves.load(one);
    expect([rackName.value, level()]).toEqual(['One', 0.1]);
    modules.value[0].engine.setParameter('level', 0.9);
    await saves.save('One again');

    await saves.open('load');
    expect(saves.list.map((s) => s.name)).toEqual(['One again', 'Three', 'Two']);
    expect(saves.current?.id).toBe(one);

    saves.askDelete(two);
    expect(stored.size).toBe(3);
    await saves.confirmDelete();
    expect(saves.list.map((s) => s.id)).toEqual([one, three]);

    await saves.load(three);
    expect(level()).toBe(0.3);
    await saves.load(one);
    expect(level()).toBe(0.9);
  });

  it('"Save as new" leaves the earlier save as it was', async () => {
    add().engine.setParameter('level', 0.1);
    await saves.save('First');
    const first = rackId.value;
    modules.value[0].engine.setParameter('level', 0.7);
    await saves.save('Second', true);

    expect(rackId.value).not.toBe(first);
    expect(rackName.value).toBe('Second');
    expect(stored.get(first)?.name).toBe('First');
    expect(stored.get(first)?.modules[0].parameters.level).toBe(0.1);
  });

  it('never overwrites a save from a new rack or an opened link', async () => {
    add();
    await saves.save('Mine');
    const link = await store.getRackURL();

    await store.loadFromURL(link);
    await saves.open('save');
    expect(saves.current).toBeNull();
    await saves.save('From link');

    newRack();
    add();
    await saves.save('Fresh');
    expect([...stored.values()].map((s) => s.name)).toEqual(['Mine', 'From link', 'Fresh']);
  });

  it('opens and lists older saves that have no date', async () => {
    const older: RackState = {
      id: 'old', name: 'Untitled Rack', theme: 'ancient-forest', connections: [],
      modules: [{ id: 'm', type: 'fake', position: { x: 1, y: 2 }, size: { w: 3, h: 4 }, parameters: {} }],
    };
    stored.set('old', older);
    add();
    await saves.save('Newer');
    await saves.open('load');
    expect(saves.list.map((s) => [s.name, s.savedAt > 0])).toEqual([['Newer', true], ['Untitled Rack', false]]);
    await saves.load('old');
    expect(modules.value).toHaveLength(1);
  });

  it('needs a name, and trims it', async () => {
    await saves.save('   ');
    expect(stored.size).toBe(0);
    await saves.save('  Dusk ');
    expect(rackName.value).toBe('Dusk');
  });

  it('saves once on a double click', async () => {
    await Promise.all([saves.save('Twice', true), saves.save('Twice', true)]);
    expect(stored.size).toBe(1);
  });

  it('says so when saving fails, and keeps the rack as it was', async () => {
    add();
    await saves.open('save');
    const id = rackId.value;
    vi.spyOn(stored, 'set').mockImplementationOnce(() => { throw new Error('full'); });
    await saves.save('Doomed', true);
    expect(saves.error).toMatch(/couldn't save/i);
    expect(saves.view).toBe('save');
    expect([rackId.value, rackName.value]).toEqual([id, 'Untitled Rack']);
  });

  it('says so when a save has gone', async () => {
    await saves.open('load');
    await saves.load('gone');
    expect(saves.error).toMatch(/couldn't open/i);
  });

  it('asks before a new rack loses changes, and only then', async () => {
    await saves.startNew();
    expect(saves.view).toBeNull();

    add();
    await saves.startNew();
    expect([saves.view, saves.replacement?.name]).toEqual(['replace', null]);
    expect(modules.value).toHaveLength(1);

    await saves.save('Kept');
    const kept = rackId.value;
    await saves.startNew();
    expect(saves.view).toBeNull();
    expect(modules.value).toHaveLength(0);
    expect(rackId.value).not.toBe(kept);

    await saves.load(kept);
    modules.value[0].engine.setParameter('level', 0.8);
    await saves.startNew();
    expect(saves.view).toBe('replace');
    await saves.confirmReplace();
    expect(modules.value).toHaveLength(0);
    expect(saves.view).toBeNull();
  });

  it('asks before opening a save or a starter over unsaved changes', async () => {
    add();
    await saves.save('Kept');
    const kept = rackId.value;
    modules.value[0].engine.setParameter('level', 0.9);

    await saves.open('load');
    await saves.load(kept);
    expect([saves.view, saves.replacement?.name]).toEqual(['replace', 'Kept']);
    expect(level()).toBe(0.9);
    await saves.confirmReplace();
    expect([saves.view, level()]).toEqual([null, 0.5]);

    modules.value[0].engine.setParameter('level', 0.9);
    await saves.openStarter(starter);
    expect(saves.replacement?.name).toBe('Pair');
    saves.close();
    expect(rackName.value).toBe('Kept');

    // An untouched starter is nothing to lose
    await saves.openStarter(starter);
    await saves.confirmReplace();
    await saves.openStarter(starter);
    expect(saves.view).toBeNull();
    expect(rackName.value).toBe('Pair');
  });
});

describe('starters', () => {
  it('opens as a new rack, arranged, connected and in view', async () => {
    add();
    await saves.save('Mine');
    const mine = rackId.value;
    view.resize(276, 900);
    await saves.openStarter(starter);
    expect(modules.value.map((m) => m.position)).toEqual([{ x: 0, y: 0 }, { x: 4, y: 0 }]);
    expect(modules.value.map((m) => m.engine.getParameter('level'))).toEqual([0.5, 0.2]);
    expect(store.connections.value).toHaveLength(1);
    expect(rackId.value).not.toBe(mine);
    expect(view.zoom).toBeCloseTo(276 / (7 * 72 + 48));
    await saves.startNew();
    expect(view.zoom).toBe(1);
  });
});

describe('racks from before the wall', () => {
  const box = (i: number) => ({ id: `m${i}`, type: 'fake', position: { x: i, y: 0 }, size: { w: 1, h: 1 }, parameters: {} });
  const before: RackState = {
    version: 2, id: 'before', name: 'Before', theme: 'tiffany-peacock', modules: [box(0), box(1), box(2)], connections: [],
  };

  it('are tidied as they open, on the default board, with nothing to save', async () => {
    stored.set('before', before);
    await saves.load('before');
    expect(modules.value.map((m) => m.position.x)).toEqual([0, 4, 8]);
    expect(store.hasUnsavedChanges()).toBe(false);
    expect(get(activeTheme).id).toBe('navy');
  });

  it('newer ones keep their places, their board and their cables\' colours', async () => {
    const a = addModule('fake', { x: -3, y: 2 })!;
    const b = addModule('fake', { x: 20, y: 9 })!;
    const ends = (from: typeof a, to: typeof b) => [{ moduleId: from.id, portId: 'out' }, { moduleId: to.id, portId: 'in' }] as const;
    const first = store.connectPorts(...ends(a, b))!;
    store.connectPorts(...ends(b, a));
    store.disconnectPorts(first.id);
    const colours = () => store.connections.value.map((c) => c.colour);
    expect(colours()).toEqual([1]);
    store.setRackTheme('cream');
    await saves.save('Now');
    const id = rackId.value;
    newRack();
    store.setRackTheme('navy');
    await saves.load(id);
    expect(modules.value.map((m) => m.position)).toEqual([{ x: -3, y: 2 }, { x: 20, y: 9 }]);
    expect(colours()).toEqual([1]);
    expect(get(activeTheme).id).toBe('cream');
  });
});

describe('a cable dressed over pegs', () => {
  const pegs = () => store.connections.value.map((c) => c.pegs);

  it('is saved that way, and comes off when a machine at its end moves', async () => {
    const chain = Array.from({ length: 12 }, () => add());
    chain.slice(1).forEach((m, i) => store.connectPorts({ moduleId: chain[i].id, portId: 'out' }, { moduleId: m.id, portId: 'in' }));
    store.arrangeRack();
    const dressed = pegs().findIndex(Boolean);
    expect(pegs().filter(Boolean).length).toBeGreaterThan(0);

    await saves.save('Long');
    const id = rackId.value;
    const before = structuredClone(pegs());
    newRack();
    await saves.load(id);
    expect(pegs()).toEqual(before);

    store.updateModulePosition(store.connections.value[dressed].to.moduleId, { x: 50, y: 50 });
    expect(pegs()[dressed]).toBeUndefined();
    expect(store.hasUnsavedChanges()).toBe(true);
  });
});

describe('modules that are gone', () => {
  const old: RackState = {
    id: 'old', name: 'Old', theme: 'ancient-forest',
    modules: ['keyboard', 'fake', 'keyboard', 'from-the-future'].map((type, i) => ({
      id: `m${i}`, type, position: { x: i * 3, y: 0 }, size: { w: 3, h: 4 }, parameters: {},
    })),
    connections: [{ id: 'c', from: { moduleId: 'm0', portId: 'out' }, to: { moduleId: 'm1', portId: 'in' } }],
  };

  it('opens the rest, names what is missing, and leaves the original save alone', async () => {
    stored.set('old', old);
    await saves.load('old');
    expect(modules.value.map((m) => m.id)).toEqual(['m1']);
    expect(notice.current?.text).toMatch(/“Old”.*: Keyboard, from-the-future\./);

    await saves.save('Old');
    expect(stored.get('old')).toBe(old);
    expect(stored.size).toBe(2);

    newRack();
    expect(notice.current).toBeNull();
  });
});

describe('an archived module in the middle of a chain', () => {
  const end = (moduleId: string, portId: string) => ({ moduleId, portId });
  const cable = (from: string, to: string, colour?: number) => ({
    id: `${from}>${to}`, colour,
    from: end(from, from.startsWith('f') ? 'audio_out' : 'out'),
    to: end(to, to.startsWith('f') ? 'audio_in' : 'in'),
  });
  const rack = (ids: string[], connections: RackState['connections']): RackState => ({
    version: 2, id: 'chain', name: 'Chain', theme: 'navy', connections,
    modules: ids.map((id, i) => ({
      id, type: id.startsWith('f') ? 'freeze' : id.startsWith('k') ? 'keyboard' : 'fake',
      position: { x: i, y: 0 }, size: { w: 2, h: 4 }, parameters: {},
    })),
  });
  const open = async (state: RackState) => {
    stored.set(state.id, state);
    await saves.load(state.id);
    return store.connections.value.map((c) => `${c.from.moduleId}.${c.from.portId}>${c.to.moduleId}.${c.to.portId}`).sort();
  };

  it('has its neighbours joined, so the chain still sounds, and is named as missing', async () => {
    expect(await open(rack(['a', 'f1', 'b'], [cable('a', 'f1', 2), cable('f1', 'b', 3)]))).toEqual(['a.out>b.in']);
    expect(store.connections.value[0].colour).toBe(2);
    expect(notice.current?.text).toMatch(/“Chain”.*: Freeze\./);
    expect(rackId.value).not.toBe('chain'); // the original keeps its Freeze
  });

  it('joins across several in a row, and every branch', async () => {
    expect(await open(rack(['a', 'z', 'f1', 'f2', 'b', 'c'], [
      cable('a', 'f1'), cable('z', 'f1'), cable('f1', 'f2'), cable('f2', 'b'), cable('f2', 'c'),
    ]))).toEqual(['a.out>b.in', 'a.out>c.in', 'z.out>b.in', 'z.out>c.in']);
  });

  it('joins nothing when it had one cable, looped back, or was never in the path', async () => {
    expect(await open(rack(['a', 'f1'], [cable('a', 'f1')]))).toEqual([]);
    expect(await open(rack(['a', 'f1'], [cable('a', 'f1'), cable('f1', 'a')]))).toEqual([]);
    expect(await open(rack(['f1', 'f2'], [cable('f1', 'f2'), cable('f2', 'f1')]))).toEqual([]);
    expect(await open(rack(['a', 'k', 'b'], [cable('a', 'k'), cable('k', 'b')]))).toEqual([]);
  });
});

describe('sharing', () => {
  it('copies a link', async () => {
    add();
    const copy = vi.fn(async (_text: string) => {});
    await shareRack('https://x/', copy);
    expect(copy.mock.calls[0][0]).toMatch(/^https:\/\/x\/#./);
    expect(notice.current).toEqual({ text: 'Link copied.' });
  });

  it('says so when copying fails, and hands over the link', async () => {
    add();
    await shareRack('https://x/', async () => { throw new Error('no clipboard'); });
    expect(notice.current?.text).toMatch(/couldn't copy/i);
    expect(notice.current?.link).toMatch(/^https:\/\/x\/#./);
    notice.dismiss();
    expect(notice.current).toBeNull();
  });
});
