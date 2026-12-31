import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeEngine } from './fakes.js';

vi.mock('$lib/modules/registry.js', async () => (await import('./fakes.js')).fakeRegistry);
vi.mock('$lib/rack/storage.js', async () => (await import('./fakes.js')).fakeStorage);
vi.stubGlobal('AudioContext', class { state = 'running'; });

const { patching } = await import('$lib/rack/patching.svelte.js');
const { pressRackKey } = await import('$lib/rack/shortcuts.js');
const { addModule, connections, loadRack, newRack, removeModule, saveRack, rackId } =
  await import('$lib/store/rack.svelte.js');

const add = () => addModule('fake', { x: 0, y: 0 })!.id;
const port = (moduleId: string, portId: string) => ({ moduleId, portId });

let a: string;
let b: string;
beforeEach(() => {
  newRack();
  patching.cancel();
  patching.select(null);
  a = add();
  b = add();
});

function join(): string {
  patching.pressPort(port(a, 'out'));
  patching.pressPort(port(b, 'in'));
  return connections.value.at(-1)!.id;
}

describe('patching', () => {
  it('joins an output to an input, whichever is pressed first', () => {
    join();
    patching.pressPort(port(a, 'in'));
    patching.pressPort(port(b, 'out'));
    expect(connections.value.map(({ from, to }) => [from, to])).toEqual([
      [port(a, 'out'), port(b, 'in')],
      [port(b, 'out'), port(a, 'in')],
    ]);
    expect(patching.pending).toBeNull();
  });

  it('drops the cable when the same port is pressed again', () => {
    patching.pressPort(port(a, 'out'));
    patching.pressPort(port(a, 'out'));
    expect(patching.pending).toBeNull();
  });

  it('switches to a port that cannot finish the cable', () => {
    patching.pressPort(port(a, 'out'));
    patching.pressPort(port(b, 'out'));
    expect(patching.pending).toEqual(port(b, 'out'));
    patching.pressPort(port(b, 'in'));
    expect(patching.pending).toEqual(port(b, 'in'));
    expect(connections.value).toHaveLength(0);
  });

  it('ignores ports that do not exist', () => {
    patching.pressPort(port(a, 'nope'));
    patching.pressPort(port('nope', 'out'));
    expect(patching.pending).toBeNull();
  });

  it('forgets a waiting port when its module goes, even if a save brings the id back', async () => {
    patching.pressPort(port(a, 'out'));
    await saveRack('Saved');
    await loadRack(rackId.value);
    expect(patching.pending).toBeNull();

    patching.pressPort(port(a, 'out'));
    removeModule(a);
    expect(patching.pending).toBeNull();
  });

  it('unplugs only the selected cable', () => {
    const first = join();
    patching.pressPort(port(b, 'out'));
    patching.pressPort(port(a, 'in'));
    patching.select(first);
    patching.removeSelected();
    expect(connections.value.map((c) => c.from)).toEqual([port(b, 'out')]);
    expect(patching.selected).toBeNull();
    patching.removeSelected();
    expect(connections.value).toHaveLength(1);
  });

  it('has a waiting port or a selected cable, never both', () => {
    const id = join();
    patching.select(id);
    patching.pressPort(port(a, 'in'));
    expect(patching.selected).toBeNull();
    patching.select(id);
    expect(patching.pending).toBeNull();
  });

  it('deselects a cable that went with its module', () => {
    patching.select(join());
    removeModule(b);
    expect(patching.selected).toBeNull();
  });

  it('knows where a cable runs once both ends are placed', () => {
    join();
    const [connection] = connections.value;
    patching.setPortPosition(port(a, 'out'), { x: 10, y: 20 });
    expect(patching.ends(connection)).toBeNull();
    patching.setPortPosition(port(b, 'in'), { x: 30, y: 40 });
    patching.setPortPosition(port(b, 'in'), { x: 50, y: 60 });
    expect(patching.ends(connection)).toEqual({ from: { x: 10, y: 20 }, to: { x: 50, y: 60 } });
  });

  it('tells a module to let go of its notes when a note cable is pulled', () => {
    patching.pressPort(port(a, 'notes_out'));
    patching.pressPort(port(b, 'notes_in'));
    const to = addModule('fake', { x: 0, y: 0 })!;
    patching.pressPort(port(a, 'notes_out'));
    patching.pressPort(port(to.id, 'notes_in'));
    patching.select(connections.value[1].id);
    patching.removeSelected();
    expect((to.engine as FakeEngine).released).toEqual(['notes_in']);
  });
});

describe('rack keys', () => {
  const press = (key: string, more = {}, typing = false) =>
    pressRackKey(
      { key, ctrlKey: false, metaKey: false, altKey: false, defaultPrevented: false, ...more },
      typing,
    );

  it.each(['Delete', 'Backspace'])('%s unplugs the selected cable', (key) => {
    expect(press(key)).toBe(false);
    patching.select(join());
    expect(press(key)).toBe(true);
    expect(connections.value).toHaveLength(0);
  });

  it('leaves the cable alone while typing, on shortcuts and on played notes', () => {
    patching.select(join());
    expect(press('Backspace', {}, true)).toBe(false);
    expect(press('Backspace', { metaKey: true })).toBe(false);
    expect(press('Delete', { defaultPrevented: true })).toBe(false);
    for (const key of ['a', "'", '/', '=', '1', ' ', 'Enter']) expect(press(key)).toBe(false);
    expect(connections.value).toHaveLength(1);
    expect(patching.selected).not.toBeNull();
  });

  it('Escape drops a waiting cable and deselects', () => {
    patching.pressPort(port(a, 'out'));
    expect(press('Escape')).toBe(true);
    expect(patching.pending).toBeNull();
    patching.select(join());
    expect(press('Escape')).toBe(true);
    expect(patching.selected).toBeNull();
    expect(press('Escape')).toBe(false);
  });
});
