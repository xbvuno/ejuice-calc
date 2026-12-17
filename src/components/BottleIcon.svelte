<script>
  /**
   * Renders one of the proportional bottle SVGs from drawing.svg.
   * Optionally shows VG (green), PG (blue), and nicotine diagonal stripes.
   */
  let {
    size = 100,
    selected = false,
    vgPct = null,
    nicMg = 0,
    uniform = false,
    whiteCap = false,
  } = $props();

  const specs = {
    10: {
      tightViewBox: '6.5 19.8 6.4 16.0',
      body: { x: 7.35, y: 27.62, w: 4.649758, h: 7.378469 },
      cap: { x: 7.35, y: 22.897581, w: 4.649758, h: 3.865976 },
      tip: 'M 9.674879,20.533828 11.999758,22.897581 H 7.35 Z',
    },
    30: {
      tightViewBox: '4.4 14.0 10.6 21.8',
      body: { x: 5.2, y: 23.48, w: 8.938258, h: 11.515032 },
      cap: { x: 5.2, y: 17.792596, w: 8.938258, h: 4.830961 },
      tip: 'M 9.669129,14.838824 14.138258,17.792596 H 5.2 Z',
    },
    60: {
      tightViewBox: '4.4 0.4 10.5 35.4',
      body: { x: 5.4, y: 10.81, w: 8.511109, h: 24.185896 },
      cap: { x: 5.4, y: 4.475855, w: 8.511109, h: 5.477702 },
      tip: 'M 9.655555,1.126652 13.911109,4.475855 H 5.4 Z',
    },
    100: {
      tightViewBox: '1.8 0.4 15.8 35.4',
      body: { x: 2.6, y: 10.81, w: 14.185181, h: 24.185896 },
      cap: { x: 2.6, y: 4.475855, w: 14.185181, h: 5.477702 },
      tip: 'M 9.692591,1.126652 16.785181,4.475855 H 2.6 Z',
    },
  };

  let spec = $derived(specs[size] ?? specs[100]);
  let viewBox = $derived(uniform ? spec.tightViewBox : '0 0 19.4 36.2');
  let hasComposition = $derived(vgPct !== null);
  let clampedVg = $derived(vgPct === null ? 0 : Math.max(0, Math.min(100, vgPct)));
  let vgHeight = $derived(spec.body.h * (clampedVg / 100));
  let pgHeight = $derived(spec.body.h - vgHeight);
  let vgY = $derived(spec.body.y + (spec.body.h - vgHeight));

  let nicOpacity = $derived(
    nicMg <= 0 ? 0 : Math.min(0.95, 0.12 + (nicMg / 20) * 0.83),
  );

  let uid = $derived(`${size}-${vgPct ?? 'x'}-${nicMg}`);
  let capPatternId = $derived(`stripes-${uid}`);
  let nicPatternId = $derived(`nic-stripes-${uid}`);
</script>

<svg
  class="bottle-svg"
  class:is-selected={selected}
  class:is-uniform={uniform}
  class:is-white-cap={whiteCap}
  {viewBox}
  aria-hidden="true"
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

  {#if hasComposition}
    {#if pgHeight > 0}
      <rect
        class="liquid-pg"
        x={spec.body.x}
        y={spec.body.y}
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
        y={spec.body.y}
        width={spec.body.w}
        height={spec.body.h}
      />
    {/if}
  {/if}

  <rect
    class="bottle-fill"
    x={spec.body.x}
    y={spec.body.y}
    width={spec.body.w}
    height={spec.body.h}
  />
  <g class="cap-group">
    {#if whiteCap}
      <rect
         class="bottle-cap-solid"
         x={spec.cap.x}
         y={spec.cap.y}
         width={spec.cap.w}
         height={spec.cap.h}
      />
      <path class="bottle-cap-solid" d={spec.tip} />
    {:else}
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
      <path class="bottle-fill" d={spec.tip} />
    {/if}
  </g>
</svg>

<style>
  .bottle-svg {
    width: 34px;
    height: 56px;
    color: var(--ash);
    transition: color 0.15s ease;
  }

  .bottle-svg.is-selected {
    color: var(--ink);
  }

  .liquid-vg {
    fill: rgba(46, 229, 107, 0.65);
    stroke: none;
  }

  .liquid-pg {
    fill: rgba(56, 168, 255, 0.65);
    stroke: none;
  }

  .bottle-fill {
    fill: rgba(194, 194, 194, 0.1);
    stroke: currentColor;
    stroke-width: 0.211667;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .bottle-svg.is-uniform .bottle-fill,
  .bottle-svg.is-uniform .bottle-stroke,
  .bottle-svg.is-uniform .bottle-cap-solid {
    vector-effect: non-scaling-stroke;
    stroke-width: 1px;
  }

  .bottle-cap-solid {
    fill: #fcfdff;
    stroke: none;
  }

  .bottle-svg.is-white-cap .bottle-fill {
    stroke: none;
  }

  .bottle-cap-bg {
    fill: rgba(194, 194, 194, 0.14);
    stroke: none;
  }

  .bottle-stroke {
    stroke: currentColor;
    stroke-width: 0.211667;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
