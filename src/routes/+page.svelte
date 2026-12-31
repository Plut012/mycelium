<script lang="ts">
  import { onMount } from 'svelte';
  import { activeTheme, applyThemeToElement, setTheme } from '$lib/store/theme.js';
  import {
    modules,
    addModule,
    removeModule,
    updateModulePosition,
    getConnectedPorts,
    rackName,
    toggleAudio,
    getAudioState,
    loadFromURL,
    setRackTheme,
  } from '$lib/store/rack.svelte.js';
  import { moduleRegistry } from '$lib/modules/registry.js';
  import { themes } from '$lib/themes/index.js';
  import { patching } from '$lib/rack/patching.svelte.js';
  import { saves } from '$lib/rack/saves.svelte.js';
  import { sharing } from '$lib/rack/sharing.svelte.js';
  import CableLayer from '$lib/ui/CableLayer.svelte';
  import SavesDialog from '$lib/ui/SavesDialog.svelte';
  import ShareNotice from '$lib/ui/ShareNotice.svelte';
  import type { ModuleInstance } from '$lib/engine/Rack.js';
  import type { RegistryEntry } from '$lib/modules/registry.js';

  // ── Grid constants ──────────────────────────────────────────────────────────
  const CELL = 72;       // px per grid unit — must match ModulePanel.svelte
  const GRID_COLS = 24;  // total grid columns
  const GRID_ROWS = 16;  // total grid rows

  // ── Theme application ───────────────────────────────────────────────────────
  let rackContainer: HTMLElement | undefined = $state();

  $effect(() => {
    if (rackContainer) {
      applyThemeToElement($activeTheme, rackContainer);
    }
  });

  // ── Audio state ─────────────────────────────────────────────────────────────
  let audioStateLabel = $state('Audio Off');
  let audioRunning = $state(false);

  function refreshAudioState() {
    const s = getAudioState();
    audioRunning = s === 'running';
    audioStateLabel = s === 'running' ? 'Audio On' : s === 'uninitialized' ? 'Audio Off' : 'Paused';
  }

  // Adding or opening something can start the audio engine
  $effect(() => {
    void modules.value;
    refreshAudioState();
  });

  async function handleAudioToggle() {
    await toggleAudio();
    refreshAudioState();
  }

  // ── Zoom / pan state ────────────────────────────────────────────────────────
  let zoom = $state(1);     // 1 = 100%, range 0.3 to 2
  let panX = $state(0);     // px offset
  let panY = $state(0);     // px offset

  let rackViewport: HTMLElement | undefined = $state();
  let rackTransformEl: HTMLElement | undefined = $state();

  // Touch tracking
  let touchState: {
    // pinch
    pinchInitialDist: number;
    pinchInitialZoom: number;
    // pan
    panTouchId: number;
    panStartX: number;
    panStartY: number;
    panStartPanX: number;
    panStartPanY: number;
    // double-tap
    lastTapTime: number;
  } = {
    pinchInitialDist: 0,
    pinchInitialZoom: 1,
    panTouchId: -1,
    panStartX: 0,
    panStartY: 0,
    panStartPanX: 0,
    panStartPanY: 0,
    lastTapTime: 0,
  };
  let activePinch = false;

  function clampZoom(z: number): number {
    return Math.max(0.3, Math.min(2, z));
  }

  function pinchDist(t1: Touch, t2: Touch): number {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /** While a finger turns a knob or treadle, other fingers don't move the rack. */
  function isTurning(e: TouchEvent): boolean {
    return Array.from(e.touches).some((t) => (t.target as Element).closest('[role="slider"]'));
  }

  function onViewportTouchStart(e: TouchEvent) {
    if (isTurning(e)) return;
    const target = e.target as HTMLElement;
    // Panels and the unplug button handle their own touches
    const onModule = !!target.closest('.module-wrapper, button');

    if (e.touches.length === 2) {
      // Pinch start
      activePinch = true;
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      touchState.pinchInitialDist = pinchDist(t1, t2);
      touchState.pinchInitialZoom = zoom;
      touchState.panTouchId = -1; // cancel any active single-finger pan
    } else if (e.touches.length === 1 && !onModule) {
      // Single-finger pan on canvas background
      activePinch = false;
      const t = e.touches[0];
      touchState.panTouchId = t.identifier;
      touchState.panStartX = t.clientX;
      touchState.panStartY = t.clientY;
      touchState.panStartPanX = panX;
      touchState.panStartPanY = panY;

      // Double-tap detection
      const now = Date.now();
      if (now - touchState.lastTapTime < 300 && !patching.selected) {
        zoom = 1;
        panX = 0;
        panY = 0;
        touchState.lastTapTime = 0;
      } else {
        touchState.lastTapTime = now;
      }
    }
  }

  function onViewportTouchMove(e: TouchEvent) {
    e.preventDefault();
    if (isTurning(e)) return;
    if (e.touches.length === 2 && activePinch) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = pinchDist(t1, t2);
      const newZoom = clampZoom(touchState.pinchInitialZoom * (dist / touchState.pinchInitialDist));

      // Zoom toward midpoint between fingers
      if (rackViewport) {
        const vr = rackViewport.getBoundingClientRect();
        const midX = ((t1.clientX + t2.clientX) / 2) - vr.left;
        const midY = ((t1.clientY + t2.clientY) / 2) - vr.top;
        // Point in local space stays fixed: (midX - panX) / zoom == (midX - newPanX) / newZoom
        panX = midX - (midX - panX) * (newZoom / zoom);
        panY = midY - (midY - panY) * (newZoom / zoom);
      }
      zoom = newZoom;
    } else if (e.touches.length === 1 && !activePinch) {
      const t = Array.from(e.touches).find(touch => touch.identifier === touchState.panTouchId);
      if (t) {
        touchState.lastTapTime = 0; // a slide isn't half of a double tap
        panX = touchState.panStartPanX + (t.clientX - touchState.panStartX);
        panY = touchState.panStartPanY + (t.clientY - touchState.panStartY);
      }
    }
  }

  function onViewportTouchEnd(e: TouchEvent) {
    if (e.touches.length < 2) {
      activePinch = false;
    }
    if (e.touches.length === 0) {
      touchState.panTouchId = -1;
    }
  }

  function onViewportWheel(e: WheelEvent) {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
    const newZoom = clampZoom(zoom * factor);
    if (rackViewport) {
      const vr = rackViewport.getBoundingClientRect();
      const cursorX = e.clientX - vr.left;
      const cursorY = e.clientY - vr.top;
      panX = cursorX - (cursorX - panX) * (newZoom / zoom);
      panY = cursorY - (cursorY - panY) * (newZoom / zoom);
    }
    zoom = newZoom;
  }

  // ── Mobile menu ─────────────────────────────────────────────────────────────
  let menuOpen = $state(false);

  function handleOutsideClick(e: MouseEvent) {
    const target = e.target as HTMLElement;
    if (!target.closest('.mobile-menu') && !target.closest('.header-hamburger')) {
      menuOpen = false;
    }
  }

  // ── Cable visibility ────────────────────────────────────────────────────────
  let showCables = $state(true);

  // ── Module browser ──────────────────────────────────────────────────────────
  let browserOpen = $state(true);
  const categoryOrder = ['source', 'filter', 'effect', 'modulation', 'utility', 'output'];

  const orderedCategories = $derived.by(() => {
    const cats = new Map<string, RegistryEntry[]>();
    for (const entry of moduleRegistry.values()) {
      const cat = entry.manifest.category;
      if (!cats.has(cat)) cats.set(cat, []);
      cats.get(cat)!.push(entry);
    }
    return categoryOrder
      .filter((c) => cats.has(c))
      .map((c): [string, RegistryEntry[]] => [c, cats.get(c)!]);
  });

  // ── Grid collision detection ────────────────────────────────────────────────

  function isOccupied(col: number, row: number, w: number, h: number, excludeId?: string): boolean {
    for (const m of modules.value) {
      if (m.id === excludeId) continue;
      const mx = m.position.x, my = m.position.y;
      const mw = m.size.w, mh = m.size.h;
      // AABB overlap test
      if (col < mx + mw && col + w > mx && row < my + mh && row + h > my) {
        return true;
      }
    }
    return false;
  }

  function isInBounds(col: number, row: number, w: number, h: number): boolean {
    return col >= 0 && row >= 0 && col + w <= GRID_COLS && row + h <= GRID_ROWS;
  }

  function findFreePosition(w: number, h: number): { x: number; y: number } {
    for (let row = 0; row <= GRID_ROWS - h; row++) {
      for (let col = 0; col <= GRID_COLS - w; col++) {
        if (!isOccupied(col, row, w, h)) {
          return { x: col, y: row };
        }
      }
    }
    // Fallback — just place at 0,0
    return { x: 0, y: 0 };
  }

  // ── Adding modules ──────────────────────────────────────────────────────────

  function handleAddModule(typeId: string) {
    const entry = moduleRegistry.get(typeId);
    if (!entry) return;
    const w = entry.manifest.gridWidth ?? 3;
    const h = entry.manifest.gridHeight ?? 4;
    const pos = findFreePosition(w, h);
    addModule(typeId, pos);
  }

  // ── Drag to move modules (grid-snapped) ─────────────────────────────────────

  let dragging: {
    pointerId: number;
    moduleId: string;
    startMouseX: number;
    startMouseY: number;
    startCol: number;
    startRow: number;
    w: number;
    h: number;
    currentCol: number;
    currentRow: number;
    valid: boolean;
  } | null = $state(null);

  function onModulePointerDown(e: PointerEvent, instance: ModuleInstance) {
    // Only drag from the title bar — everything else is interactive
    const target = e.target as HTMLElement;
    if (!target.closest('.module-title')) return;

    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    dragging = {
      pointerId: e.pointerId,
      moduleId: instance.id,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startCol: instance.position.x,
      startRow: instance.position.y,
      w: instance.size.w,
      h: instance.size.h,
      currentCol: instance.position.x,
      currentRow: instance.position.y,
      valid: true,
    };
  }

  function onCanvasPointerMove(e: PointerEvent) {
    if (dragging?.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragging.startMouseX;
    const dy = e.clientY - dragging.startMouseY;
    const newCol = Math.round(dragging.startCol + dx / (CELL * zoom));
    const newRow = Math.round(dragging.startRow + dy / (CELL * zoom));
    const clampedCol = Math.max(0, Math.min(GRID_COLS - dragging.w, newCol));
    const clampedRow = Math.max(0, Math.min(GRID_ROWS - dragging.h, newRow));

    dragging.currentCol = clampedCol;
    dragging.currentRow = clampedRow;
    dragging.valid = !isOccupied(clampedCol, clampedRow, dragging.w, dragging.h, dragging.moduleId);
  }

  function onCanvasPointerUp(e: PointerEvent) {
    if (dragging?.pointerId !== e.pointerId) return;
    if (dragging.valid) {
      updateModulePosition(dragging.moduleId, {
        x: dragging.currentCol,
        y: dragging.currentRow,
      });
    }
    dragging = null;
  }

  // ── Theme selection ─────────────────────────────────────────────────────────

  function handleThemeChange(e: Event) {
    const sel = e.currentTarget as HTMLSelectElement;
    setTheme(sel.value);
    setRackTheme(sel.value);
  }

  // ── URL sharing ─────────────────────────────────────────────────────────────

  function handleShare() {
    const base = window.location.origin + window.location.pathname;
    // Browsers only offer a clipboard on https and localhost; without one this throws
    sharing.share(base, async (text) => navigator.clipboard.writeText(text));
  }

  // ── On mount ────────────────────────────────────────────────────────────────

  onMount(() => {
    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      loadFromURL(hash).catch(console.warn);
    }

    // Wheel and touchmove need { passive: false } so preventDefault() works
    function attachNonPassive() {
      if (!rackViewport) return;
      rackViewport.addEventListener('wheel', onViewportWheel, { passive: false });
      rackViewport.addEventListener('touchmove', onViewportTouchMove, { passive: false });
    }
    Promise.resolve().then(attachNonPassive);

    return () => {
      if (!rackViewport) return;
      rackViewport.removeEventListener('wheel', onViewportWheel);
      rackViewport.removeEventListener('touchmove', onViewportTouchMove);
    };
  });

  // ── Helpers for rendering ───────────────────────────────────────────────────

  function modulePixelPos(instance: ModuleInstance) {
    // If this module is being dragged, show it at the drag position
    if (dragging && dragging.moduleId === instance.id) {
      return {
        left: dragging.currentCol * CELL,
        top: dragging.currentRow * CELL,
      };
    }
    return {
      left: instance.position.x * CELL,
      top: instance.position.y * CELL,
    };
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="workspace"
  bind:this={rackContainer}
  oncontextmenu={(e) => {
    if (!patching.pending) return;
    e.preventDefault();
    patching.cancel();
  }}
  onclick={handleOutsideClick}
>

  <!-- ── Header ────────────────────────────────────────────────────────────── -->
  <header class="header">
    <div class="header-brand">
      <span class="brand-name">Mycelium</span>
      <span class="rack-name" title={rackName.value}>{rackName.value}</span>
    </div>

    <!-- Mobile: audio + hamburger -->
    <div class="header-controls-mobile">
      <button
        class="header-btn audio-btn"
        class:audio-on={audioRunning}
        onclick={handleAudioToggle}
        title="Toggle audio engine"
      >
        <span class="btn-led" class:led-on={audioRunning}></span>
        {audioStateLabel}
      </button>
      <button
        class="header-btn header-hamburger"
        onclick={() => { menuOpen = !menuOpen; }}
        title="Menu"
      >&#9776;</button>
    </div>

    <div class="header-controls header-controls-desktop">
      <button
        class="header-btn audio-btn"
        class:audio-on={audioRunning}
        onclick={handleAudioToggle}
        title="Toggle audio engine"
      >
        <span class="btn-led" class:led-on={audioRunning}></span>
        {audioStateLabel}
      </button>

      <button
        class="header-btn"
        class:active={showCables}
        onclick={() => { showCables = !showCables; }}
        title="Toggle patch cables"
      >
        Cables {showCables ? 'On' : 'Off'}
      </button>

      <button
        class="header-btn"
        class:active={browserOpen}
        onclick={() => { browserOpen = !browserOpen; }}
        title="Toggle module browser"
      >
        Modules
      </button>

      <button class="header-btn" onclick={() => saves.startNew()} title="Start an empty rack">New</button>
      <button class="header-btn" onclick={() => saves.open('save')} title="Save rack">Save</button>
      <button class="header-btn" onclick={() => saves.open('load')} title="Load rack">Load</button>
      <button class="header-btn" onclick={handleShare} title="Share rack as URL">Share</button>

      <select class="theme-select" onchange={handleThemeChange} title="Select theme">
        {#each themes as theme (theme.id)}
          <option value={theme.id} selected={$activeTheme.id === theme.id}>
            {theme.name}
          </option>
        {/each}
      </select>
    </div>

    <!-- Mobile dropdown menu -->
    {#if menuOpen}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div class="mobile-menu" onclick={(e) => e.stopPropagation()}>
        <button
          class="header-btn mobile-menu-btn"
          class:active={showCables}
          onclick={() => { showCables = !showCables; }}
        >Cables {showCables ? 'On' : 'Off'}</button>
        <button
          class="header-btn mobile-menu-btn"
          class:active={browserOpen}
          onclick={() => { browserOpen = !browserOpen; menuOpen = false; }}
        >Modules</button>
        <button class="header-btn mobile-menu-btn" onclick={() => { saves.startNew(); menuOpen = false; }}>New</button>
        <button class="header-btn mobile-menu-btn" onclick={() => { saves.open('save'); menuOpen = false; }}>Save</button>
        <button class="header-btn mobile-menu-btn" onclick={() => { saves.open('load'); menuOpen = false; }}>Load</button>
        <button class="header-btn mobile-menu-btn" onclick={() => { handleShare(); menuOpen = false; }}>Share</button>
        <select class="theme-select mobile-menu-select" onchange={(e) => { handleThemeChange(e); menuOpen = false; }} title="Select theme">
          {#each themes as theme (theme.id)}
            <option value={theme.id} selected={$activeTheme.id === theme.id}>
              {theme.name}
            </option>
          {/each}
        </select>
      </div>
    {/if}
  </header>

  <!-- ── Main area ─────────────────────────────────────────────────────────── -->
  <div class="main">

    <!-- Module browser sidebar -->
    {#if browserOpen}
      <aside class="module-browser">
        <div class="browser-title">Modules</div>
        {#each orderedCategories as [category, entries]}
          <div class="browser-category">
            <div class="category-label">{category}</div>
            <div class="category-modules">
              {#each entries as entry}
                <button
                  class="module-card"
                  onclick={() => handleAddModule(entry.manifest.id)}
                  title={entry.manifest.description}
                >
                  <span class="module-card-name">{entry.manifest.name}</span>
                  <span class="module-card-desc">{entry.manifest.description}</span>
                </button>
              {/each}
            </div>
          </div>
        {/each}
      </aside>
    {/if}

    <!-- Rack viewport (clips overflow, handles zoom/pan gestures) -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="rack-viewport"
      bind:this={rackViewport}
      onpointermove={onCanvasPointerMove}
      onpointerup={onCanvasPointerUp}
      ontouchstart={onViewportTouchStart}
      ontouchend={onViewportTouchEnd}
    >
      <!-- Transform wrapper — everything inside scales/pans together -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="rack-canvas rack-transform"
        bind:this={rackTransformEl}
        style:transform="translate({panX}px, {panY}px) scale({zoom})"
        style:--rack-zoom={zoom}
        style:width="{GRID_COLS * CELL}px"
        style:height="{GRID_ROWS * CELL}px"
      >

        <!-- Grid lines -->
        <svg class="grid-lines" width={GRID_COLS * CELL} height={GRID_ROWS * CELL}>
          {#each Array(GRID_COLS + 1) as _, i}
            <line
              x1={i * CELL} y1={0}
              x2={i * CELL} y2={GRID_ROWS * CELL}
              stroke="var(--grid-line, rgba(90, 74, 58, 0.12))"
              stroke-width="1"
            />
          {/each}
          {#each Array(GRID_ROWS + 1) as _, i}
            <line
              x1={0} y1={i * CELL}
              x2={GRID_COLS * CELL} y2={i * CELL}
              stroke="var(--grid-line, rgba(90, 74, 58, 0.12))"
              stroke-width="1"
            />
          {/each}
        </svg>

        <!-- Drag ghost (shows target position while dragging) -->
        {#if dragging}
          <div
            class="drag-ghost"
            class:invalid={!dragging.valid}
            style:left="{dragging.currentCol * CELL}px"
            style:top="{dragging.currentRow * CELL}px"
            style:width="{dragging.w * CELL}px"
            style:height="{dragging.h * CELL}px"
          ></div>
        {/if}

        <!-- Module instances -->
        {#each modules.value as instance (instance.id)}
          {@const entry = moduleRegistry.get(instance.type)}
          {@const pos = modulePixelPos(instance)}
          {#if entry}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
              class="module-wrapper"
              class:dragging={dragging?.moduleId === instance.id}
              style:left="{pos.left}px"
              style:top="{pos.top}px"
              style:width="{instance.size.w * CELL}px"
              style:height="{instance.size.h * CELL}px"
              data-module-id={instance.id}
              onpointerdown={(e) => onModulePointerDown(e, instance)}
            >
              <entry.component
                engine={instance.engine}
                moduleId={instance.id}
                connectedPorts={getConnectedPorts(instance.id)}
                onPortConnect={(portId: string) => patching.pressPort({ moduleId: instance.id, portId })}
              />

              <button
                class="module-remove"
                title="Remove module"
                onclick={() => removeModule(instance.id)}
              >&times;</button>
            </div>
          {/if}
        {/each}

        <CableLayer canvas={rackTransformEl} visible={showCables} />

        <!-- Empty state hint -->
        {#if modules.value.length === 0}
          <div class="empty-hint">
            <p>Select a module from the panel to place it on the grid.</p>
            <p class="empty-hint-sub">Modules snap to the grid. Click ports to patch cables.</p>
          </div>
        {/if}

      </div>
    </div>
  </div>

  <!-- ── Pending patch indicator ───────────────────────────────────────────── -->
  {#if patching.pending}
    <div class="patch-hint">
      Patching from <strong>{patching.pending.portId}</strong> — choose a port to connect.
      <button class="patch-cancel" onclick={() => patching.cancel()}>Cancel</button>
    </div>
  {/if}

  <SavesDialog />
  <ShareNotice />

</div>

<style>
  /* ── Reset ────────────────────────────────────────────────────────────────── */
  :global(*, *::before, *::after) { box-sizing: border-box; }
  :global(body) { margin: 0; padding: 0; overflow: hidden; background: #050c05; }

  /* ── Workspace ────────────────────────────────────────────────────────────── */
  .workspace {
    display: flex;
    flex-direction: column;
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    background: var(--rack-bg, radial-gradient(ellipse at center, #0d1a0d 0%, #080f08 60%, #050c05 100%));
    font-family: var(--label-font, 'Courier New', monospace);
    color: var(--label-color, #a89880);
  }

  /* ── Header ───────────────────────────────────────────────────────────────── */
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px;
    background: rgba(0, 0, 0, 0.6);
    border-bottom: 1px solid rgba(90, 74, 58, 0.4);
    flex-shrink: 0;
    z-index: 10;
    gap: 12px;
    position: relative;
  }

  .header-brand { display: flex; align-items: baseline; gap: 12px; min-width: 0; }
  .brand-name {
    font-size: 18px; font-weight: 600;
    color: var(--module-title-color, #c8b89a);
    letter-spacing: 0.12em; text-transform: uppercase;
  }
  .rack-name {
    font-size: 12px; color: var(--label-color, #a89880);
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }

  .header-controls { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; }

  /* Mobile-only controls row (audio + hamburger) */
  .header-controls-mobile {
    display: none;
    align-items: center;
    gap: 8px;
  }

  /* Hamburger button */
  .header-hamburger { font-size: 16px; padding: 4px 10px; }

  /* Mobile dropdown menu */
  .mobile-menu {
    position: absolute;
    top: 100%;
    right: 0;
    background: rgba(0, 0, 0, 0.95);
    border: 1px solid rgba(90, 74, 58, 0.4);
    border-top: none;
    border-radius: 0 0 6px 6px;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    z-index: 50;
    min-width: 180px;
  }

  .mobile-menu-btn { width: 100%; justify-content: flex-start; }
  .mobile-menu-select { width: 100%; }

  /* The full row of controls needs this much to leave room for the rack's name */
  @media (max-width: 1100px) {
    .header-controls-desktop { display: none !important; }
    .header-controls-mobile { display: flex; }
  }

  @media (max-width: 640px) {
    .module-browser {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      width: 100%;
      height: 40vh;
      border-right: none;
      border-top: 1px solid rgba(90, 74, 58, 0.4);
      z-index: 20;
    }
  }

  @media (min-width: 1101px) {
    .header-controls-mobile { display: none !important; }
    .header-controls-desktop { display: flex; }
  }

  .header-btn {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 11px; color: var(--label-color, #a89880);
    background: rgba(26, 18, 16, 0.8);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: 3px; padding: 4px 10px; cursor: pointer;
    text-transform: uppercase; letter-spacing: 0.08em;
    display: flex; align-items: center; gap: 6px;
    transition: border-color 0.12s, color 0.12s; white-space: nowrap;
  }
  .header-btn:hover { border-color: var(--port-glow, #7fba5c); color: var(--module-title-color, #c8b89a); }
  .header-btn.active {
    border-color: var(--knob-indicator, #7fba5c);
    color: var(--knob-indicator, #7fba5c);
    background: rgba(127, 186, 92, 0.08);
  }
  .audio-btn.audio-on { border-color: var(--knob-indicator, #7fba5c); color: var(--knob-indicator, #7fba5c); }

  .btn-led {
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--port-stroke, #5a4a3a);
    transition: background 0.15s, box-shadow 0.15s;
  }
  .btn-led.led-on { background: var(--port-glow, #7fba5c); box-shadow: 0 0 5px var(--port-glow, #7fba5c); }

  .theme-select {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 11px; color: var(--label-color, #a89880);
    background: rgba(26, 18, 16, 0.8);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: 3px; padding: 4px 8px; cursor: pointer;
    text-transform: uppercase; letter-spacing: 0.06em; outline: none;
  }
  .theme-select:focus { border-color: var(--port-glow, #7fba5c); }
  .theme-select option { background: #1a1210; }

  /* ── Main area ────────────────────────────────────────────────────────────── */
  .main { display: flex; flex: 1; overflow: hidden; }

  /* ── Module browser ───────────────────────────────────────────────────────── */
  .module-browser {
    width: 200px; flex-shrink: 0;
    background: rgba(0, 0, 0, 0.5);
    border-right: 1px solid rgba(90, 74, 58, 0.4);
    overflow-y: auto; padding: 12px 8px;
    display: flex; flex-direction: column; gap: 12px;
  }
  .module-browser::-webkit-scrollbar { width: 4px; }
  .module-browser::-webkit-scrollbar-track { background: transparent; }
  .module-browser::-webkit-scrollbar-thumb { background: var(--port-stroke, #5a4a3a); border-radius: 2px; }

  .browser-title {
    font-size: 10px; color: var(--module-title-color, #c8b89a);
    text-transform: uppercase; letter-spacing: 0.15em;
    padding-bottom: 6px; border-bottom: 1px solid rgba(90, 74, 58, 0.4);
  }
  .browser-category { display: flex; flex-direction: column; gap: 4px; }
  .category-label {
    font-size: 9px; color: var(--label-color, #a89880);
    text-transform: uppercase; letter-spacing: 0.18em; opacity: 0.6; padding: 2px 4px;
  }
  .category-modules { display: flex; flex-direction: column; gap: 3px; }

  .module-card {
    display: flex; flex-direction: column; gap: 2px;
    background: rgba(42, 31, 26, 0.6);
    border: 1px solid var(--port-stroke, #5a4a3a);
    border-radius: 4px; padding: 7px 10px; cursor: pointer; text-align: left;
    transition: border-color 0.12s, background 0.12s;
  }
  .module-card:hover { border-color: var(--port-glow, #7fba5c); background: rgba(127, 186, 92, 0.06); }
  .module-card-name {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 11px; color: var(--module-title-color, #c8b89a);
    text-transform: uppercase; letter-spacing: 0.08em;
  }
  .module-card-desc {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 9px; color: var(--label-color, #a89880);
    opacity: 0.7; line-height: 1.3; white-space: normal;
  }

  /* ── Rack viewport ────────────────────────────────────────────────────────── */
  .rack-viewport {
    flex: 1;
    position: relative;
    overflow: hidden;
    touch-action: none;
  }

  /* ── Rack canvas (grid) ───────────────────────────────────────────────────── */
  .rack-canvas {
    position: relative;
    cursor: default;
  }

  .rack-transform {
    transform-origin: 0 0;
    position: absolute;
    top: 0;
    left: 0;
  }

  .grid-lines {
    position: absolute;
    top: 0; left: 0;
    pointer-events: none;
    z-index: 0;
  }

  /* ── Drag ghost ───────────────────────────────────────────────────────────── */
  .drag-ghost {
    position: absolute;
    border: 2px dashed var(--port-glow, #7fba5c);
    border-radius: var(--panel-radius, 6px);
    background: rgba(127, 186, 92, 0.06);
    pointer-events: none;
    z-index: 90;
    transition: left 0.08s, top 0.08s;
  }
  .drag-ghost.invalid {
    border-color: #c04040;
    background: rgba(192, 64, 64, 0.08);
  }

  /* ── Module wrapper ───────────────────────────────────────────────────────── */
  .module-wrapper {
    position: absolute;
    cursor: grab;
    user-select: none;
    z-index: 1;
    padding: 4px;
  }
  .module-wrapper.dragging {
    cursor: grabbing;
    z-index: 100;
    opacity: 0.8;
  }

  /* Full-screen play views cover the cables too, where the browser has no real full screen */
  .module-wrapper:has(:global(.fs-overlay)) { z-index: 120; }

  .module-remove {
    position: absolute; top: 0; right: 0;
    width: 18px; height: 18px; border-radius: 50%;
    background: rgba(26, 18, 16, 0.9);
    border: 1px solid var(--port-stroke, #5a4a3a);
    color: var(--label-color, #a89880);
    font-size: 13px; line-height: 1;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer; opacity: 0;
    transition: opacity 0.15s, border-color 0.12s, color 0.12s;
    z-index: 10; padding: 0;
  }
  .module-wrapper:hover .module-remove { opacity: 1; }
  .module-remove:hover { border-color: #c04040; color: #c04040; }

  /* ── Empty hint ───────────────────────────────────────────────────────────── */
  .empty-hint {
    position: absolute; inset: 0;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 8px; pointer-events: none; user-select: none;
  }
  .empty-hint p {
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 13px; color: var(--label-color, #a89880); opacity: 0.4; margin: 0; text-align: center;
  }
  .empty-hint-sub { font-size: 11px !important; opacity: 0.25 !important; }

  /* ── Patch hint ───────────────────────────────────────────────────────────── */
  .patch-hint {
    position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.8);
    border: 1px solid var(--port-glow, #7fba5c);
    border-radius: 4px; padding: 6px 16px;
    font-family: var(--label-font, 'Courier New', monospace);
    font-size: 11px; color: var(--label-color, #a89880);
    box-shadow: 0 0 12px rgba(127, 255, 127, 0.15);
    pointer-events: none; z-index: 100;
  }
  .patch-cancel {
    margin-left: 8px; padding: 6px 12px; pointer-events: auto; cursor: pointer;
    font: inherit; color: inherit; background: transparent;
    border: 1px solid var(--port-stroke, #5a4a3a); border-radius: 3px;
  }
  .patch-hint strong { color: var(--port-glow, #7fba5c); }

</style>
