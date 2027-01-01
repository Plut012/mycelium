import { describe, expect, it } from 'vitest';
import { arrange } from '$lib/engine/layout.js';
import { GAP } from '$lib/rack/grid.js';
import type { ModuleCategory } from '$lib/engine/Module.js';

type Items = Parameters<typeof arrange>[0];
type Links = Parameters<typeof arrange>[1];

const item = (id: string, category: ModuleCategory = 'effect', w = 3, h = 4) => ({ id, category, size: { w, h } });
/** 'a>b' is sound; 'a~b' is control. */
const link = (s: string) => {
  const kind = s.includes('~') ? ('control' as const) : ('audio' as const);
  const [from, to] = s.split(/[>~]/);
  return { from, to, kind };
};
const chain = (...ids: string[]) => ids.slice(1).map((id, i) => link(`${ids[i]}>${id}`));

/** Each thing with its gap, so `overlaps` finds anything too close. */
const spaced = (items: Items) => items.map((m) => ({ ...m, size: { w: m.size.w + GAP, h: m.size.h + GAP } }));

/** Module ids, row by row, left to right. */
function read(items: Items, places: ReturnType<typeof arrange>): string[] {
  return items
    .map((m) => ({ id: m.id, ...places.get(m.id)! }))
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((m) => m.id);
}

function overlaps(items: Items, places: ReturnType<typeof arrange>): string[] {
  const boxes = items.map((m) => ({ id: m.id, ...places.get(m.id)!, ...m.size }));
  return boxes.flatMap((a, i) => boxes.slice(i + 1)
    .filter((b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y)
    .map((b) => `${a.id}/${b.id}`));
}

describe('arrange', () => {
  it('puts a scrambled chain in order', () => {
    const items = [item('out', 'output', 2), item('wah'), item('in', 'source'), item('fuzz')];
    const places = arrange(items, chain('in', 'fuzz', 'wah', 'out'));
    expect(read(items, places)).toEqual(['in', 'fuzz', 'wah', 'out']);
    expect([...places.values()].every((p) => p.y === 0)).toBe(true);
    expect(places.get('out')).toEqual({ x: 12, y: 0 });
  });

  it('wraps a long chain into even rows', () => {
    const ids = ['keys', 'a', 'b', 'c', 'd', 'e', 'f', 'out'];
    const items = ids.map((id) => item(id, id === 'keys' ? 'source' : id === 'out' ? 'output' : 'effect', 4, 5));
    const places = arrange([...items].reverse(), chain(...ids));
    expect(read(items, places)).toEqual(ids);
    expect(ids.map((id) => places.get(id)!.y)).toEqual([0, 0, 0, 0, 6, 6, 6, 6]);
  });

  it('gives a wide keyboard a row to itself', () => {
    const items = [item('keys', 'source', 16, 5), item('voice', 'source', 4, 5), item('halo'), item('out', 'output', 2)];
    const places = arrange(items, chain('keys', 'voice', 'halo', 'out'));
    expect(places.get('voice')).toEqual({ x: 0, y: 6 });
    expect(places.get('out')).toEqual({ x: 9, y: 6 });
  });

  it('puts modulators beneath what they modulate', () => {
    const items = [
      item('lfo', 'modulation'), item('slow', 'modulation'), item('env', 'modulation'),
      item('osc', 'source'), item('filter', 'filter', 3, 5), item('out', 'output'),
    ];
    const places = arrange(items, [
      ...chain('osc', 'filter', 'out'), link('lfo~filter'), link('slow~lfo'), link('env~filter'),
    ]);
    const { x } = places.get('filter')!;
    expect(['lfo', 'slow', 'env'].map((id) => places.get(id)!.x)).toEqual([x, x, x]);
    expect(places.get('lfo')!.y).toBe(6);
    expect(overlaps(items, places)).toEqual([]);
  });

  it('keeps note processors and pitch control on the path', () => {
    const items = [item('out', 'output'), item('osc', 'source'), item('bloom', 'modulation'), item('voice', 'source'), item('keys', 'source')];
    const places = arrange(items, [
      { from: 'keys', to: 'bloom', kind: 'spore' }, { from: 'bloom', to: 'voice', kind: 'spore' },
      link('keys~osc'), link('voice>out'), link('osc>out'),
    ]);
    const columns = ['keys', 'bloom', 'voice', 'out'].map((id) => places.get(id)!.x);
    expect(columns).toEqual([0, 4, 8, 12]);
    expect(places.get('osc')!.x).toBe(4);
  });

  it('ends with the output, even when a side branch is longer', () => {
    const items = ['in', 'a', 'b', 'c', 'out'].map((id) => item(id, id === 'in' ? 'source' : id === 'out' ? 'output' : 'effect'));
    const places = arrange(items, [...chain('in', 'a', 'b', 'c'), link('in>out')]);
    expect(places.get('out')!.x).toBeGreaterThan(places.get('c')!.x);
  });

  it('copes with loops, cutting them where they run back', () => {
    const items = [item('out', 'output'), item('delay'), item('mix', 'utility'), item('in', 'source')];
    const places = arrange(items, [...chain('in', 'mix', 'delay', 'mix'), link('mix>out'), link('in>in')]);
    expect(read(items, places)).toEqual(['in', 'mix', 'delay', 'out']);
    // Nothing but loops, including modulators that only modulate each other
    const ring = [item('a'), item('b'), item('x', 'modulation'), item('y', 'modulation')];
    const rings = arrange(ring, [...chain('a', 'b', 'a'), link('x~y'), link('y~x')]);
    expect(rings.size).toBe(4);
    expect(overlaps(ring, rings)).toEqual([]);
  });

  it('keeps separate patches apart, and loose modules last', () => {
    const items = [item('loose'), item('a', 'source'), item('b', 'source'), item('aOut', 'output'), item('bOut', 'output'), item('spare')];
    const places = arrange(items, [...chain('a', 'aOut'), ...chain('b', 'bOut')]);
    expect(read(items, places)).toEqual(['a', 'aOut', 'b', 'bOut', 'loose', 'spare']);
    expect(places.get('loose')!.y).toBe(places.get('spare')!.y);
  });

  it('never overlaps, loses or misplaces anything, whatever the patch', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    const categories: ModuleCategory[] = ['source', 'filter', 'effect', 'modulation', 'utility', 'output'];
    const kinds: Links[number]['kind'][] = ['audio', 'control', 'spore'];
    for (let round = 0; round < 300; round++) {
      const items = Array.from({ length: random(16) }, (_, i) =>
        item(`m${i}`, categories[random(6)], 2 + random(12), 3 + random(4)));
      const links = items.length ? Array.from({ length: random(30) }, () => ({
        from: `m${random(items.length)}`, to: `m${random(items.length)}`, kind: kinds[random(3)],
      })) : [];
      const places = arrange(items, links);
      expect(places.size).toBe(items.length);
      expect(overlaps(spaced(items), places)).toEqual([]);
      for (const { x, y } of places.values()) expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(arrange(items, links)).toEqual(places);
    }
  });
});
