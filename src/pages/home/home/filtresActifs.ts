export function unFiltreEstActif(f: {
  transaction: string; type: string; search: string; minVal: number | null; maxVal: number | null
}): boolean {
  return Boolean(f.transaction || f.type || f.search.trim() || f.minVal != null || f.maxVal != null)
}
