import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeEngine } from './fakes.js';

vi.mock('$lib/modules/registry.js', async () => (await import('./fakes.js')).fakeRegistry);
vi.stubGlobal('AudioContext', class { state = 'running'; });

const { history } = await import('$lib/rack/history.svelte.js');
const { canConnect, insertInto } = await import('$lib/rack/joining.js');
const { notice } = await import('$lib/rack/notice.svelte.js');
const {
  addModule, arrangeRack, clearRack, connectPorts, connections, disconnectPorts, modules, patchNow, removeModule, updateModulePosition,
} = await import('$lib/store/rack.svelte.js');

const add = (x = 0, y = 0, type = 'fake') => addModule(type, { x, y })!;
const engine = (id: string) => modules.value.find((m) => m.id === id)!.engine as FakeEngine;
const out = (id: string) => ({ moduleId: id, portId: 'out' });
const into = (id: string) => ({ moduleId: id, portId: 'in' });
const text = () => JSON.stringify(patchNow());
/** A hand turns a control through some values. */
function turn(id: string, name: string, ...values: number[]) {
  history.hold(1);
  for (const v of values) engine(id).setParameter(name, v);
  history.release(1);
}

beforeEach(() => {
  vi.useFakeTimers();
  clearRack('Wall');
});

describe('undo', () => {
  it('brings a machine back with its settings, place, cables, colours and pegs', () => {
    const ids = Array.from({ length: 14 }, () => add().id);
    ids.slice(1).forEach((id, i) => connectPorts(out(ids[i]), into(id), { colour: i % 3 }));
    arrangeRack();
    const pegged = connections.value.find((c) => c.pegs)!;
    turn(pegged.to.moduleId, 'level', 0.7, 0.9);
    const before = text();
    removeModule(pegged.to.moduleId);
    expect(text()).not.toBe(before);
    history.undo();
    expect(text()).toBe(before);
    history.redo();
    expect(modules.value).toHaveLength(13);
  });

  it('touches nothing that did not change', () => {
    const [a, b, c] = [add(0).id, add(4).id, add(8).id];
    connectPorts(out(a), into(b));
    connectPorts(out(b), into(c));
    const [ea, eb] = [engine(a), engine(b)];
    removeModule(c);
    updateModulePosition(a, { x: 0, y: 9 });
    turn(b, 'level', 0.1);
    for (const e of [ea, eb]) e.log.length = 0;
    history.undo();
    expect([ea.log, eb.log]).toEqual([[], ['level']]);
    history.undo();
    history.undo();
    expect([ea.log, eb.log]).toEqual([[], ['level', 'plug out>in']]);
    expect([engine(a), engine(b)]).toEqual([ea, eb]);
    expect(engine(c).hears('out>in')).toBe(1);
  });

  it('counts one turn as one step, however many values it went through', () => {
    const { id } = add();
    turn(id, 'level', 0.6, 0.7, 0.8);
    turn(id, 'level', 0.9);
    history.undo();
    expect(engine(id).getParameter('level')).toBe(0.8);
    history.undo();
    expect(engine(id).getParameter('level')).toBe(0.5);
    history.undo();
    expect(modules.value).toHaveLength(0);
    history.redo(); history.redo(); history.redo();
    expect(engine(id).getParameter('level')).toBe(0.9);
    expect(history.canRedo).toBe(false);
  });

  it('counts a control turned by keys as one step until it rests, or another is turned', async () => {
    const { id } = add();
    for (const v of [0.55, 0.6]) { engine(id).setParameter('level', v); await Promise.resolve(); vi.advanceTimersByTime(200); }
    engine(id).setParameter('tone', 0.3);
    vi.advanceTimersByTime(1000);
    await Promise.resolve();
    engine(id).setParameter('tone', 0.4);
    const values = () => [engine(id).getParameter('level'), engine(id).getParameter('tone')];
    history.undo();
    expect(values()).toEqual([0.6, 0.3]);
    history.undo();
    expect(values()).toEqual([0.6, 0]);
    history.undo();
    expect(values()).toEqual([0.5, 0]);
  });

  it('counts two values set by one press as one step', () => {
    const { id } = add();
    engine(id).setParameter('level', 0.1);
    engine(id).setParameter('tone', 0.2);
    history.undo();
    expect(engine(id).getParameters()).toEqual({ level: 0.5, tone: 0 });
  });

  it('keeps a turn apart from what comes after it', () => {
    const { id } = add();
    engine(id).setParameter('level', 0.1);
    add(5);
    history.undo();
    expect([modules.value.length, engine(id).getParameter('level')]).toEqual([1, 0.1]);
    history.undo();
    expect(engine(id).getParameter('level')).toBe(0.5);
  });

  it('is not a step when nothing came of it', () => {
    const { id } = add();
    turn(id, 'level', 0.9, 0.5);
    updateModulePosition(id, { x: 0, y: 0 });
    history.undo();
    expect(modules.value).toHaveLength(0);
    expect(history.canUndo).toBe(false);
    history.undo();
    add();
    expect(history.canRedo).toBe(false);
  });

  it('lets notes go when it takes away the cable they came by', () => {
    const [a, b] = [add(0).id, add(4).id];
    connectPorts({ moduleId: a, portId: 'notes_out' }, { moduleId: b, portId: 'notes_in' });
    engine(a).play(60);
    history.undo();
    expect(engine(b).released).toEqual(['notes_in']);
  });

  it('starts afresh on another wall', () => {
    add();
    clearRack('Other');
    expect([history.canUndo, history.canRedo]).toEqual([false, false]);
  });

  it('is offered for the last thing done, and only while it is the last', () => {
    const { id } = add();
    removeModule(id);
    history.offer('Gone.');
    notice.act();
    expect(modules.value).toHaveLength(1);
    removeModule(id);
    history.offer('Gone.');
    add(9);
    expect(notice.current).toBeNull();
  });
});

describe('a long afternoon of changes', () => {
  /** The same numbers every time. */
  function dice(seed: number) {
    return (n: number) => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) % n;
    };
  }
  /** What the engines hear must match what the wall shows. */
  function expectWired() {
    for (const m of modules.value) {
      const shown = connections.value.filter((c) => c.to.moduleId === m.id && !c.from.portId.startsWith('notes'));
      expect((m.engine as FakeEngine).hearing).toBe(shown.length);
    }
  }

  it.each([1, 2, 3, 4, 5, 6, 7, 8])('undoes back to the start and redoes to the end (%i)', (seed) => {
    const roll = dice(seed);
    const pick = <T>(from: T[]) => from[roll(from.length)];
    const start = text();
    const states = [start];
    for (let i = 0; i < 220; i++) {
      const before = text();
      const [m, n] = [pick(modules.value), pick(modules.value)];
      const cable = pick(connections.value);
      switch (roll(9)) {
        case 0: case 1: add(roll(40), roll(40), pick(['fake', 'keys', 'wobble', 'speaker'])); break;
        case 2: if (m && roll(3) === 0) removeModule(m.id); break;
        case 3: if (m) updateModulePosition(m.id, { x: roll(40) - 20, y: roll(40) - 20 }); break;
        case 4: case 5: {
          const [from, to] = [pick(m?.manifest.outputs ?? []), pick(n?.manifest.inputs ?? [])];
          if (from && to) {
            const ends = [{ moduleId: m.id, portId: from.id }, { moduleId: n.id, portId: to.id }] as const;
            if (canConnect(...ends)) connectPorts(...ends);
          }
          break;
        }
        case 6: if (cable) disconnectPorts(cable.id); break;
        case 7: if (m) turn(m.id, pick(['level', 'tone']), roll(100) / 100, roll(100) / 100); break;
        case 8:
          if (roll(4) === 0) arrangeRack();
          else if (cable && m) insertInto(cable.id, m.id);
          else if (roll(2)) { history.undo(); states.pop(); if (!states.length) states.push(start); expect(text()).toBe(states.at(-1)); continue; }
      }
      if (text() !== before) states.push(text());
    }
    add(99, 99); // so nothing undone is left to redo
    states.push(text());
    expect(states.length).toBeGreaterThan(60);
    for (let i = states.length - 2; i >= 0; i--) {
      history.undo();
      expect(text()).toBe(states[i]);
      expectWired();
    }
    expect([history.canUndo, text()]).toEqual([false, start]);
    for (const state of states.slice(1)) {
      history.redo();
      expect(text()).toBe(state);
    }
    expectWired();
    expect(history.canRedo).toBe(false);
  });
});
