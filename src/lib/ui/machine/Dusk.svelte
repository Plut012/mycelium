<script lang="ts">
  // A painted evening, in flat colour with ink lines. Placed by hand, so it never changes.
  const stars = [[40,60],[430,210],[330,190],[420,95],[520,40],[610,170],[700,80],[820,40],[905,215],[1010,70],[1130,330],[1330,300],[1450,60],[1540,190],[60,400],[1250,90],[470,270],[760,270],[1400,400],[200,380]];
  const pine = (x: number, base: number, h: number) => {
    const w = h * 0.19;
    const steps = [0, 0.2, 0.17, 0.42, 0.36, 0.68, 0.6, 1];
    const widths = [0, 0.4, 0.22, 0.66, 0.4, 0.86, 0.55, 1];
    const right = steps.map((s, i) => `${x + w * widths[i]},${base - h + h * s}`);
    const left = steps.map((s, i) => `${x - w * widths[i]},${base - h + h * s}`).reverse();
    return [...right, ...left].join(' ');
  };
  const pines = [[60,900,330],[130,905,230],[215,910,290],[300,915,170],[1290,905,210],[1370,900,300],[1455,905,240],[1540,900,350]];
</script>

<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <rect width="1600" height="900" fill="#20205f" />
  <path d="M0 190 Q400 130 820 200 T1600 170 V900 H0Z" fill="#2c3088" />
  <path d="M0 360 Q500 300 900 370 T1600 330 V900 H0Z" fill="#3f46ad" />
  <path d="M0 510 Q420 470 860 520 T1600 490 V900 H0Z" fill="#6462c6" />
  <path d="M0 620 Q500 590 900 625 T1600 605 V900 H0Z" fill="#a67fd0" />
  <path d="M0 705 Q480 685 980 710 T1600 695 V900 H0Z" fill="#ec9dc0" />
  {#each stars as [x, y], i}
    <path d="M{x} {y - 7} L{x + 1.6} {y - 1.6} L{x + 7} {y} L{x + 1.6} {y + 1.6} L{x} {y + 7} L{x - 1.6} {y + 1.6} L{x - 7} {y} L{x - 1.6} {y - 1.6}Z" fill="#fff4d6" opacity={i % 3 ? 0.75 : 1} />
  {/each}
  <g transform="translate(205 205) rotate(-18)" stroke="#17142b" stroke-width="3">
    <path d="M-175 0 A175 40 0 0 1 175 0" fill="none" stroke="#17142b" stroke-width="21" />
    <path d="M-175 0 A175 40 0 0 1 175 0" fill="none" stroke="#f3d9a4" stroke-width="15" />
    <circle r="92" fill="#eda35a" />
    <g clip-path="circle(90px)" stroke="none">
      <path d="M-95 -58 Q0 -38 95 -58 V-34 Q0 -14 -95 -34Z" fill="#f6cf8d" />
      <path d="M-95 -4 Q0 16 95 -4 V16 Q0 38 -95 16Z" fill="#d9763c" />
      <path d="M-95 44 Q0 64 95 44 V60 Q0 82 -95 60Z" fill="#f6cf8d" />
      <path d="M30 -95 A100 100 0 0 1 30 95 A130 130 0 0 0 30 -95Z" fill="#7c2f4d" opacity=".45" />
    </g>
    <path d="M-175 0 A175 40 0 0 0 175 0" fill="none" stroke="#17142b" stroke-width="21" />
    <path d="M-175 0 A175 40 0 0 0 175 0" fill="none" stroke="#f3d9a4" stroke-width="15" />
  </g>
  <path d="M0 790 L120 735 L240 775 L390 700 L560 785 L720 745 L900 800 L1080 730 L1240 780 L1400 710 L1600 785 V900 H0Z" fill="#5a4aa6" />
  {#each pines as [x, base, h]}<polygon points={pine(x, base, h)} fill="#1d2b76" stroke="#17142b" stroke-width="2.5" stroke-linejoin="round" />{/each}
</svg>

<style>
  svg { position: fixed; inset: 0; width: 100%; height: 100%; }
</style>
