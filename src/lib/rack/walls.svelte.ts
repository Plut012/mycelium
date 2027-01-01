/**
 * Every wall keeps itself. This decides when a wall is stored, which one opens, and
 * what happens when two tabs change the same one or there's nowhere to store it.
 * No looks.
 */

import { newId } from '$lib/engine/id.js';
import { fromHash } from '$lib/engine/link.js';
import type { RackState } from '$lib/engine/Rack.js';
import {
  clearRack, modules, onRackChange, openRack, rackName, rackNow, rackOf, renameRack, switchMains,
} from '$lib/store/rack.svelte.js';
import type { Starter } from '$lib/starters/types.js';
import { notice } from './notice.svelte.js';
import {
  claimDrafts, dropDraft, getWall, getWalls, lastWall, leftDrafts, putDraft, putWall, rememberWall, removeWall, type Draft,
} from './storage.js';
import { view } from './view.svelte.js';

export interface WallEntry {
  id: string;
  name: string;
  /** 0 for walls saved before dates were kept. */
  savedAt: number;
}

/** Store a change once the hands have been still this long, and at least this often, in ms. */
const STILL = 400;
const AT_LEAST = 2000;

// ── The open wall ─────────────────────────────────────────────────────────────

let id = $state(newId());
/** When the stored copy it grew from was saved. */
let base: number | undefined;
/** Whether it's worth storing. An empty wall nobody has named isn't. */
let kept = false;
/** A starter as it came. Leaving it loses nothing. */
let untouched = false;
/** The stored one uses machines that are gone, so changes go in a copy. */
let leaveOriginal = false;
let dirty = false;

let stored = $state.raw<WallEntry[]>([]);
/** Walls there was no room to store. Their drafts hold them. */
let parked = $state.raw<(Draft & { key: string })[]>([]);
let busy = false;
/** Whether the last try at storing failed. */
let full = false;

const tab = newId();
let draftNumber = 0;
let draftKey = `${tab}.0`;

let soon: ReturnType<typeof setTimeout> | undefined;
let late: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<boolean> = Promise.resolve(true);

const entryOf = ({ id, name, savedAt = 0 }: RackState): WallEntry => ({ id, name, savedAt });

/** A name no other wall has: "Duet", then "Duet 2". */
function freeName(name: string): string {
  const taken = new Set([...stored, ...parked.map((p) => entryOf(p.state))].map((w) => w.name));
  const stem = name.replace(/ \d+$/, '');
  let free = name;
  for (let n = 2; taken.has(free); n++) free = `${stem} ${n}`;
  return free;
}

async function refresh(): Promise<void> {
  stored = (await getWalls()).map(entryOf);
}

const snapshot = (): RackState => ({
  ...rackNow(id),
  savedAt: Math.max(Date.now(), (base ?? 0) + 1),
  ...(untouched && { untouched }),
});

// ── Keeping it ────────────────────────────────────────────────────────────────

/** Store whatever has changed. False if it couldn't be kept anywhere. */
function save(): Promise<boolean> {
  clearTimeout(soon);
  clearTimeout(late);
  soon = late = undefined;
  return (queue = queue.then(write));
}

async function write(): Promise<boolean> {
  if (!dirty) return true;
  const state = snapshot();
  const key = draftKey;
  const drafted = putDraft(key, { state, base });
  dirty = false;
  try {
    if (!await putWall(state, base)) await branch(state);
    else if (id === state.id) base = state.savedAt;
    stored = [...stored.filter((w) => w.id !== state.id), entryOf(state)];
    if (!dirty && key === draftKey) dropDraft(key);
    rememberWall(id);
    full = false;
    if (notice.current?.about === 'storage') notice.dismiss();
    return true;
  } catch (e) {
    console.warn("Couldn't store this wall", e);
    dirty = full = true;
    if (!drafted) {
      notice.say({ text: "This wall can't be saved here: the browser's storage is full or blocked. Share a link to keep it.", about: 'storage', stays: true });
    }
    return drafted;
  }
}

/** Another tab has changed this wall since, so this one carries on as a copy and neither is lost. */
async function branch(state: RackState): Promise<void> {
  await refresh();
  const was = state.name;
  const copy = { ...state, id: newId(), name: freeName(`${was} 2`) };
  await putWall(copy, undefined);
  if (id === state.id) {
    id = copy.id;
    base = copy.savedAt;
    if (rackName.value === was) renameRack(copy.name);
  }
  Object.assign(state, copy);
  notice.say({ text: `“${was}” was changed in another tab too. This one is now “${copy.name}”, so you have both.`, stays: true });
}

/** The page is going, perhaps for good. The draft is written before this returns. */
function flush(): void {
  if (!dirty) return;
  putDraft(draftKey, { state: snapshot(), base });
  void save();
}

function touched(): void {
  if (!kept && !modules.value.length && !rackName.value.replace(/^Wall( \d+)?$/, '')) return;
  kept = true;
  untouched = false;
  if (leaveOriginal) {
    leaveOriginal = false;
    id = newId();
    base = undefined;
    renameRack(freeName(rackName.value));
  }
  dirty = true;
  clearTimeout(soon);
  soon = setTimeout(save, STILL);
  late ??= setTimeout(save, AT_LEAST);
}

// ── Changing walls ────────────────────────────────────────────────────────────

/**
 * Open another wall once it's ready and this one is safely away. One at a time, so a
 * double click can't open two. Returns whether it did.
 */
async function change(failure: string, load: () => (() => void) | Promise<() => void>): Promise<boolean> {
  if (busy) return false;
  busy = true;
  try {
    const open = await load();
    if (!await save() || (dirty && !full && !await save())) return false; // it has to stay
    const left = { id, worthless: kept && !dirty && (untouched || !modules.value.length) };
    if (dirty) { // there was only room for a draft
      parked = [...parked.filter((p) => p.state.id !== id), { state: snapshot(), base, key: draftKey }];
      draftKey = `${tab}.${++draftNumber}`;
    }
    open();
    if (left.worthless) {
      stored = stored.filter((w) => w.id !== left.id);
      await removeWall(left.id);
    }
    return true;
  } catch (e) {
    console.warn(failure, e);
    notice.say({ text: failure });
    return false;
  } finally {
    busy = false;
  }
}

function show(state: RackState, as: { kept: boolean; untouched?: boolean }): void {
  ({ id } = state);
  base = state.savedAt;
  kept = as.kept;
  untouched = !!as.untouched;
  dirty = false;
  notice.dismiss(); // it was about the last wall
  const gone = openRack({ ...state, name: state.name || 'Wall' });
  leaveOriginal = as.kept && gone.length > 0;
  view.open();
  if (as.kept) rememberWall(id);
  if (gone.length) {
    notice.say({ text: `“${state.name}” uses machines that are no longer here: ${gone.join(', ')}. The rest is open. Changes go in a copy.`, stays: true });
  }
}

/** Open something that isn't stored yet, and store it. */
function adopt(state: RackState, untouched: boolean): void {
  const { savedAt: _, ...rest } = state;
  const next = newId();
  show({ ...rest, id: next, name: freeName(state.name || 'Wall') }, { kept: false, untouched });
  rememberWall(next);
  kept = dirty = true;
  void save();
}

async function load(wanted: string): Promise<() => void> {
  const spare = parked.find((p) => p.state.id === wanted);
  if (spare) {
    return () => {
      parked = parked.filter((p) => p !== spare);
      draftKey = spare.key;
      show({ ...spare.state, savedAt: spare.base }, { kept: true });
      dirty = true;
    };
  }
  const state = await getWall(wanted);
  if (!state) throw new Error(`No wall with id "${wanted}"`);
  return () => show(state, { kept: true, untouched: state.untouched });
}

const openWall = (wanted: string) => change("Couldn't open that wall.", () => load(wanted));

export const walls = {
  /** Every wall there is, newest first. */
  get list(): WallEntry[] {
    return [...stored.filter((w) => !parked.some((p) => p.state.id === w.id)), ...parked.map((p) => entryOf(p.state))]
      .sort((a, b) => b.savedAt - a.savedAt);
  },
  /** The id of the one that's open. */
  get current() { return id; },

  /**
   * Open what was open before, or the rack in a link, and keep it from now on.
   * Returns what stops it.
   */
  async start(hash = ''): Promise<() => void> {
    claimDrafts(tab);
    const stop = onRackChange(({ kind }) => { if (kind !== 'opened') touched(); });
    let last = lastWall();
    for (const [key, { state, base }] of await leftDrafts()) {
      try {
        if (!await putWall(state, base)) {
          await refresh();
          const copy = { ...state, id: newId(), name: freeName(`${state.name} 2`) };
          await putWall(copy, undefined);
          if (last === state.id) last = copy.id;
        }
        dropDraft(key);
      } catch {
        parked = [...parked, { key, state, base }];
      }
    }
    await refresh().catch((e) => console.warn("Couldn't read the walls", e));
    if (hash.length > 1 && await walls.openLink(hash)) return stop;
    const problem = notice.current;
    if (!last || !await openWall(last)) clearRack(freeName('Wall'));
    if (problem) notice.say(problem);
    else if (id !== last) notice.dismiss(); // it was thrown away elsewhere, so there's nothing to say
    return stop;
  },

  flush,

  /** Whether closing the page now would lose something, as nothing could be stored. */
  get atRisk() { return dirty && notice.current?.about === 'storage'; },

  /** Read the list again, as other tabs may have added to it. */
  refresh: () => refresh().catch(() => notice.say({ text: "Couldn't read your walls." })),

  open: async (wanted: string): Promise<void> => { if (wanted !== id) await openWall(wanted); },

  startNew: () => change("Couldn't start a new wall.", () => () => {
    id = newId();
    base = undefined;
    kept = untouched = leaveOriginal = dirty = false;
    notice.dismiss();
    clearRack(freeName('Wall'));
    view.reset();
    rememberWall(null);
  }),

  openStarter(starter: Starter): Promise<boolean> {
    void switchMains(true); // while the click still counts as asking for sound
    return change(`Couldn't open “${starter.name}”.`, () => () => adopt(rackOf(starter), true));
  },

  /** A link is a copy: it gets a wall of its own. */
  openLink: (hash: string) => change("That link doesn't hold a wall.", async () => {
    const state = await fromHash(hash);
    await refresh().catch(() => {}); // other tabs may have taken its name
    return () => adopt(state, false);
  }),

  rename(name: string): void {
    if (name.trim()) renameRack(name.trim());
  },

  /** Throw a wall away, and offer it back. */
  async remove(unwanted: string): Promise<void> {
    if (unwanted === id) return;
    const spare = parked.find((p) => p.state.id === unwanted);
    try {
      const state = spare?.state ?? await getWall(unwanted);
      if (spare) {
        dropDraft(spare.key);
        parked = parked.filter((p) => p !== spare);
      } else await removeWall(unwanted);
      stored = stored.filter((w) => w.id !== unwanted);
      if (!state) return;
      const run = async () => {
        await putWall(state, undefined);
        stored = [...stored, entryOf(state)];
      };
      notice.say({ text: `Threw away “${state.name}”.`, action: { label: 'Undo', run } });
    } catch {
      notice.say({ text: "Couldn't throw that wall away." });
    }
  },
};
