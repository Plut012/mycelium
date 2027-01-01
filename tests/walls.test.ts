import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import type { RackState } from '$lib/engine/Rack.js';
import { isFree } from '$lib/rack/grid.js';
import type { Starter } from '$lib/starters/types.js';
import { broken, drafts, last, stored } from './fakes.js';

vi.mock('$lib/modules/registry.js', async () => (await import('./fakes.js')).fakeRegistry);
vi.mock('$lib/rack/storage.js', async () => (await import('./fakes.js')).fakeStorage);
vi.stubGlobal('AudioContext', class { state = 'running'; resume() {} });

const starter: Starter = {
  id: 'pair', name: 'Pair', description: '',
  modules: [{ type: 'fake', key: 'a' }, { type: 'fake', key: 'b', params: { level: 0.2 } }],
  connections: [{ from: { key: 'a', port: 'out' }, to: { key: 'b', port: 'in' } }],
};

/** A page of the app, with a memory of its own. They share the storage, as tabs do. */
async function openPage(hash = '', wall = last.wall) {
  vi.resetModules();
  last.wall = wall;
  const page = {
    store: await import('$lib/store/rack.svelte.js'),
    ...(await import('$lib/rack/walls.svelte.js')),
    ...(await import('$lib/rack/notice.svelte.js')),
    ...(await import('$lib/rack/sharing.js')),
    ...(await import('$lib/rack/view.svelte.js')),
    ...(await import('$lib/store/theme.js')),
  };
  await page.walls.start(hash);
  return page;
}
type Page = Awaited<ReturnType<typeof openPage>>;

const settled = () => vi.advanceTimersByTimeAsync(3000);
const add = (page: Page, x = 0) => page.store.addModule('fake', { x, y: 0 })!;
const level = (page: Page, i = 0) => page.store.modules.value[i].engine.getParameter('level');
const turn = (page: Page, value: number, i = 0) => page.store.modules.value[i].engine.setParameter('level', value);
const count = (page: Page) => page.store.modules.value.length;
const names = () => [...stored.values()].map((w) => w.name).sort();

let page: Page;
let store: Page['store'];
let walls: Page['walls'];
let notice: Page['notice'];

beforeEach(async () => {
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  stored.clear();
  drafts.clear();
  Object.assign(broken, { walls: false, drafts: false });
  page = await openPage('', null);
  ({ store, walls, notice } = page);
});

describe('a wall keeps itself', () => {
  it('and comes back as it was', async () => {
    const a = add(page);
    add(page, 5);
    store.connectPorts({ moduleId: a.id, portId: 'out' }, { moduleId: store.modules.value[1].id, portId: 'in' }, { colour: 2 });
    turn(page, 0.9);
    walls.rename('  Dusk ');
    store.setRackTheme('cream');
    await settled();
    const before = JSON.stringify(store.patchNow());
    const again = await openPage();
    expect(JSON.stringify(again.store.patchNow())).toBe(before);
    expect([again.store.rackName.value, get(again.activeTheme).id]).toEqual(['Dusk', 'cream']);
    expect(stored.size).toBe(1);
  });

  it('once the hands are still, or now and then if they never are', async () => {
    add(page);
    await settled();
    const writes = vi.spyOn(stored, 'set');
    for (let i = 0; i < 20; i++) { turn(page, i / 20); await vi.advanceTimersByTimeAsync(50); }
    expect(writes).not.toHaveBeenCalled();
    await settled();
    expect(writes).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 80; i++) { turn(page, i / 80); await vi.advanceTimersByTimeAsync(50); }
    expect(writes.mock.calls.length).toBeGreaterThan(1);
    expect(writes.mock.calls.length).toBeLessThan(5);
  });

  it('even if the page closes the moment after a change', async () => {
    add(page);
    await settled();
    turn(page, 0.77);
    broken.walls = true; // the page is gone before the database answers
    walls.flush();
    await settled();
    expect(drafts.size).toBe(1);
    broken.walls = false;
    const again = await openPage();
    expect(level(again)).toBe(0.77);
    expect([drafts.size, names()]).toEqual([0, ['Wall']]);
  });

  it('but not while it is empty and nobody has named it', async () => {
    store.setRackTheme('cream');
    await settled();
    expect(stored.size).toBe(0);
    walls.rename('Plans');
    await settled();
    expect(names()).toEqual(['Plans']);
  });
});

describe('another wall', () => {
  it('leaves the last one where it was', async () => {
    add(page);
    turn(page, 0.9);
    await walls.startNew(); // at once, before it has had time to save
    expect([count(page), store.rackName.value]).toEqual([0, 'Wall 2']);
    add(page); add(page, 5);
    await settled();
    expect(walls.list.map((w) => w.name)).toEqual(['Wall 2', 'Wall']);
    await walls.open(walls.list[1].id);
    expect([count(page), level(page)]).toEqual([1, 0.9]);
    await walls.open(walls.list[0].id);
    expect(count(page)).toBe(2);
  });

  it('is an empty one when nothing was open', async () => {
    add(page);
    await settled();
    await walls.startNew();
    const again = await openPage();
    expect([count(again), again.walls.list.length]).toEqual([0, 1]);
  });

  it('forgets one that was emptied, and a starter nobody changed', async () => {
    store.removeModule(add(page).id);
    await settled();
    expect(stored.size).toBe(1);
    await walls.openStarter(starter);
    await settled();
    expect(names()).toEqual(['Pair']);
    const again = await openPage();
    expect(count(again)).toBe(2);
    await again.walls.startNew();
    expect(names()).toEqual([]);
    await again.walls.openStarter(starter);
    turn(again, 0.9);
    await again.walls.startNew();
    await again.walls.openStarter(starter);
    await settled();
    expect(names()).toEqual(['Pair', 'Pair 2']);
  });

  it('opens once on a double click', async () => {
    await Promise.all([walls.openStarter(starter), walls.openStarter(starter)]);
    await settled();
    expect(stored.size).toBe(1);
  });

  it('can be thrown away, and brought back', async () => {
    add(page);
    await settled();
    await walls.startNew();
    const [{ id }] = walls.list;
    await walls.remove(id);
    expect([stored.size, walls.list.length]).toEqual([0, 0]);
    notice.act();
    await settled();
    expect([stored.has(id), walls.list.length]).toEqual([true, 1]);
    await walls.open('gone');
    expect(notice.current?.text).toMatch(/couldn't open/i);
  });
});

describe('a link', () => {
  const link = async (from: Page) => {
    const copy = vi.fn(async (_: string) => {});
    await from.shareRack('', copy);
    return copy.mock.calls[0][0];
  };

  it('opens as a wall of its own, and leaves the one you had', async () => {
    add(page);
    turn(page, 0.1);
    const hash = await link(page);
    turn(page, 0.8);
    await settled();
    const had = walls.current;
    const again = await openPage(hash);
    expect([level(again), again.store.rackName.value]).toEqual([0.1, 'Wall 2']);
    turn(again, 0.3);
    await settled();
    expect(stored.get(had)?.modules[0].parameters.level).toBe(0.8);
    expect(names()).toEqual(['Wall', 'Wall 2']);
    await again.walls.openLink(hash); // pasted into the same page
    await settled();
    expect(names()).toEqual(['Wall', 'Wall 2', 'Wall 3']);
  });

  it('that is broken says so, and opens what you had', async () => {
    add(page);
    await settled();
    const again = await openPage('#nonsense');
    expect(count(again)).toBe(1);
    expect(again.notice.current?.text).toMatch(/link/);
  });
});

describe('two tabs', () => {
  it('on one wall never overwrite each other', async () => {
    add(page);
    await settled();
    const other = await openPage();
    turn(page, 0.1);
    await settled();
    turn(other, 0.9);
    await settled();
    expect(names()).toEqual(['Wall', 'Wall 2']);
    expect([...stored.values()].map((w) => w.modules[0].parameters.level).sort()).toEqual([0.1, 0.9]);
    expect(other.notice.current?.text).toMatch(/another tab/);
    expect(other.store.rackName.value).toBe('Wall 2');
    turn(page, 0.2);
    turn(other, 0.8);
    await settled();
    expect([...stored.values()].map((w) => w.modules[0].parameters.level).sort()).toEqual([0.2, 0.8]);
  });

  it('keep both when one closed with a change the other overtook', async () => {
    add(page);
    await settled();
    const other = await openPage();
    turn(other, 0.9);
    broken.walls = true;
    other.walls.flush();
    await settled();
    broken.walls = false;
    turn(page, 0.1);
    await settled();
    await openPage();
    expect([...stored.values()].map((w) => w.modules[0].parameters.level).sort()).toEqual([0.1, 0.9]);
  });
});

describe('with nowhere to store it', () => {
  it('a draft carries the wall, and it is stored once there is room', async () => {
    broken.walls = true;
    add(page);
    turn(page, 0.6);
    await settled();
    expect([notice.current, walls.atRisk]).toEqual([null, false]);
    const again = await openPage();
    expect(again.walls.list).toHaveLength(1);
    last.wall = [...drafts.values()][0].state.id;
    const third = await openPage();
    expect(level(third)).toBe(0.6);
    await third.walls.startNew();
    add(third); add(third, 5);
    await settled();
    expect(third.walls.list).toHaveLength(1); // the other one; this is still a draft
    await third.walls.open(third.walls.list[0].id);
    expect([count(third), third.walls.list.length]).toEqual([1, 1]);
    broken.walls = false;
    await openPage();
    expect([...stored.values()].map((w) => w.modules.length).sort()).toEqual([1, 2]);
  });

  it('says so if there is no room at all, and keeps the wall open', async () => {
    Object.assign(broken, { walls: true, drafts: true });
    add(page);
    await settled();
    expect(notice.current?.text).toMatch(/can't be saved/);
    expect(walls.atRisk).toBe(true);
    await walls.startNew();
    expect(count(page)).toBe(1);
    broken.walls = false;
    turn(page, 0.4);
    await settled();
    expect([notice.current, stored.size, walls.atRisk]).toEqual([null, 1, false]);
  });
});

describe('walls from before', () => {
  const box = (i: number, type = 'fake', w = 1) => ({ id: `m${i}`, type, position: { x: i, y: 0 }, size: { w, h: 1 }, parameters: {} });
  const before: RackState = {
    version: 2, id: 'before', name: 'Before', theme: 'tiffany-peacock', modules: [box(0), box(1), box(2)], connections: [],
  };

  it('are all there, whether or not they have a date', async () => {
    stored.set('before', before);
    stored.set('dated', { ...before, id: 'dated', name: 'Dated', savedAt: 5 });
    const again = await openPage();
    expect(again.walls.list.map((w) => [w.name, w.savedAt])).toEqual([['Dated', 5], ['Before', 0]]);
  });

  it('are tidied as they open, on the default board, and change only when someone does', async () => {
    stored.set('before', before);
    await walls.open('before');
    expect(store.modules.value.map((m) => m.position.x)).toEqual([0, 4, 8]);
    expect(get(page.activeTheme).id).toBe('navy');
    await settled();
    expect(stored.get('before')).toBe(before);
    turn(page, 0.9);
    await settled();
    expect([stored.size, stored.get('before')!.version]).toEqual([1, 4]);
  });

  it('open without the machines that are gone, and leave the original alone', async () => {
    const old = { ...before, id: 'old', name: 'Old', modules: [box(0, 'keyboard'), box(1), box(2, 'keyboard'), box(3, 'from-the-future')],
      connections: [{ id: 'c', from: { moduleId: 'm0', portId: 'out' }, to: { moduleId: 'm1', portId: 'in' } }] };
    stored.set('old', old);
    await walls.refresh();
    await walls.open('old');
    expect(store.modules.value.map((m) => m.id)).toEqual(['m1']);
    expect(notice.current?.text).toMatch(/“Old”.*: Keyboard, from-the-future\./);
    await settled();
    expect(stored.size).toBe(1);
    turn(page, 0.9);
    await settled();
    expect(stored.get('old')).toBe(old);
    expect(names()).toEqual(['Old', 'Old 2']);
  });
});

describe('starters', () => {
  it('open arranged, connected and in view', async () => {
    page.view.resize(276, 900);
    await walls.openStarter(starter);
    expect(store.modules.value.map((m) => m.position)).toEqual([{ x: 0, y: 0 }, { x: 4, y: 0 }]);
    expect([level(page), level(page, 1)]).toEqual([0.5, 0.2]);
    expect(store.connections.value).toHaveLength(1);
    expect(page.view.zoom).toBeCloseTo(276 / (7 * 72 + 48));
    await walls.startNew();
    expect(page.view.zoom).toBe(1);
  });
});

describe('machines that have grown since they were saved', () => {
  const box = (id: string, x: number, w: number) => ({ id, type: 'fake', position: { x, y: 0 }, size: { w, h: 4 }, parameters: {} });
  const open = async (modules: RackState['modules']) => {
    const pegs = [{ x: 1, y: 6 }];
    const cable = (from: string, to: string) => ({ id: from + to, from: { moduleId: from, portId: 'out' }, to: { moduleId: to, portId: 'in' }, pegs });
    stored.set('w', { version: 4, id: 'w', name: 'Was smaller', theme: 'navy', modules, connections: [cable('a', 'b'), cable('b', 'c')] });
    await walls.open('w');
    return Object.fromEntries(store.modules.value.map((m) => [m.id, m.position]));
  };
  const overlap = () => store.modules.value.some((m, i, all) => !isFree(m.position, m.size, all.filter((_, j) => j !== i)));

  it('step aside for what is there, and only those', async () => {
    const places = await open([box('a', 0, 3), box('b', 3, 2), box('c', 5, 3)]); // b is 3 wide now
    expect(overlap()).toBe(false);
    expect([places.a, places.c]).toEqual([{ x: 0, y: 0 }, { x: 5, y: 0 }]);
    expect(places.b).not.toEqual({ x: 3, y: 0 });
    expect(store.connections.value.map((c) => c.pegs)).toEqual([undefined, undefined]);
  });
  it('stay where they have room', async () => {
    expect(await open([box('a', 0, 3), box('b', 4, 2), box('c', 9, 3)])).toEqual({ a: { x: 0, y: 0 }, b: { x: 4, y: 0 }, c: { x: 9, y: 0 } });
    expect(store.connections.value.every((c) => c.pegs)).toBe(true);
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
    await walls.open(state.id);
    return store.connections.value.map((c) => `${c.from.moduleId}.${c.from.portId}>${c.to.moduleId}.${c.to.portId}`).sort();
  };

  it('has its neighbours joined, so the chain still sounds, and is named as missing', async () => {
    expect(await open(rack(['a', 'f1', 'b'], [cable('a', 'f1', 2), cable('f1', 'b', 3)]))).toEqual(['a.out>b.in']);
    expect(store.connections.value[0].colour).toBe(2);
    expect(notice.current?.text).toMatch(/“Chain”.*: Freeze\./);
    store.renameRack('Mine');
    await settled();
    expect(stored.get('chain')!.modules).toHaveLength(3); // the original keeps its Freeze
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
    store.addModule('fake', { x: 0, y: 0 });
    const copy = vi.fn(async (_text: string) => {});
    await page.shareRack('https://x/', copy);
    expect(copy.mock.calls[0][0]).toMatch(/^https:\/\/x\/#./);
    expect(notice.current).toEqual({ text: 'Link copied.' });
  });

  it('says so when copying fails, and hands over the link', async () => {
    store.addModule('fake', { x: 0, y: 0 });
    await page.shareRack('https://x/', async () => { throw new Error('no clipboard'); });
    expect(notice.current?.text).toMatch(/couldn't copy/i);
    expect(notice.current?.link).toMatch(/^https:\/\/x\/#./);
    notice.dismiss();
    expect(notice.current).toBeNull();
  });
});
