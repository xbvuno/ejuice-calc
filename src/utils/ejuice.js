export function computeRecipeStats(recipe) {
  if (!recipe) return null;

  const additions = recipe.additions ?? [];
  let usedMl = 0;
  let vgMl = 0;
  let totalNicMg = 0;

  for (const item of additions) {
    const ml = Math.max(0, Number(item.ml) || 0);
    const vgRatio = Math.max(0, Math.min(100, Number(item.vgPct) || 0)) / 100;
    const nicMgPerMl = Math.max(0, Number(item.nicMg) || 0);

    usedMl += ml;
    vgMl += ml * vgRatio;
    totalNicMg += ml * nicMgPerMl;
  }

  const vgPct = usedMl > 0 ? (vgMl / usedMl) * 100 : 0;
  const pgPct = usedMl > 0 ? 100 - vgPct : 0;

  return {
    usedMl,
    vgPct,
    pgPct,
    nicFinal: usedMl > 0 ? totalNicMg / usedMl : 0,
    fillRatio: recipe.totalMl > 0 ? usedMl / recipe.totalMl : 0,
    overflow: usedMl > recipe.totalMl,
  };
}

export function mixVgPgColor(vgPct) {
  const t = Math.max(0, Math.min(100, vgPct)) / 100;
  // VG #2ee56b (46, 229, 107) <-> PG #38a8ff (56, 168, 255)
  const r = Math.round(56 + (46 - 56) * t);
  const g = Math.round(168 + (229 - 168) * t);
  const b = Math.round(255 + (107 - 255) * t);
  return `rgb(${r}, ${g}, ${b})`;
}

export function mixVgPgBg(vgPct) {
  const t = Math.max(0, Math.min(100, vgPct)) / 100;
  const r = Math.round(56 + (46 - 56) * t);
  const g = Math.round(168 + (229 - 168) * t);
  const b = Math.round(255 + (107 - 255) * t);
  return `rgba(${r}, ${g}, ${b}, 0.22)`;
}
