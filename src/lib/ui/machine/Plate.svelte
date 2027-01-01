<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    name: string;
    maker?: string;
    /** Sits before the name: where sound comes in. */
    lead?: Snippet;
    /** Enamel colour, and the shapes painted over it in a 100 × 100 space. */
    paint: string;
    shapes?: { points: string; fill: string }[];
    /** Colour of the printing. */
    print?: string;
    children: Snippet;
  };
  let { name, maker, lead, paint, shapes = [], print = '#f6e9cb', children }: Props = $props();
</script>

<section class="plate" style:--paint={paint} style:--print={print} aria-label={name}>
  <svg class="enamel" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {#each shapes as shape}<polygon points={shape.points} fill={shape.fill} />{/each}
  </svg>
  {#each [18, 74, -35, 52] as turn, i}<i class="screw s{i}" style:--turn="{turn}deg"></i>{/each}
  <header>
    {@render lead?.()}
    <h2>{name}</h2>
    {#if maker}<span>{maker}</span>{/if}
  </header>
  {@render children()}
</section>

<style>
  .plate {
    position: relative;
    user-select: none;
    -webkit-user-select: none;
    padding: 20px 26px 22px;
    border-radius: 16px;
    color: var(--print);
    font-family: 'Jost Variable', 'Futura', sans-serif;
    background: var(--paint);
    /* steel edge, ink line, then one long shadow away from the low sun */
    box-shadow:
      inset 0 0 0 2px #17142b,
      inset 0 0 0 6px #b9bcc4,
      inset 2px 2px 0 7px #f5f3ea,
      inset -2px -2px 0 7px #5d6070,
      inset 0 0 0 9px #17142b,
      18px 22px 0 -2px rgb(18 14 52 / 0.42),
      34px 42px 30px -8px rgb(18 14 52 / 0.4);
  }
  .enamel {
    position: absolute;
    inset: 9px;
    width: calc(100% - 18px);
    height: calc(100% - 18px);
    border-radius: 8px;
  }
  /* late sun sliding across the gloss */
  .plate::before {
    content: '';
    position: absolute;
    inset: 9px;
    z-index: 1;
    border-radius: 8px;
    pointer-events: none;
    background: linear-gradient(118deg, rgb(255 236 190 / 0.26) 0 16%, transparent 16.4% 23%, rgb(255 236 190 / 0.14) 23.4% 27%, transparent 27.4%);
  }
  .plate > :global(*:not(.enamel):not(.screw)) { position: relative; z-index: 2; }
  header { display: flex; align-items: center; gap: 12px; padding: 0 6px; }
  h2 {
    margin: 0;
    font: 400 38px/1 'Yellowtail', cursive;
    color: #fbf6e6;
    text-shadow: 0 1px 0 #cfd2da, 0 2px 0 #8b8fa0, 1.5px 3.5px 0 #17142b, 5px 7px 0 rgb(18 14 52 / 0.35);
  }
  header > span:last-child { margin-left: auto; font-size: 9.5px; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; }
  .screw {
    position: absolute;
    z-index: 2;
    width: 11px;
    height: 11px;
    border-radius: 50%;
    border: 1.5px solid #17142b;
    background:
      linear-gradient(var(--turn), transparent 42%, #2a2838 42% 58%, transparent 58%),
      radial-gradient(circle at 32% 28%, #fff, #b4b6bf 45%, #6d7080);
  }
  .s0 { left: 14px; top: 14px; }
  .s1 { right: 14px; top: 14px; }
  .s2 { left: 14px; bottom: 14px; }
  .s3 { right: 14px; bottom: 14px; }
</style>
