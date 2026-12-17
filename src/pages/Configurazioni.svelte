<script>
  import { tick } from 'svelte';
  import { Plus, Pencil, Trash2, X, ArrowRight, FlaskConical } from '@lucide/svelte';
  import BottleIcon from '../components/BottleIcon.svelte';
  import MainBottle from '../components/MainBottle.svelte';
  import { computeRecipeStats, mixVgPgColor, mixVgPgBg } from '../utils/ejuice.js';

  const TARGET_VOLUMES = [60, 100];

  let {
    configs = $bindable([]),
    activeId = $bindable(null),
    onOpenDosaggio,
  } = $props();

  let isModalOpen = $state(false);
  let editingId = $state(null);
  let draftName = $state('');
  let draftVolume = $state(60);
  let nameInput = $state(null);

  let defaultName = $derived.by(() => {
    const existing = new Set(
      configs
        .filter((c) => c.id !== editingId)
        .map((c) => c.name.trim().toLowerCase()),
    );
    const base = 'New recipe';
    if (!existing.has(base.toLowerCase())) return base;

    let n = 2;
    while (existing.has(`${base} (${n})`.toLowerCase())) {
      n += 1;
    }
    return `${base} (${n})`;
  });

  async function openCreateModal() {
    editingId = null;
    draftName = '';
    draftVolume = 60;
    isModalOpen = true;
    await tick();
    nameInput?.focus();
  }

  async function openEditModal(event, item) {
    event.stopPropagation();
    editingId = item.id;
    draftName = item.name;
    draftVolume = item.totalMl;
    isModalOpen = true;
    await tick();
    nameInput?.focus();
  }

  function closeModal() {
    isModalOpen = false;
    editingId = null;
  }

  function handleSubmit(event) {
    event.preventDefault();
    const name = draftName.trim() || defaultName;

    if (editingId) {
      configs = configs.map((c) =>
        c.id === editingId ? { ...c, name, totalMl: draftVolume } : c,
      );
      closeModal();
      return;
    }

    const newConfig = {
      id: crypto.randomUUID(),
      name,
      totalMl: draftVolume,
      additions: [],
    };

    configs = [...configs, newConfig];
    activeId = newConfig.id;
    closeModal();
  }

  function selectConfig(id) {
    activeId = id;
    onOpenDosaggio?.();
  }

  function removeConfig(event, id) {
    event.stopPropagation();
    configs = configs.filter((c) => c.id !== id);
    if (activeId === id) {
      activeId = configs[0]?.id ?? null;
    }
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && isModalOpen) {
      closeModal();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="page">
  <div class="page-head-row">
    <h1 class="page-title page-title-icon">
      <FlaskConical class="icon" size={28} strokeWidth={1.5} aria-hidden="true" />
      <span>Recipes</span>
    </h1>

    <button
      type="button"
      class="btn btn-add"
      aria-label="New recipe"
      onclick={openCreateModal}
    >
      <Plus class="icon" size={18} strokeWidth={2} aria-hidden="true" />
    </button>
  </div>

  <p class="page-total">
    {#if configs.length === 0}
      No recipes saved
    {:else}
      <strong>{configs.length}</strong>
      {configs.length === 1 ? 'recipe' : 'recipes'}
    {/if}
  </p>

  {#if configs.length > 0}
    <ul class="rows">
      {#each configs as item (item.id)}
        {@const preview = computeRecipeStats(item)}
        <li class="row">
          <button
            type="button"
            class="row-trigger"
            onclick={() => selectConfig(item.id)}
          >
            <span class="row-bottle">
              <MainBottle
                size={item.totalMl}
                fillRatio={preview.fillRatio}
                vgPct={preview.vgPct}
                nicMg={preview.nicFinal}
                overflow={preview.overflow}
              />
            </span>
            <div class="row-main">
              <p class="row-label">{item.name}</p>
              <p class="row-detail">
                {preview.usedMl.toFixed(0)}/{item.totalMl}ml, {(item.additions ?? []).length} {(item.additions ?? []).length === 1 ? 'component' : 'components'}
              </p>
              <div class="row-stats">
                {#if preview.usedMl === 0}
                  <span class="ratio-badge badge-nic">0 / 0</span>
                {:else if Math.round(preview.vgPct) === 100}
                  <span class="ratio-badge badge-vg">VG</span>
                {:else if Math.round(preview.vgPct) === 0}
                  <span class="ratio-badge badge-pg">PG</span>
                {:else}
                  <span
                    class="ratio-badge"
                    style={`color: ${mixVgPgColor(preview.vgPct)}; background: ${mixVgPgBg(preview.vgPct)};`}
                  >
                    {preview.vgPct.toFixed(0)} / {preview.pgPct.toFixed(0)}
                  </span>
                {/if}
                <span class="ratio-badge badge-nic">{preview.nicFinal.toFixed(1)} mg/ml</span>
              </div>
            </div>
          </button>

          <div class="row-actions">
            <button
              type="button"
              class="btn btn-row"
              aria-label={`Edit ${item.name}`}
              onclick={(e) => openEditModal(e, item)}
            >
              <Pencil size={15} strokeWidth={1.6} aria-hidden="true" />
            </button>
            <button
              type="button"
              class="btn btn-row"
              aria-label={`Open ${item.name}`}
              onclick={() => selectConfig(item.id)}
            >
              <ArrowRight size={16} strokeWidth={1.6} aria-hidden="true" />
            </button>
            <button
              type="button"
              class="btn btn-row"
              aria-label={`Delete ${item.name}`}
              onclick={(e) => removeConfig(e, item.id)}
            >
              <Trash2 size={16} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</div>

{#if isModalOpen}
  <div
    class="modal-backdrop"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) closeModal();
    }}
  >
    <div
      class="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <header class="modal-head">
        <h3 class="modal-title" id="modal-title">
          {#if editingId}
            <Pencil size={18} strokeWidth={1.75} aria-hidden="true" />
            <span>Edit recipe</span>
          {:else}
            <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
            <span>Add recipe</span>
          {/if}
        </h3>
        <button
          type="button"
          class="btn btn-close"
          aria-label="Close popup"
          onclick={closeModal}
        >
          <X size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </header>

      <form class="modal-form" onsubmit={handleSubmit}>
        <label class="field">
          <span class="field-label">Recipe name</span>
          <div class="underline-field">
            <Pencil class="underline-icon" size={14} strokeWidth={1.75} aria-hidden="true" />
            <input
              class="underline-input"
              type="text"
              placeholder={defaultName}
              bind:this={nameInput}
              bind:value={draftName}
            />
          </div>
        </label>

        <div class="field">
          <span class="field-label">Batch volume</span>
          <div class="target-grid">
            {#each TARGET_VOLUMES as vol}
              <button
                type="button"
                class="target-btn"
                class:is-active={draftVolume === vol}
                aria-pressed={draftVolume === vol}
                onclick={() => (draftVolume = vol)}
              >
                <BottleIcon size={vol} selected={draftVolume === vol} />
                <span>{vol}ml</span>
              </button>
            {/each}
          </div>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn btn-cancel" onclick={closeModal}>
            Cancel
          </button>
          <button type="submit" class="btn btn-primary">
            {editingId ? 'Save changes' : 'Create recipe'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<style>
  .page-head-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-lg);
  }

  .page-head-row .page-title {
    margin: 0;
  }

  .page-total {
    margin-top: var(--space-xl);
  }

  .row {
    align-items: stretch;
    min-height: 156px;
    padding: var(--space-xl) var(--space-md);
  }

  .row-trigger {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: flex-end;
    justify-content: flex-start;
    gap: var(--space-lg);
    padding: var(--space-xs) var(--space-sm);
    border: none;
    background: transparent;
    text-align: left;
    cursor: pointer;
  }

  .row-bottle {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 52px;
  }

  .row-bottle :global(.main-bottle-svg) {
    height: 96px;
    width: auto;
  }

  .row-stats {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: var(--space-sm);
    font-size: 12px;
    color: var(--charcoal);
  }

  .row-actions {
    flex: none;
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 2px;
  }

  .target-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-md);
    margin-top: var(--space-xs);
  }

  .target-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-sm);
    padding: var(--space-lg) var(--space-md);
    border: none;
    border-radius: var(--rounded-md);
    background: var(--canvas);
    color: var(--ash);
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;
  }

  .target-btn:hover {
    background: rgba(255, 255, 255, 0.06);
    color: var(--ink);
  }

  .target-btn.is-active {
    background: var(--surface-elevated);
    color: var(--ink);
  }

  @media (max-width: 600px) {
    .row {
      min-height: 128px;
      padding: var(--space-lg) var(--space-sm);
    }

    .row-trigger {
      gap: var(--space-md);
      padding: 0;
    }

    .row-bottle {
      width: 40px;
    }

    .row-bottle :global(.main-bottle-svg) {
      height: 76px;
    }

    .btn-row {
      width: 32px;
      height: 32px;
    }
  }
</style>
