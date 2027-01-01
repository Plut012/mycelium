<script lang="ts">
  type Props = { lit: boolean; label: string; colour?: 'red' | 'green' | 'amber'; size?: number };
  let { lit, label, colour = 'red', size = 26 }: Props = $props();
</script>

<span class="lamp {colour}" class:lit style:--lamp="{size}px" role="img" aria-label="{label} lamp, {lit ? 'on' : 'off'}"></span>

<style>
  .lamp {
    --dark: #5a0f1c; --glass: #ff4a35; --hot: #ffd9b8;
    display: block;
    flex: none;
    width: var(--lamp);
    height: var(--lamp);
    border-radius: 50%;
    border: 2px solid #17142b;
    background:
      radial-gradient(circle at 33% 28%, rgb(255 255 255 / 0.75) 0 7%, transparent 13%),
      radial-gradient(circle, var(--dark) 0 52%, #17142b 54% 60%, transparent 61%),
      conic-gradient(from -45deg, #fff, #8b8fa1 25%, #e5e5e2 50%, #666a7e 75%, #fff);
    box-shadow: 4px 5px 0 rgb(18 14 52 / 0.4);
    transition: box-shadow 0.18s;
  }
  .green { --dark: #0d4634; --glass: #35d68c; --hot: #e2ffd9; }
  .amber { --dark: #6b3a08; --glass: #ffae2e; --hot: #fff3c4; }
  .lit {
    background:
      radial-gradient(circle at 36% 32%, #fff 0 6%, transparent 14%),
      radial-gradient(circle, var(--hot) 0 14%, var(--glass) 42% 52%, #17142b 54% 60%, transparent 61%),
      conic-gradient(from -45deg, #fff, #8b8fa1 25%, #e5e5e2 50%, #666a7e 75%, #fff);
    box-shadow: 4px 5px 0 rgb(18 14 52 / 0.4), 0 0 16px 3px color-mix(in srgb, var(--glass) 55%, transparent);
  }
</style>
