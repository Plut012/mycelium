<script lang="ts">
  import { SvelteMap } from 'svelte/reactivity';
  import { CABLE_REACH, crosses, nearestCable, type Area, type Point } from '$lib/rack/cable.js';
  import { CELL } from '$lib/rack/grid.js';
  import { moving } from '$lib/rack/moving.svelte.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import { pressRackKey } from '$lib/rack/shortcuts.js';
  import { connections, modules } from '$lib/store/rack.svelte.js';
  import type { Connection, PortRef } from '$lib/engine/Rack.js';
  import { controlAt, heldControlAt } from './controls.js';
  import PatchCable from './PatchCable.svelte';

  type Props = {
    /** What the rack is seen through. Presses anywhere on it count. */
    wall: HTMLElement | undefined;
    /** The element holding the modules. Its top left is the rack's origin. */
    canvas: HTMLElement | undefined;
    visible?: boolean;
  };

  let { wall, canvas, visible = true }: Props = $props();

  /** A mouse press that travels further than this is a drag, not a click. */
  const CLICK_SLOP = 6;
  /** How far above a peg's hole a cable lies, in rack pixels. */
  const PEG_TOP = 12;

  const cables = $derived(
    connections.value.flatMap((connection) => {
      const ends = patching.ends(connection);
      return ends ? [{ id: connection.id, connection, ...ends, over: pegsOf(connection) }] : [];
    })
  );

  /** Where it lies over its pegs, unless a machine at either end is in the hand. */
  function pegsOf({ from, to, pegs }: Connection): Point[] | undefined {
    const lifted = moving.current?.moduleId;
    if (from.moduleId === lifted || to.moduleId === lifted) return undefined;
    return pegs?.map(({ x, y }) => ({ x: x * CELL, y: y * CELL - PEG_TOP }));
  }

  function portName(port: PortRef): string {
    const manifest = modules.value.find((m) => m.id === port.moduleId)?.manifest;
    const def = manifest && [...manifest.inputs, ...manifest.outputs].find((p) => p.id === port.portId);
    return `${manifest?.name} ${def?.name}`;
  }

  // ── Where the ports are ─────────────────────────────────────────────────────

  function scaleOf(el: HTMLElement): number {
    return el.getBoundingClientRect().width / el.offsetWidth || 1;
  }

  function toRack(el: HTMLElement, clientX: number, clientY: number): Point {
    const origin = el.getBoundingClientRect();
    const scale = scaleOf(el);
    return { x: (clientX - origin.left) / scale, y: (clientY - origin.top) / scale };
  }

  function measure(el: HTMLElement) {
    for (const jack of el.querySelectorAll<HTMLElement>('[data-port-jack]')) {
      const { moduleId, portId } = jack.dataset;
      const box = jack.getBoundingClientRect();
      if (!moduleId || !portId || !box.width) continue;
      patching.setPortPosition(
        { moduleId, portId },
        toRack(el, box.left + box.width / 2, box.top + box.height / 2),
      );
    }
  }

  // Panels can re-render or resize whenever they like, so rather than guess when
  // ports move, measure again on the next frame after anything in the rack changes.
  $effect(() => {
    const el = canvas;
    if (!el) return;

    let frame = 0;
    const remeasure = () => {
      frame ||= requestAnimationFrame(() => { frame = 0; measure(el); });
    };
    const observer = new MutationObserver(remeasure);
    observer.observe(el, {
      subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ['class', 'style', 'width', 'height', 'hidden'],
    });
    document.fonts.addEventListener('loadingdone', remeasure);
    remeasure();

    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', remeasure);
      cancelAnimationFrame(frame);
    };
  });

  // ── Picking a cable ─────────────────────────────────────────────────────────

  let press: { x: number; y: number; mouse: boolean; onControl: boolean } | null = null;

  // The waiting cable runs from its port to the pointer
  let looseEnd = $state.raw<Point | null>(null);
  const looseStart = $derived.by(() => {
    const port = patching.pending;
    return port && patching.ends({ from: port, to: port })?.from;
  });

  function onpointerdown(e: PointerEvent) {
    const mouse = e.pointerType === 'mouse';
    // Phones hand a finger's press and click to a control nearby, so ask what it
    // really landed on
    const under = mouse ? e.target : document.elementFromPoint(e.clientX, e.clientY);
    press = { x: e.clientX, y: e.clientY, mouse, onControl: !!controlAt(under) };
    if (!canvas) return;
    looseEnd = toRack(canvas, e.clientX, e.clientY);
    const held = heldControlAt(e.target);
    if (held) hands.set(e.pointerId, areaOf(canvas, held));
  }

  function onpointermove(e: PointerEvent) {
    if (canvas && patching.pending) looseEnd = toRack(canvas, e.clientX, e.clientY);
  }

  function onclick(e: MouseEvent) {
    // detail is 0 for clicks made by keyboard or screen reader
    if (!canvas || !visible || !press || e.detail === 0) return;
    if (press.onControl || patching.pending) return;
    const travel = Math.hypot(e.clientX - press.x, e.clientY - press.y);
    const control = controlAt(e.target);
    if (press.mouse && (control || travel > CLICK_SLOP)) return;
    // A finger that slid makes no click at all
    const reach = CABLE_REACH / scaleOf(canvas);
    const cable = nearestCable(cables, toRack(canvas, press.x, press.y), reach);
    if (control) {
      if (!cable) return; // it was near enough to mean the control
      e.preventDefault();
      e.stopPropagation();
    }
    patching.select(cable);
  }

  $effect(() => {
    const el = wall;
    if (!el) return;
    // Capture: panels may stop their own events
    el.addEventListener('pointerdown', onpointerdown, true);
    el.addEventListener('click', onclick, true);
    return () => {
      el.removeEventListener('pointerdown', onpointerdown, true);
      el.removeEventListener('click', onclick, true);
    };
  });

  $effect(() => {
    if (!visible) patching.select(null); // never unplug a cable nobody can see
  });

  // ── Hands on controls ───────────────────────────────────────────────────────

  /** The control under each hand. Cables across one fade until it lets go. */
  const hands = new SvelteMap<number, Area>();

  function areaOf(el: HTMLElement, control: HTMLElement): Area {
    const box = control.getBoundingClientRect();
    const from = toRack(el, box.left, box.top);
    const to = toRack(el, box.right, box.bottom);
    return { left: from.x, top: from.y, right: to.x, bottom: to.y };
  }

  const letGo = (e: PointerEvent) => hands.delete(e.pointerId);

  function oncontextmenu(e: MouseEvent) {
    if (!patching.pending) return;
    e.preventDefault();
    patching.cancel();
  }

  function onkeydown(e: KeyboardEvent) {
    const typing = !!(e.target as Element).closest?.('input, textarea, [contenteditable]');
    if (pressRackKey(e, typing)) e.preventDefault();
  }
</script>

<svelte:window {onpointermove} {onkeydown} {oncontextmenu} onpointerup={letGo} onpointercancel={letGo} />

{#if visible}
  {#each cables as { id, connection, from, to, over } (id)}
    <PatchCable
      {from} {to} {over}
      colour="var(--cable-{connection.colour})"
      faded={[...hands.values()].some((area) => crosses({ from, to, over }, area))}
      label="{portName(connection.from)} to {portName(connection.to)}"
      selected={patching.selected === id}
      onSelect={() => patching.select(id)}
      onRemove={() => patching.removeSelected()}
    />
  {/each}

  {#if looseStart && looseEnd}
    <PatchCable from={looseStart} to={looseEnd} />
  {/if}
{/if}
