const SEUIL_GLISSEMENT_PX = 40

export const indexVoisin = (index: number, pas: number, total: number): number => (index + pas + total) % total

export const pasDeLaTouche = (touche: string): -1 | 0 | 1 =>
  touche === 'ArrowRight' ? 1 : touche === 'ArrowLeft' ? -1 : 0

/** Glisser vers la gauche montre la photo suivante. */
export function pasDuGlissement(departX: number, finX: number): -1 | 0 | 1 {
  const ecart = departX - finX
  if (Math.abs(ecart) < SEUIL_GLISSEMENT_PX) return 0
  return ecart > 0 ? 1 : -1
}
