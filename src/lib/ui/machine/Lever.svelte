<script lang="ts">
  import { FEEL } from '$lib/rack/motion.js';
  import { knock, Moving } from './moving.svelte.js';

  type Props = {
    on: boolean;
    label: string;
    off: string;
    held: string;
    /** A spring pulls it back up the moment it's let go. */
    springs?: boolean;
    onChange: (on: boolean) => void;
  };
  let { on, label, off, held, springs = false, onChange }: Props = $props();

  const TRAVEL = 68; // from the middle to either end
  const arm = new Moving(() => (on ? 1 : -1), FEEL.lever); // 1 is pulled down
  $effect(() => arm.send(on ? 1 : -1));

  const ball = $derived({ y: TRAVEL * arm.at, r: 21 + 3.5 * (1 - Math.abs(arm.at)) });
  let grip: { id: number; from: number; y: number; moved: boolean } | null = null;
  let svg: SVGSVGElement;

  function throwIt() {
    knock(22);
    onChange(!on);
  }
  /** One with a spring follows the hand: down while it's held, and never otherwise. */
  function hold(pulled: boolean) {
    if (pulled !== on) throwIt();
  }
  function down(e: PointerEvent) {
    if (springs) {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return hold(true);
    }
    grip = { id: e.pointerId, from: arm.at, y: e.clientY, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (grip?.id !== e.pointerId) return;
    const pixels = (e.clientY - grip.y) * (232 / svg.getBoundingClientRect().height);
    if (Math.abs(pixels) > 4) grip.moved = true;
    const at = Math.max(-1, Math.min(1, grip.from + pixels / TRAVEL));
    // Past the middle the spring takes over and it throws itself
    if (on ? at < 0 : at > 0) {
      grip = null;
      throwIt();
    } else if (grip.moved) arm.place(at);
  }
  function up(e: PointerEvent) {
    if (springs) return hold(false);
    if (grip?.id !== e.pointerId) return;
    if (grip.moved) arm.send(on ? 1 : -1); // let go too early: it falls back
    else if (e.type === 'pointerup') throwIt();
    grip = null;
  }
  function key(e: KeyboardEvent) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (!springs) throwIt();
    else if (!e.repeat) hold(true);
  }
  function release() {
    if (springs) hold(false);
  }
</script>

<div
  class="lever"
  role="switch"
  tabindex="0"
  aria-checked={on}
  aria-label={label}
  onpointerdown={down}
  onpointermove={move}
  onpointerup={up}
  onpointercancel={up}
  onkeydown={key}
  onkeyup={release}
  onblur={release}
>
  <svg bind:this={svg} viewBox="-45 -115 90 232" aria-hidden="true">
    <defs>
      <linearGradient id="lever-chrome" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#f7f6f0" /><stop offset=".2" stop-color="#a9adbb" /><stop offset=".45" stop-color="#fff" />
        <stop offset=".62" stop-color="#8b8fa1" /><stop offset=".85" stop-color="#d3d5dc" /><stop offset="1" stop-color="#6d7184" />
      </linearGradient>
      <linearGradient id="lever-arm" gradientUnits="userSpaceOnUse" x1="-8" x2="8">
        <stop offset="0" stop-color="#8a8ea0" /><stop offset=".35" stop-color="#fff" /><stop offset=".7" stop-color="#7b7f92" /><stop offset="1" stop-color="#b9bcc7" />
      </linearGradient>
      <radialGradient id="lever-ball" cx=".34" cy=".28" r=".8">
        <stop offset="0" stop-color="#ff8d6b" /><stop offset=".3" stop-color="#dc2f26" /><stop offset=".75" stop-color="#9c1420" /><stop offset="1" stop-color="#5e0a1c" />
      </radialGradient>
    </defs>
    <rect x="-20" y="-88" width="50" height="190" rx="25" class="shade" />
    <rect x="-24" y="-95" width="48" height="190" rx="24" fill="url(#lever-chrome)" class="ink" />
    <rect x="-7" y="-80" width="14" height="160" rx="7" fill="#17142b" />
    <g transform="translate(13 16)" class="shade">
      <path d="M-5 0 L-7 {ball.y} L7 {ball.y} L5 0Z" /><circle cy={ball.y} r={ball.r} />
    </g>
    <path d="M-5 0 L-7 {ball.y} L7 {ball.y} L5 0Z" fill="url(#lever-arm)" class="ink" />
    <circle r="7" fill="#8a8ea0" class="ink" />
    <circle cy={ball.y} r={ball.r} fill="url(#lever-ball)" class="ink" />
    <ellipse cx={-ball.r * 0.34} cy={ball.y - ball.r * 0.42} rx={ball.r * 0.28} ry={ball.r * 0.16} fill="#ffe9dc" transform="rotate(-32 {-ball.r * 0.34} {ball.y - ball.r * 0.42})" />
    <text y="-102" class:lit={!on}>{off}</text>
    <text y="113" class:lit={on}>{held}</text>
  </svg>
</div>

<style>
  .lever { width: var(--lever, 114px); cursor: grab; touch-action: none; outline: none; }
  .lever:active { cursor: grabbing; }
  svg { display: block; width: 100%; overflow: visible; }
  .ink { stroke: #17142b; stroke-width: 2; stroke-linejoin: round; }
  .shade { fill: rgb(18 14 52 / 0.4); }
  .lever:focus-visible rect { stroke: var(--accent, #ffae2e); }
  text { fill: var(--print); font-size: 11px; font-weight: 500; letter-spacing: 0.1em; text-anchor: middle; text-transform: uppercase; }
  text.lit { font-weight: 700; }
</style>
