<script lang="ts">
  type Props = { label: string; plugged?: boolean; cable?: string; el?: HTMLElement };
  let { label, plugged = false, cable = '#f08bb4', el = $bindable() }: Props = $props();
</script>

<span class="jack"><i bind:this={el} class:plugged style:--cable={cable}></i>{label}</span>

<style>
  .jack { display: inline-flex; align-items: center; gap: 7px; font-size: 11px; font-weight: 600; letter-spacing: 0.14em; text-transform: uppercase; }
  i {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 2px solid #17142b;
    background:
      radial-gradient(circle, #17142b 0 32%, #8b8fa1 34% 44%, transparent 45%),
      conic-gradient(from -45deg, #fff, #8b8fa1 25%, #e5e5e2 50%, #666a7e 75%, #fff);
    box-shadow: 4px 5px 0 rgb(18 14 52 / 0.4);
  }
  i.plugged {
    background:
      radial-gradient(circle at 36% 30%, rgb(255 255 255 / 0.6) 0 9%, transparent 16%),
      radial-gradient(circle, var(--cable) 0 46%, #17142b 48% 54%, transparent 55%),
      conic-gradient(from -45deg, #fff, #8b8fa1 25%, #e5e5e2 50%, #666a7e 75%, #fff);
  }
</style>
