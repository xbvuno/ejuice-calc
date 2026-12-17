<script>
  /**
   * Displays the main target bottle (60 ml or 100 ml) using the exact
   * proportional geometry from drawing.svg, with live VG (green),
   * PG (blue), and nicotine diagonal stripe opacity overlay.
   */
  let {
    size = 60,
    fillRatio = 0,
    vgPct = 50,
    nicMg = 0,
    overflow = false,
  } = $props();

  const specs = {
    60: {
      viewBox: '0 0 14.5 34.5',
      body: { x: 2.994445, y: 10.0, w: 8.511109, h: 24.185896 },
      cap: { x: 2.994445, y: 3.665855, w: 8.511109, h: 5.477702 },
      tip: 'M 7.25,0.316652 11.505554,3.665855 H 2.994445 Z',
    },
    100: {
      viewBox: '0 0 20.2 34.5',
      body: { x: 3.007409, y: 10.0, w: 14.185181, h: 24.185896 },
      cap: { x: 3.007409, y: 3.665855, w: 14.185181, h: 5.477702 },
      tip: 'M 10.1,0.316652 17.19259,3.665855 H 3.007409 Z',
    },
  };

  let spec = $derived(specs[size] ?? specs[60]);
  let clampedRatio = $derived(Math.max(0, Math.min(1, fillRatio)));
  let fillHeight = $derived(spec.body.h * clampedRatio);
  let fillY = $derived(spec.body.y + (spec.body.h - fillHeight));

  let clampedVg = $derived(Math.max(0, Math.min(100, vgPct)));
  let vgHeight = $derived(fillHeight * (clampedVg / 100));
  let pgHeight = $derived(fillHeight - vgHeight);
  let vgY = $derived(spec.body.y + (spec.body.h - vgHeight));

  // Nicotine opacity scales from 0.12 (trace) to 0.95 (20+ mg/ml)
  let nicOpacity = $derived(
    nicMg <= 0 ? 0 : Math.min(0.95, 0.12 + (nicMg / 20) * 0.83),
  );

  let capPatternId = $derived(`main-stripes-${size}`);
  let nicPatternId = $derived(`main-nic-stripes-${size}`);
</script>

<svg
  class="main-bottle-svg"
  class:is-overflow={overflow}
  viewBox={spec.viewBox}
  aria-label={`Target bottle ${size} ml`}
>
  <defs>
    <pattern
      id={capPatternId}
      patternUnits="userSpaceOnUse"
      width="0.5"
      height="0.2"
    >
      <rect x="0" y="-0.1" width="0.2" height="0.4" fill="currentColor" />
    </pattern>

    <pattern
      id={nicPatternId}
      patternUnits="userSpaceOnUse"
      width="1.2"
      height="1.2"
      patternTransform="rotate(45)"
    >
      <rect x="0" y="0" width="0.42" height="1.2" fill="#fcfdff" />
    </pattern>
  </defs>

  {#if fillHeight > 0}
    {#if pgHeight > 0}
      <rect
        class="liquid-pg"
        x={spec.body.x}
        y={fillY}
        width={spec.body.w}
        height={pgHeight}
      />
    {/if}

    {#if vgHeight > 0}
      <rect
        class="liquid-vg"
        x={spec.body.x}
        y={vgY}
        width={spec.body.w}
        height={vgHeight}
      />
    {/if}

    {#if nicOpacity > 0}
      <rect
        fill="url(#{nicPatternId})"
        fill-opacity={nicOpacity}
        x={spec.body.x}
        y={fillY}
        width={spec.body.w}
        height={fillHeight}
      />
    {/if}
  {/if}

  <rect
    class="bottle-body"
    x={spec.body.x}
    y={spec.body.y}
    width={spec.body.w}
    height={spec.body.h}
  />

  <g>
    <rect
      class="bottle-cap-bg"
      x={spec.cap.x}
      y={spec.cap.y}
      width={spec.cap.w}
      height={spec.cap.h}
    />
    <rect
      fill="url(#{capPatternId})"
      class="bottle-stroke"
      x={spec.cap.x}
      y={spec.cap.y}
      width={spec.cap.w}
      height={spec.cap.h}
    />
    <path class="bottle-body" d={spec.tip} />
  </g>
</svg>

<style>
  .main-bottle-svg {
    height: 270px;
    width: auto;
    color: #b7b7b7;
  }

  .main-bottle-svg.is-overflow {
    color: var(--accent-red);
  }

  .liquid-vg {
    fill: rgba(46, 229, 107, 0.62);
    stroke: none;
    transition: height 0.2s ease, y 0.2s ease;
  }

  .liquid-pg {
    fill: rgba(56, 168, 255, 0.62);
    stroke: none;
    transition: height 0.2s ease, y 0.2s ease;
  }

  .bottle-body {
    fill: rgba(194, 194, 194, 0.08);
    stroke: currentColor;
    stroke-width: 0.211667;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .bottle-cap-bg {
    fill: rgba(194, 194, 194, 0.12);
    stroke: none;
  }

  .bottle-stroke {
    stroke: currentColor;
    stroke-width: 0.211667;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
