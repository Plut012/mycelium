import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeEngine } from './fakes.js';

vi.mock('$lib/modules/registry.js', async () => (await import('./fakes.js')).fakeRegistry);
vi.stubGlobal('AudioContext', class { state = 'running'; });

const { drawers } = await import('$lib/rack/drawers.svelte.js');
const { history } = await import('$lib/rack/history.svelte.js');
const { canConnect, fits, fitsWithin, insertInto } = await import('$lib/rack/joining.js');
const { moving } = await import('$lib/rack/moving.svelte.js');
const { notice } = await import('$lib/rack/notice.svelte.js');
const { patching } = await import('$lib/rack/patching.svelte.js');
const { pressRackKey } = await import('$lib/rack/shortcuts.js');
const { view } = await import('$lib/rack/view.svelte.js');
const { addModule, clearRack, connectPorts, connections, modules, removeModule } = await import('$lib/store/rack.svelte.js');

const HIGH = 800;
const port = (moduleId: string, portId: string) => ({ moduleId, portId });
const add = (type: string, x: number, y = 0) => addModule(type, { x, y })!.id;
const wires = () => connections.value.map(({ from, to }) => `${name(from.moduleId)}.${from.portId}>${name(to.moduleId)}.${to.portId}`);
const engine = (id: string) => modules.value.find((m) => m.id === id)!.engine as FakeEngine;

let a: string;
let b: string;
let keys: string;
const name = (id: string) => ({ [a]: 'a', [b]: 'b', [keys]: 'keys' })[id] ?? 'new';

/** Every jack has a place: 100 pixels apart, each machine in a row of its own. */
const place = (id: string, row: number) => {
  const { inputs, outputs } = modules.value.find((m) => m.id === id)!.manifest;
  [...inputs, ...outputs].forEach((p, i) => patching.setPortPosition(port(id, p.id), { x: 100 * (i + 1), y: row * 200 }));
};
const jack = (id: string, portId: string) => patching.positionOf(port(id, portId))!;

beforeEach(() => {
  patching.cancel();
  patching.closeTray();
  drawers.close();
  clearRack('Wall');
  view.resize(1200, HIGH);
  view.reset();
  view.slide({ x: -view.x, y: -view.y });
  a = add('fake', 20);
  b = add('fake', 30);
  keys = add('keys', 40);
  [a, b, keys].forEach((id, i) => place(id, i));
});

const join = (from = port(a, 'out'), to = port(b, 'in')) => connectPorts(from, to).id;
/** Carry what's in the hand somewhere and let go. */
const dropAt = (x: number, y: number) => { patching.moveTo({ x, y }); patching.letGo(); };
const EMPTY = [700, 700] as const;

describe('what can be joined', () => {
  it('needs an output, an input of the same kind, on another machine, once', () => {
    expect(canConnect(port(a, 'out'), port(b, 'in'))).toBe(true);
    expect(canConnect(port(b, 'in'), port(a, 'out'))).toBe(false);
    expect(canConnect(port(a, 'out'), port(b, 'notes_in'))).toBe(false);
    expect(canConnect(port(a, 'out'), port(a, 'in'))).toBe(false);
    expect(canConnect(port(a, 'out'), port('gone', 'in'))).toBe(false);
    join();
    expect(canConnect(port(a, 'out'), port(b, 'in'))).toBe(false);
  });

  it('knows which machines fit a jack, in the order of the drawers', () => {
    expect(fits(port(a, 'out'))).toEqual(['fake', 'speaker']);
    expect(fits(port(a, 'notes_in'))).toEqual(['keys', 'fake']);
    expect(fits(port(keys, 'gate'))).toEqual(['wobble']);
    expect(fits(port('gone', 'out'))).toEqual([]);
  });

  it('wires a machine into a cable, or leaves everything as it was', () => {
    const cable = join();
    const c = add('fake', 50);
    expect(fitsWithin(cable)).toEqual(['fake']);
    expect(insertInto(cable, keys)).toBe(false);
    expect(insertInto(cable, a)).toBe(false);
    expect(insertInto('gone', c)).toBe(false);
    expect(wires()).toEqual(['a.out>b.in']);
    expect(insertInto(cable, c)).toBe(true);
    expect(wires()).toEqual(['a.out>new.in', 'new.out>b.in']);
  });
});

describe('a cable in the hand', () => {
  it('lights the jacks that would take it, and quiets the rest', () => {
    patching.takeFrom(port(a, 'out'));
    const answers = [port(b, 'in'), port(b, 'notes_in'), port(b, 'out'), port(keys, 'gate'), port(a, 'in'), port(a, 'out')];
    expect(answers.map(patching.answer)).toEqual(['ready', 'quiet', 'quiet', 'quiet', 'quiet', undefined]);
    patching.cancel();
    expect(patching.answer(port(b, 'in'))).toBeUndefined();
  });

  it('is caught by the nearest jack that fits, from either end', () => {
    patching.takeFrom(port(a, 'out'));
    patching.moveTo({ x: 120, y: 220 });
    expect(patching.caught).toEqual(port(b, 'in'));
    expect([patching.answer(port(b, 'in')), patching.saying]).toEqual(['caught', 'Fake in']);
    patching.letGo();
    expect(wires()).toEqual(['a.out>b.in']);

    patching.takeFrom(port(a, 'notes_in'));
    const { x, y } = jack(keys, 'notes_out');
    dropAt(x + 10, y - 10);
    expect(wires()[1]).toBe('keys.notes_out>a.notes_in');
    expect(patching.held).toBeNull();
  });

  it('goes to the likeliest jack of a machine it is let go over', () => {
    const { x, y } = modules.value.find((m) => m.id === b)!.position;
    patching.takeFrom(port(a, 'notes_out'));
    view.slide({ x: -x * 72 + 100, y: 0 });
    dropAt(150, y * 72 + 60);
    expect(wires()).toEqual(['a.notes_out>b.notes_in']);
  });

  it('reaches as far on the screen however far away the wall is', () => {
    for (let i = 0; i < 40; i++) view.wheel(1, { x: 0, y: 0 });
    patching.takeFrom(port(a, 'out'));
    const at = view.fromRack(jack(b, 'in'));
    patching.moveTo({ x: at.x - 25, y: at.y + 15 });
    expect(patching.caught).toEqual(port(b, 'in'));
  });

  it('pulls the newest cable out of an input, and starts a new one from an output', () => {
    const c = add('fake', 50);
    const first = join();
    const second = join(port(c, 'out'));
    patching.takeFrom(port(b, 'in'));
    expect(patching.held).toMatchObject({ id: second, from: port(c, 'out'), pulled: true });
    patching.cancel();
    patching.takeFrom(port(a, 'out'));
    expect(patching.held).toMatchObject({ pulled: false, from: port(a, 'out') });
    expect(patching.held!.id).not.toBe(first);
  });

  it('is silent while its plug is out, and sounds again if it goes back', () => {
    join();
    expect(engine(b).hears('out>in')).toBe(1);
    patching.takeFrom(port(b, 'in'));
    expect(engine(b).hears('out>in')).toBe(0);
    expect(connections.value).toHaveLength(1); // nothing has been decided yet
    patching.cancel();
    expect(engine(b).hears('out>in')).toBe(1);
    patching.takeFrom(port(b, 'in'));
    dropAt(jack(b, 'in').x, jack(b, 'in').y);
    expect(engine(b).hears('out>in')).toBe(1);
    expect(history.canUndo && wires()).toEqual(['a.out>b.in']);
  });

  it('moves to another jack as one step, and keeps its colour', () => {
    const c = add('fake', 50);
    place(c, 3);
    connectPorts(port(a, 'out'), port(b, 'in'), { colour: 3 });
    patching.takeFrom(port(b, 'in'));
    dropAt(jack(c, 'in').x, jack(c, 'in').y);
    expect(wires()).toEqual(['a.out>new.in']);
    expect(connections.value[0].colour).toBe(3);
    history.undo();
    expect(wires()).toEqual(['a.out>b.in']);
  });

  it('comes unplugged over bare wall or the drawers, and never offers machines', () => {
    for (const at of [EMPTY, [300, HIGH + 20] as const]) {
      const id = join();
      patching.takeFrom(port(b, 'in'));
      patching.moveTo({ x: at[0], y: at[1] });
      expect(patching.saying).toBe('Unplug');
      patching.letGo();
      expect([connections.value.length, patching.tray]).toEqual([0, null]);
      expect(patching.falling).toHaveLength(1);
      notice.act(); // it offers Undo
      expect(connections.value[0].id).toBe(id);
      patching.unplug(id);
      patching.falling.forEach((c) => patching.landed(c.id));
    }
  });

  it('can be taken by either end or by its slack, which falls back unless it is put away', () => {
    const id = join();
    patching.takeCable(id, jack(a, 'out'));
    expect(patching.held).toMatchObject({ to: port(b, 'in') });
    expect(patching.held).not.toHaveProperty('from');
    patching.cancel();
    const middle = { x: (jack(a, 'out').x + jack(b, 'in').x) / 2, y: 100 + 68 };
    patching.takeCable(id, middle);
    expect(patching.held).toMatchObject({ from: port(a, 'out'), to: port(b, 'in') });
    expect(engine(b).hears('out>in')).toBe(1); // both plugs are still in
    dropAt(...EMPTY);
    expect(wires()).toEqual(['a.out>b.in']);
    patching.takeCable(id, middle);
    dropAt(300, HIGH + 5);
    expect(connections.value).toHaveLength(0);
  });

  it('lets notes go when a note cable is pulled', () => {
    join(port(keys, 'notes_out'), port(b, 'notes_in'));
    patching.takeFrom(port(b, 'notes_in'));
    expect(engine(b).released).toEqual(['notes_in']);
  });

  it('is forgotten if its machine goes', () => {
    patching.takeFrom(port(a, 'out'));
    removeModule(a);
    expect(patching.held).toBeNull();
    patching.letGo();
    expect(patching.tray).toBeNull();
  });
});

describe('from one click to the next', () => {
  it('joins two jacks, whichever comes first', () => {
    patching.clickJack(port(a, 'out'));
    patching.clickJack(port(b, 'in'));
    patching.clickJack(port(a, 'notes_in'));
    patching.clickJack(port(keys, 'notes_out'));
    expect(wires()).toEqual(['a.out>b.in', 'keys.notes_out>a.notes_in']);
  });

  it('keeps hold of the cable at a jack that refuses it, and lets go at its own', () => {
    patching.clickJack(port(a, 'out'));
    patching.clickJack(port(b, 'notes_in'));
    expect(patching.held?.from).toEqual(port(a, 'out'));
    patching.clickJack(port(a, 'out'));
    expect(patching.held).toBeNull();
    expect(connections.value).toHaveLength(0);
  });

  it('moves a cable, or unplugs it with Delete', () => {
    const c = add('fake', 50);
    join();
    patching.clickJack(port(b, 'in'));
    patching.clickJack(port(c, 'in'));
    expect(wires()).toEqual(['a.out>new.in']);
    patching.clickJack(port(c, 'in'));
    press('Delete');
    expect(connections.value).toHaveLength(0);
  });
});

describe('the tray of what fits', () => {
  it('opens where a new cable is let go, and plugs in what is chosen, as one step', () => {
    patching.takeFrom(port(a, 'out'));
    dropAt(...EMPTY);
    expect(patching.tray).toMatchObject({ types: ['fake', 'speaker'], at: { x: 700, y: 700 } });
    const id = patching.choose('speaker')!;
    expect(wires()).toEqual(['a.out>new.in']);
    const { position } = modules.value.find((m) => m.id === id)!;
    expect(Math.hypot((position.x + 0.7) * 72 - 700, (position.y + 3.5) * 72 - 700)).toBeLessThan(60); // its jack by the plug
    history.undo();
    expect([modules.value.length, connections.value.length]).toEqual([3, 0]);
  });

  it('feeds a jack from its output when the cable came from an input', () => {
    patching.takeFrom(port(a, 'notes_in'));
    dropAt(...EMPTY);
    patching.choose('keys');
    expect(wires()).toEqual(['new.notes_out>a.notes_in']);
  });

  it('offers what goes in the middle of a cable', () => {
    patching.offer({ cable: join() });
    patching.choose('fake');
    expect(wires()).toEqual(['a.out>new.in', 'new.out>b.in']);
  });

  it('lets the cable fall when it is closed', () => {
    patching.takeFrom(port(a, 'out'));
    dropAt(...EMPTY);
    patching.closeTray();
    expect([patching.tray, patching.falling.length, modules.value.length]).toEqual([null, 1, 3]);
    expect(patching.choose('fake')).toBeNull();
  });
});

describe('cables that fall', () => {
  it('are those that came off, whatever took them, but not the ones that moved', () => {
    const id = join();
    join(port(b, 'out'), port(a, 'in'));
    removeModule(b);
    expect(patching.falling).toHaveLength(2);
    history.undo();
    patching.falling.forEach((c) => patching.landed(c.id));
    insertInto(id, add('fake', 50));
    expect(patching.falling).toHaveLength(0);
  });
});

const press = (key: string, more = {}, focus = {}) =>
  pressRackKey({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, defaultPrevented: false, ...more }, focus);

describe('keys', () => {
  it.each(['Delete', 'Backspace'])('%s takes away the cable or machine in focus', (key) => {
    expect(press(key)).toBe(false);
    const cable = join();
    expect(press(key, {}, { cable })).toBe(true);
    expect(connections.value).toHaveLength(0);
    expect(press(key, {}, { machine: b })).toBe(true);
    expect(modules.value).toHaveLength(2);
  });

  it('never acts on a key that could be played, or while typing', () => {
    const cable = join();
    const before = JSON.stringify(wires());
    for (const key of [...'abcdefghijklmnopqrstuvwxyz1234567890-=[];\',./zyZY', 'Tab', 'Shift']) {
      for (const focus of [{}, { machine: a }, { cable }]) expect(press(key, {}, focus), key).toBe(false);
    }
    expect(press('Delete', {}, { own: true, cable })).toBe(false);
    expect(press('Delete', { defaultPrevented: true }, { cable })).toBe(false);
    expect(press('z', { ctrlKey: true }, { own: true })).toBe(false);
    expect(press('a', { ctrlKey: true })).toBe(false);
    expect(JSON.stringify(wires())).toBe(before);
  });

  it('undo and redo, with Ctrl or Cmd, but not with something in the hand', () => {
    join();
    for (const held of [{ ctrlKey: true }, { metaKey: true }]) {
      expect(press('z', held)).toBe(true);
      expect(wires()).toEqual([]);
      expect(press('Z', { ...held, shiftKey: true })).toBe(true);
      expect(wires()).toEqual(['a.out>b.in']);
    }
    patching.takeFrom(port(b, 'in'));
    expect(press('z', { ctrlKey: true })).toBe(true);
    expect([wires().length, patching.held !== null]).toEqual([1, true]);
  });

  it('Escape lets go of one thing at a time', () => {
    drawers.toggle('play');
    moving.take('fake', { x: 0, y: 0 }, { x: 0, y: 0 });
    expect(press('Escape')).toBe(true);
    expect([moving.current, drawers.open]).toEqual([null, 'play']);
    expect(press('Escape')).toBe(true);
    expect(drawers.open).toBeNull();
    patching.takeFrom(port(a, 'out'));
    dropAt(...EMPTY);
    expect(press('Escape')).toBe(true);
    expect(patching.tray).toBeNull();
    expect(press('Escape')).toBe(false);
  });

  it('arrows move the machine in focus, and Enter on a cable shows what goes in it', () => {
    expect(press('ArrowLeft', {}, { machine: a })).toBe(true);
    expect(modules.value[0].position).toEqual({ x: 19, y: 0 });
    expect(press('ArrowLeft')).toBe(false);
    expect(press('Enter', {}, { cable: join() })).toBe(true);
    expect(patching.tray?.types).toEqual(['fake']);
  });
});
