<script>
  import { tick } from 'svelte';
  import {
    FlaskConical,
    History,
    Plus,
    Pencil,
    Search,
    X,
    Trash2,
    ArrowLeft,
    Droplets,
    Percent,
  } from '@lucide/svelte';
  import BottleIcon from '../components/BottleIcon.svelte';
  import MainBottle from '../components/MainBottle.svelte';
  import { computeRecipeStats, mixVgPgColor, mixVgPgBg } from '../utils/ejuice.js';

  const BOTTLES_STORAGE_KEY = 'ejuice-calc:bottles';
  const BOTTLE_SIZES = [10, 30];

  const DEFAULT_CATALOG = [
    { key: 'aroma-10', bottleSize: 10, kind: 'aroma', label: 'Concentrate', ml: 10, nicMg: 0, vgPct: 0 },
    { key: 'aroma-30', bottleSize: 30, kind: 'aroma', label: 'Concentrate', ml: 30, nicMg: 0, vgPct: 0 },
    { key: 'nic-20-5050', bottleSize: 10, kind: 'nicotina', label: 'Nicotine Shot 20mg', ml: 10, nicMg: 20, vgPct: 50 },
    { key: 'nic-20-vg', bottleSize: 10, kind: 'nicotina', label: 'Nicotine Shot 20mg VG', ml: 10, nicMg: 20, vgPct: 100 },
    { key: 'nic-20-pg', bottleSize: 10, kind: 'nicotina', label: 'Nicotine Shot 20mg PG', ml: 10, nicMg: 20, vgPct: 0 },
    { key: 'nic-18-5050', bottleSize: 10, kind: 'nicotina', label: 'Nicotine Shot 18mg', ml: 10, nicMg: 18, vgPct: 50 },
    { key: 'nic-9-5050', bottleSize: 10, kind: 'nicotina', label: 'Nicotine Shot 9mg', ml: 10, nicMg: 9, vgPct: 50 },
    { key: 'pg-30', bottleSize: 30, kind: 'pg', label: 'Pure PG', ml: 30, nicMg: 0, vgPct: 0 },
    { key: 'vg-30', bottleSize: 30, kind: 'vg', label: 'Pure VG', ml: 30, nicMg: 0, vgPct: 100 },
    { key: 'base-5050-30', bottleSize: 30, kind: 'base', label: '50/50 Base', ml: 30, nicMg: 0, vgPct: 50 },
    { key: 'base-7030-30', bottleSize: 30, kind: 'base', label: '70/30 Base', ml: 30, nicMg: 0, vgPct: 70 },
  ];

  function loadCustomBottles() {
    try {
      const raw = localStorage.getItem(BOTTLES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  let { config = $bindable(null), onOpenConfigurazioni } = $props();

  let customBottles = $state(loadCustomBottles());
  let searchQuery = $state('');
  let isMobile = $state(false);
  let showAllInventory = $state(false);

  $effect(() => {
    const mq = window.matchMedia('(max-width: 1020px)');
    const sync = () => {
      isMobile = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  });

  let isBottleModalOpen = $state(false);
  let draftLabel = $state('');
  let draftSize = $state(10);
  let draftBase = $state('pg');
  let draftVgPct = $state(0);
  let draftNicMg = $state(0);
  let bottleNameInput = $state(null);

  $effect(() => {
    try {
      localStorage.setItem(BOTTLES_STORAGE_KEY, JSON.stringify(customBottles));
    } catch {
      // Ignore storage quota errors
    }
  });

  let dynamicBottleName = $derived.by(() => {
    const baseLabel =
      draftBase === 'vg'
        ? 'Pure VG'
        : draftBase === 'pg'
          ? 'Pure PG'
          : '50/50 Base';
    const nic = Math.max(0, Number(draftNicMg) || 0);
    return nic > 0
      ? `${baseLabel} ${nic}mg/ml ${draftSize}ml`
      : `${baseLabel} ${draftSize}ml`;
  });

  let catalog = $derived([...DEFAULT_CATALOG, ...customBottles]);

  function fuzzyMatch(query, text) {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const target = text.toLowerCase();
    return q.split(/\s+/).every((token) => {
      if (/^\d+(ml|mg)?$/.test(token)) {
        const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|[^0-9])${escaped}([^0-9]|$)`).test(target);
      }
      if (target.includes(token)) return true;
      let qi = 0;
      for (let ti = 0; ti < target.length && qi < token.length; ti++) {
        if (target[ti] === token[qi]) qi++;
      }
      return qi === token.length;
    });
  }

  let filteredCatalog = $derived(
    catalog.filter((item) => {
      const ratioText =
        item.vgPct === 100 ? 'VG' : item.vgPct === 0 ? 'PG' : `${item.vgPct}/${100 - item.vgPct}`;
      return fuzzyMatch(
        searchQuery,
        `${item.label} ${item.bottleSize}ml ${ratioText} ${item.kind} ${item.nicMg}mg`,
      );
    }),
  );

  let shouldCollapseInventory = $derived(
    isMobile && !showAllInventory && !searchQuery.trim() && filteredCatalog.length > 4,
  );

  let visibleCatalog = $derived(
    shouldCollapseInventory ? filteredCatalog.slice(0, 4) : filteredCatalog,
  );

  let additions = $derived(config?.additions ?? []);
  let stats = $derived(computeRecipeStats(config));

  function addBottle(template) {
    if (!config) return;
    const addition = {
      id: crypto.randomUUID(),
      bottleSize: template.bottleSize,
      kind: template.kind,
      label: template.label,
      ml: template.ml,
      nicMg: template.nicMg,
      vgPct: template.vgPct,
    };
    config.additions = [...(config.additions ?? []), addition];
  }

  function removeAddition(id) {
    if (!config) return;
    config.additions = (config.additions ?? []).filter((a) => a.id !== id);
  }

  function clearAdditions() {
    if (!config) return;
    config.additions = [];
  }

  async function openBottleModal() {
    draftLabel = '';
    draftSize = 10;
    draftBase = 'pg';
    draftVgPct = 0;
    draftNicMg = 0;
    isBottleModalOpen = true;
    await tick();
    bottleNameInput?.focus();
  }

  function closeBottleModal() {
    isBottleModalOpen = false;
  }

  function handleBaseChange(base) {
    draftBase = base;
    draftVgPct = base === 'vg' ? 100 : base === 'pg' ? 0 : 50;
  }

  function handleCreateBottle(event) {
    event.preventDefault();
    const nic = Math.max(0, Number(draftNicMg) || 0);
    const kind = nic > 0 ? 'nicotina' : draftBase;
    const label = draftLabel.trim() || dynamicBottleName;

    customBottles = [
      ...customBottles,
      {
        key: `custom-${crypto.randomUUID()}`,
        bottleSize: draftSize,
        kind,
        label,
        ml: draftSize,
        nicMg: nic,
        vgPct: draftVgPct,
      },
    ];
    closeBottleModal();
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && isBottleModalOpen) {
      closeBottleModal();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="page" class:page-wide={Boolean(config)}>
  {#if !config}
    <p class="page-eyebrow">E-Liquid Formulation</p>
    <h1 class="page-title page-title-icon">
      <FlaskConical class="icon" size={28} strokeWidth={1.5} aria-hidden="true" />
      <span>No recipe selected</span>
    </h1>
    <p class="page-status">
      Create or select a 60ml or 100ml batch to inspect the target vessel and dose components.
    </p>
    <div class="empty-actions">
      <button type="button" class="btn btn-primary btn-icon" onclick={onOpenConfigurazioni}>
        <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
        <span>Go to Recipes</span>
      </button>
    </div>
  {:else}
    <div class="head-bar">
      <button
        type="button"
        class="back-item"
        aria-label="Back to recipes"
        onclick={onOpenConfigurazioni}
      >
        <ArrowLeft size={16} strokeWidth={1.6} aria-hidden="true" />
        <span>Recipes</span>
      </button>
    </div>
    <h1 class="page-title page-title-icon">
      <FlaskConical class="icon" size={28} strokeWidth={1.5} aria-hidden="true" />
      <span>{config.name}</span>
    </h1>

    <div class="three-columns">
      <!-- Column 1: Shared inventory with fuzzy search and + button -->
      <section class="col-catalog" aria-label="Inventory">
        <div class="col-head-row">
          <h2 class="col-heading">
            <span>Inventory</span>
          </h2>
          <button
            type="button"
            class="btn btn-add btn-add-sm"
            aria-label="New bottle in inventory"
            onclick={openBottleModal}
          >
            <Plus class="icon" size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div class="search-box">
          <Search class="search-icon" size={14} strokeWidth={1.75} aria-hidden="true" />
          <input
            class="search-input"
            type="text"
            placeholder="Search bottle..."
            aria-label="Search bottle"
            bind:value={searchQuery}
          />
          {#if searchQuery}
            <button
              type="button"
              class="search-clear"
              aria-label="Clear search"
              onclick={() => (searchQuery = '')}
            >
              <X size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          {/if}
        </div>

        {#if filteredCatalog.length === 0}
          <p class="page-status">No bottles found.</p>
        {:else}
          <ul class="rows catalog-rows">
            {#each visibleCatalog as item (item.key)}
              <li class="row catalog-row">
                <button
                  type="button"
                  class="palette-item"
                  onclick={() => addBottle(item)}
                >
                  <span class="palette-icon">
                    <BottleIcon
                      size={item.bottleSize}
                      vgPct={item.vgPct}
                      nicMg={item.nicMg}
                      uniform={true}
                      whiteCap={true}
                    />
                  </span>
                  <span class="palette-info">
                    <span class="palette-title">{item.label}</span>
                    <span class="palette-sub">
                      <span>{item.bottleSize}ml</span>
                      {#if item.vgPct === 100}
                        <span class="ratio-badge badge-vg">VG</span>
                      {:else if item.vgPct === 0}
                        <span class="ratio-badge badge-pg">PG</span>
                      {:else}
                        <span
                          class="ratio-badge"
                          style={`color: ${mixVgPgColor(item.vgPct)}; background: ${mixVgPgBg(item.vgPct)};`}
                        >
                          {item.vgPct} / {100 - item.vgPct}
                        </span>
                      {/if}
                      {#if item.nicMg > 0}
                        <span class="ratio-badge badge-nic">{item.nicMg}mg/ml</span>
                      {/if}
                    </span>
                  </span>
                  <span class="btn btn-row palette-plus-btn" aria-hidden="true">
                    <Plus size={16} strokeWidth={1.6} />
                  </span>
                </button>
              </li>
            {/each}
          </ul>
          {#if isMobile && !searchQuery.trim() && filteredCatalog.length > 4}
            <button
              type="button"
              class="btn inventory-toggle"
              onclick={() => (showAllInventory = !showAllInventory)}
            >
              {showAllInventory ? 'Show less' : `Show all (${filteredCatalog.length})`}
            </button>
          {/if}
        {/if}
      </section>

      <!-- Column 2: Recipe -->
      <section class="col-history" aria-label="Recipe">
        <div class="col-head-row">
          <h2 class="col-heading">
            <History size={16} strokeWidth={1.6} aria-hidden="true" />
            <span>Recipe</span>
          </h2>
          {#if additions.length > 0}
            <button
              type="button"
              class="btn btn-clear-all"
              aria-label="Remove all components"
              onclick={clearAdditions}
            >
              <Trash2 size={16} strokeWidth={1.6} aria-hidden="true" />
            </button>
          {/if}
        </div>

        <p class="page-total">
          {#if additions.length === 0}
            Select a component from Inventory to dose into the batch.
          {:else}
            <strong>{additions.length}</strong>
            {additions.length === 1 ? 'component dosed' : 'components dosed'}
          {/if}
        </p>

        {#if additions.length > 0}
          <ul class="rows">
            {#each additions as item (item.id)}
              <li class="row history-row">
                <div class="history-content">
                  <div class="history-lead">
                    <span class="palette-icon">
                      <BottleIcon
                        size={item.bottleSize}
                        vgPct={item.vgPct}
                        nicMg={item.nicMg}
                        uniform={true}
                        whiteCap={true}
                      />
                    </span>
                    <div class="row-main">
                      <p class="row-label">{item.label}</p>
                      <p class="row-detail">
                        {item.bottleSize}ml {item.vgPct === 100 ? 'VG' : item.vgPct === 0 ? 'PG' : `${item.vgPct}/${100 - item.vgPct}`}
                        {#if item.nicMg > 0}{item.nicMg}mg/ml{/if}
                      </p>
                    </div>
                  </div>

                  <div class="history-metrics">
                    <span class="row-metric">
                      <Droplets size={13} strokeWidth={1.6} aria-hidden="true" />
                      <span>{item.ml}ml</span>
                    </span>

                    <span class="row-pct">
                      <Percent size={12} strokeWidth={1.6} aria-hidden="true" />
                      <span>{stats.usedMl > 0 ? ((item.ml / stats.usedMl) * 100).toFixed(1) : '0.0'}</span>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  class="btn btn-row history-remove"
                  aria-label={`Remove ${item.label}`}
                  onclick={() => removeAddition(item.id)}
                >
                  <Trash2 size={16} strokeWidth={1.6} aria-hidden="true" />
                </button>
              </li>
            {/each}
          </ul>
          {#if isMobile && !searchQuery.trim() && filteredCatalog.length > 4}
            <button
              type="button"
              class="btn inventory-toggle"
              onclick={() => (showAllInventory = !showAllInventory)}
            >
              {showAllInventory ? 'Show less' : `Show all (${filteredCatalog.length})`}
            </button>
          {/if}
        {/if}
      </section>

      <!-- Column 3: Target bottle without card + info -->
      <section class="col-target" aria-label="Target bottle and info">
        <div class="bottle-visual">
          <MainBottle
            size={config.totalMl}
            fillRatio={stats.fillRatio}
            vgPct={stats.vgPct}
            nicMg={stats.nicFinal}
            overflow={stats.overflow}
          />
        </div>

        <div class="bottle-info">
          <div class="info-head">
            <p class="metric-big" class:is-overflow={stats.overflow}>
              {stats.usedMl.toFixed(1)} / {config.totalMl}ml
            </p>
          </div>

          {#if stats.overflow}
            <p class="page-status page-status-error">
              Batch capacity exceeded ({config.totalMl}ml).
            </p>
          {/if}

          <dl class="info-list">
            <div class="info-row">
              <dt class="info-label">
                <span class="swatch swatch-vg" aria-hidden="true"></span>
                <span>VG</span>
                <span class="sep">/</span>
                <span class="swatch swatch-pg" aria-hidden="true"></span>
                <span>PG</span>
              </dt>
              <dd>{stats.vgPct.toFixed(0)} / {stats.pgPct.toFixed(0)}</dd>
            </div>
            <div class="info-row">
              <dt class="info-label">
                <span
                  class="swatch swatch-nic"
                  style={`opacity: ${stats.nicFinal <= 0 ? 0.15 : Math.min(0.95, 0.12 + (stats.nicFinal / 20) * 0.83)}`}
                  aria-hidden="true"
                ></span>
                <span>Nicotine</span>
              </dt>
              <dd>{stats.nicFinal.toFixed(1)} mg/ml</dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  {/if}
</div>

{#if isBottleModalOpen}
  <div
    class="modal-backdrop"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) closeBottleModal();
    }}
  >
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bottle-modal-title"
    >
      <header class="modal-head">
        <h3 class="modal-title" id="bottle-modal-title">
          <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
          <span>New bottle</span>
        </h3>
        <button
          type="button"
          class="btn btn-close"
          aria-label="Close popup"
          onclick={closeBottleModal}
        >
          <X size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </header>

      <form class="modal-form" onsubmit={handleCreateBottle}>
        <label class="field">
          <span class="field-label">Component name</span>
          <div class="underline-field">
            <Pencil class="underline-icon" size={14} strokeWidth={1.75} aria-hidden="true" />
            <input
              class="underline-input"
              type="text"
              placeholder={dynamicBottleName}
              bind:this={bottleNameInput}
              bind:value={draftLabel}
            />
          </div>
        </label>

        <div class="field">
          <span class="field-label">Size</span>
          <div class="size-grid">
            {#each BOTTLE_SIZES as size}
              <button
                type="button"
                class="size-btn"
                class:is-active={draftSize === size}
                aria-pressed={draftSize === size}
                onclick={() => (draftSize = size)}
              >
                <BottleIcon {size} vgPct={draftVgPct} nicMg={draftNicMg} selected={draftSize === size} />
                <span>{size}ml</span>
              </button>
            {/each}
          </div>
        </div>

        <div class="field">
          <span class="field-label">Carrier Ratio</span>
          <div class="kind-row">
            <button
              type="button"
              class="kind-btn"
              class:is-active={draftBase === 'vg'}
              onclick={() => handleBaseChange('vg')}
            >
              VG
            </button>
            <button
              type="button"
              class="kind-btn"
              class:is-active={draftBase === 'pg'}
              onclick={() => handleBaseChange('pg')}
            >
              PG
            </button>
            <button
              type="button"
              class="kind-btn"
              class:is-active={draftBase === '50/50'}
              onclick={() => handleBaseChange('50/50')}
            >
              50/50
            </button>
          </div>
        </div>

        <label class="field">
          <span class="field-label">Nicotine Strength (mg/ml)</span>
          <div class="underline-field">
            <Pencil class="underline-icon" size={14} strokeWidth={1.75} aria-hidden="true" />
            <input
              class="underline-input"
              type="number"
              min="0"
              max="100"
              step="1"
              bind:value={draftNicMg}
            />
          </div>
        </label>

        <div class="modal-actions">
          <button type="button" class="btn btn-cancel" onclick={closeBottleModal}>
            Cancel
          </button>
          <button type="submit" class="btn btn-primary">
            Add bottle
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<style>
  .page-wide {
    max-width: 1200px;
  }

  .head-bar {
    margin-bottom: var(--space-md);
  }

  .back-item {
    display: inline-flex;
    align-items: center;
    gap: var(--space-sm);
    height: 36px;
    padding: 0 var(--space-md);
    margin-left: calc(-1 * var(--space-md));
    border: none;
    border-radius: var(--rounded-md);
    background: transparent;
    color: var(--ash);
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;
  }

  .back-item:hover {
    background: rgba(255, 255, 255, 0.06);
    color: var(--ink);
  }

  .back-item:focus-visible {
    outline: 1px solid var(--ink);
    outline-offset: 2px;
  }

  .empty-actions {
    margin-top: var(--space-xl);
  }

  .btn-icon {
    gap: var(--space-sm);
  }

  .three-columns {
    display: grid;
    grid-template-columns: 290px minmax(0, 1fr) 300px;
    gap: 0;
    align-items: stretch;
    margin-top: var(--space-xxl);
  }

  .col-catalog {
    padding-right: var(--space-xxl);
    border-right: 1px solid var(--hairline);
  }

  .col-history {
    padding: 0 var(--space-xxl);
    border-right: 1px solid var(--hairline);
  }

  .col-target {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-xl);
    padding-left: var(--space-xxl);
  }

  .col-head-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-md);
  }

  .col-heading {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    margin: 0;
    font-size: 16px;
    line-height: 1.4;
    color: var(--ink);
  }

  .btn-add-sm {
    width: 32px;
    height: 32px;
  }

  .btn-clear-all {
    width: 32px;
    height: 32px;
    padding: 0;
    border: none;
    background: transparent;
    color: var(--ash);
  }

  .btn-clear-all:hover {
    background: rgba(255, 255, 255, 0.08);
    color: var(--ink);
  }

  .search-box {
    position: relative;
    display: flex;
    align-items: center;
    margin-top: var(--space-md);
    border-bottom: 1px solid var(--hairline);
    transition: border-color 0.15s ease;
  }

  .search-box:focus-within {
    border-bottom-color: rgba(255, 255, 255, 0.35);
  }

  .search-box :global(.search-icon) {
    position: absolute;
    left: 2px;
    color: var(--ash);
    pointer-events: none;
  }

  .search-input {
    width: 100%;
    height: 34px;
    padding: 0 26px 0 24px;
    border: none;
    background: transparent;
    color: var(--ink);
  }

  .search-input::placeholder {
    color: var(--ash);
  }

  .search-input:focus {
    outline: none;
  }

  .search-clear {
    position: absolute;
    right: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: none;
    border-radius: var(--rounded-md);
    background: transparent;
    color: var(--ash);
    cursor: pointer;
    transition: color 0.15s ease, background-color 0.15s ease;
  }

  .search-clear:hover {
    background: rgba(255, 255, 255, 0.06);
    color: var(--ink);
  }

  .catalog-rows {
    margin-top: 0;
    padding-top: var(--space-md);
  }

  .catalog-rows::before {
    display: none;
  }

  .catalog-row {
    padding: var(--space-sm) var(--space-md);
  }

  .palette-item {
    display: flex;
    align-items: center;
    gap: var(--space-md);
    width: 100%;
    padding: var(--space-xs) 0;
    border: none;
    border-radius: var(--rounded-md);
    background: transparent;
    text-align: left;
    cursor: pointer;
  }

  .palette-icon {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .palette-icon :global(.bottle-svg) {
    width: 24px;
    height: 40px;
  }

  .palette-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .palette-title {
    color: var(--ink);
  }

  .palette-sub {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 2px;
    font-size: 12px;
    color: var(--ash);
  }

  .palette-plus-btn {
    flex: none;
  }

  .palette-item:hover .palette-plus-btn {
    background: rgba(255, 255, 255, 0.08);
    color: var(--ink);
  }

  .inventory-toggle {
    width: 100%;
    margin-top: var(--space-md);
    border: none;
    background: transparent;
    color: var(--charcoal);
  }

  .inventory-toggle:hover {
    color: var(--ink);
  }

  .history-row {
    padding: var(--space-sm) var(--space-md);
  }

  .history-content {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-md);
  }

  .history-lead {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: var(--space-md);
  }

  .history-metrics {
    display: flex;
    align-items: center;
    gap: var(--space-md);
  }

  .history-remove {
    flex: none;
  }

  .row-metric {
    display: inline-flex;
    align-items: center;
    gap: var(--space-xs);
    color: var(--ink);
    white-space: nowrap;
  }

  .row-pct {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    min-width: 5ch;
    justify-content: flex-end;
    font-size: 12px;
    color: var(--ash);
  }

  .bottle-visual {
    display: flex;
    justify-content: center;
    padding: var(--space-md) 0;
  }

  .bottle-info {
    display: flex;
    flex-direction: column;
    gap: var(--space-lg);
  }

  .info-head {
    padding-bottom: var(--space-md);
    border-bottom: 1px solid var(--hairline);
  }

  .metric-big {
    margin: var(--space-xs) 0 0;
    font-size: 22px;
    line-height: 1.2;
    color: var(--ink);
  }

  .metric-big.is-overflow {
    color: var(--accent-red);
  }

  .info-list {
    margin: 0;
    display: flex;
    flex-direction: column;
  }

  .info-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-sm) 0;
    border-bottom: 1px solid var(--hairline);
  }

  .info-row:last-child {
    border-bottom: none;
  }

  .info-row dt {
    color: var(--ash);
  }

  .info-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .sep {
    color: var(--stone);
  }

  .swatch {
    width: 8px;
    height: 8px;
    border-radius: 2px;
    flex: none;
  }

  .swatch-vg {
    background: #2ee56b;
  }

  .swatch-pg {
    background: #38a8ff;
  }

  .swatch-nic {
    background: repeating-linear-gradient(
      45deg,
      #fcfdff,
      #fcfdff 2px,
      transparent 2px,
      transparent 4px
    );
    border: 1px solid var(--hairline-strong);
  }

  .info-row dd {
    margin: 0;
    color: var(--ink);
  }

  .size-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-sm);
    margin-top: var(--space-xs);
  }

  .size-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-xs);
    padding: var(--space-sm) var(--space-xs);
    border: none;
    border-radius: var(--rounded-md);
    background: var(--canvas);
    color: var(--ash);
    font-size: 12px;
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;
  }

  .size-btn:hover {
    background: rgba(255, 255, 255, 0.06);
    color: var(--ink);
  }

  .size-btn.is-active {
    background: var(--surface-elevated);
    color: var(--ink);
  }

  .kind-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-xs);
    margin-top: var(--space-xs);
  }

  .kind-btn {
    height: 34px;
    border: none;
    border-radius: var(--rounded-md);
    background: var(--canvas);
    color: var(--ash);
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;
  }

  .kind-btn:hover {
    background: rgba(255, 255, 255, 0.06);
    color: var(--ink);
  }

  .kind-btn.is-active {
    background: var(--surface-elevated);
    color: var(--ink);
  }

  @media (max-width: 1020px) {
    .three-columns {
      grid-template-columns: 1fr;
      gap: var(--space-xl);
    }

    .col-catalog,
    .col-history,
    .col-target {
      padding: 0 0 var(--space-xl);
      border-right: none;
      border-bottom: 1px solid var(--hairline);
    }

    .col-history {
      border-bottom: none;
      padding-bottom: 0;
    }

    .col-target {
      order: -1;
      flex-direction: row;
      align-items: center;
      gap: var(--space-xl);
    }

    .bottle-visual {
      padding: 0;
    }

    .bottle-visual :global(.main-bottle-svg) {
      height: 160px;
    }

    .bottle-info {
      flex: 1;
      min-width: 0;
    }
  }

  @media (max-width: 600px) {
    .col-target {
      gap: var(--space-lg);
    }

    .bottle-visual :global(.main-bottle-svg) {
      height: 140px;
    }

    .history-row {
      align-items: flex-start;
      padding: var(--space-md) var(--space-sm);
    }

    .history-content {
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-sm);
    }

    .history-metrics {
      padding-left: calc(24px + var(--space-md));
    }

    .history-remove {
      align-self: flex-start;
      width: 32px;
      height: 32px;
    }
  }
</style>
