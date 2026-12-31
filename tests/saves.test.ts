import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RackState } from '$lib/engine/Rack.js';
import { stored } from './fakes.js';

vi.mock('$lib/modules/registry.js', async () => (await import('./fakes.js')).fakeRegistry);
vi.mock('$lib/rack/storage.js', async () => (await import('./fakes.js')).fakeStorage);
vi.stubGlobal('AudioContext', class { state = 'running'; });

const { saves } = await import('$lib/rack/saves.svelte.js');
const { sharing } = await import('$lib/rack/sharing.svelte.js');
const store = await import('$lib/store/rack.svelte.js');
const { addModule, modules, newRack, rackId, rackName } = store;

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

    newRack('Fresh');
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
    expect(modules.value[0].position).toEqual({ x: 1, y: 2 });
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
    saves.startNew();
    expect(saves.view).toBeNull();

    add();
    saves.startNew();
    expect(saves.view).toBe('new');
    expect(modules.value).toHaveLength(1);

    await saves.save('Kept');
    const kept = rackId.value;
    saves.startNew();
    expect(saves.view).toBeNull();
    expect(modules.value).toHaveLength(0);
    expect(rackId.value).not.toBe(kept);

    await saves.load(kept);
    modules.value[0].engine.setParameter('level', 0.8);
    saves.startNew();
    expect(saves.view).toBe('new');
    saves.confirmNew();
    expect(modules.value).toHaveLength(0);
  });
});

describe('sharing', () => {
  it('copies a link', async () => {
    add();
    const copy = vi.fn(async (_text: string) => {});
    await sharing.share('https://x/', copy);
    expect(copy.mock.calls[0][0]).toMatch(/^https:\/\/x\/#./);
    expect(sharing.message).toEqual({ text: 'Link copied.' });
  });

  it('says so when copying fails, and hands over the link', async () => {
    add();
    await sharing.share('https://x/', async () => { throw new Error('no clipboard'); });
    expect(sharing.message?.text).toMatch(/couldn't copy/i);
    expect(sharing.message?.link).toMatch(/^https:\/\/x\/#./);
    sharing.dismiss();
    expect(sharing.message).toBeNull();
  });
});
