<script>
  import Configurazioni from './pages/Configurazioni.svelte';
  import Dosaggio from './pages/Dosaggio.svelte';

  const STORAGE_KEY = 'ejuice-calc:configs';

  function loadConfigs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.map((c) => ({
            additions: [],
            ...c,
          }))
        : [];
    } catch {
      return [];
    }
  }

  // SPA state: Recipes is the first page mounted, with no default recipes
  const initialConfigs = loadConfigs();
  let activePage = $state('configurazioni');
  let configs = $state(initialConfigs);
  let activeId = $state(initialConfigs[0]?.id ?? null);

  let activeIndex = $derived(configs.findIndex((c) => c.id === activeId));

  $effect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(configs));
    } catch {
      // Ignore storage quota errors
    }
  });

  $effect(() => {
    const isRecipes = activePage === 'configurazioni';
    const intro = document.getElementById('seo-intro');
    const footer = document.getElementById('seo-footer');
    if (intro) intro.hidden = !isRecipes;
    if (footer) footer.hidden = !isRecipes;
  });
</script>

{#if activePage === 'configurazioni'}
  <Configurazioni
    bind:configs
    bind:activeId
    onOpenDosaggio={() => (activePage = 'dosaggio')}
  />
{:else if activePage === 'dosaggio'}
  {#if activeIndex >= 0}
    <Dosaggio
      bind:config={configs[activeIndex]}
      onOpenConfigurazioni={() => (activePage = 'configurazioni')}
    />
  {:else}
    <Dosaggio
      config={null}
      onOpenConfigurazioni={() => (activePage = 'configurazioni')}
    />
  {/if}
{/if}
