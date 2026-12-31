<script lang="ts">
  import { CABLE_REACH, DEFAULT_DROOP, nearestCable, type Point } from '$lib/rack/cable.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import { pressRackKey } from '$lib/rack/shortcuts.js';
  import { connections, modules } from '$lib/store/rack.svelte.js';
  import { activeTheme } from '$lib/store/theme.js';
  import type { PortRef } from '$lib/engine/Rack.js';
  import PatchCable from './PatchCable.svelte';

  type Props = {
    /** The element holding the modules. Its top left is the rack's origin. */
    canvas: HTMLElement | undefined;
    visible?: boolean;
  };

  let { canvas, visible = true }: Props = $props();

  // Whatever answers the pointer itself. A cable lying over one of these never
  // takes its clicks. Surfaces that are plain elements opt in with data-control.
  const CONTROLS = [
    'button', 'input', 'select', 'textarea', 'a',
    '[role="button"]', '[role="slider"]', '[role="switch"]', '[role="application"]',
    '[data-control]',
  ].join(',');

  /** A mouse press that travels further than this is a drag, not a click. */
  const CLICK_SLOP = 6;

  const onControl = (e: Event) => !!(e.target as Element).closest(CONTROLS);

  const cables = $derived(
    connections.value.flatMap((connection) => {
      const ends = patching.ends(connection);
      return ends ? [{ id: connection.id, connection, ...ends }] : [];
    })
  );
  const droop = $derived(parseFloat($activeTheme.properties['--cable-droop']) || DEFAULT_DROOP);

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
    void $activeTheme; // fonts and borders shift ports too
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
    return port && patching.ends({ id: '', from: port, to: port })?.from;
  });

  function onpointerdown(e: PointerEvent) {
    press = {
      x: e.clientX,
      y: e.clientY,
      mouse: e.pointerType === 'mouse',
      onControl: onControl(e),
    };
    if (canvas) looseEnd = toRack(canvas, e.clientX, e.clientY);
  }

  function onpointermove(e: PointerEvent) {
    if (canvas && patching.pending) looseEnd = toRack(canvas, e.clientX, e.clientY);
  }

  function onclick(e: MouseEvent) {
    // detail is 0 for clicks made by keyboard or screen reader
    if (!canvas || !visible || !press || e.detail === 0) return;
    if (press.onControl || onControl(e) || patching.pending) return;
    // Phones nudge a tap's click towards nearby buttons, so go by where the
    // finger landed. A finger that slid makes no click at all.
    const travel = Math.hypot(e.clientX - press.x, e.clientY - press.y);
    if (press.mouse && travel > CLICK_SLOP) return;
    const reach = CABLE_REACH / scaleOf(canvas);
    patching.select(nearestCable(cables, toRack(canvas, press.x, press.y), reach, droop));
  }

  $effect(() => {
    const el = canvas;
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

<svelte:window {onpointermove} {onkeydown} {oncontextmenu} />

{#if visible}
  {#each cables as { id, connection, from, to } (id)}
    <PatchCable
      x1={from.x} y1={from.y} x2={to.x} y2={to.y}
      {droop}
      signalActive
      label="{portName(connection.from)} to {portName(connection.to)}"
      selected={patching.selected === id}
      onSelect={() => patching.select(id)}
      onRemove={() => patching.removeSelected()}
    />
  {/each}

  {#if looseStart && looseEnd}
    <PatchCable x1={looseStart.x} y1={looseStart.y} x2={looseEnd.x} y2={looseEnd.y} {droop} />
  {/if}
{/if}
