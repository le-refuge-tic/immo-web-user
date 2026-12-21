/**
 * Plan recette 2.10 — décision du 21/12 : une demande de visite laisse au moins
 * 2 heures au propriétaire. Même règle que le serveur
 * (immo-backend/src/visites/preavis-visite.util.ts), qui la vérifie aussi.
 */
export const PREAVIS_VISITE_MS = 2 * 60 * 60 * 1000

export const MESSAGE_PREAVIS_VISITE = 'Choisissez un créneau au moins 2 heures à l’avance.'

/** Instant envoyé au serveur pour le jour choisi et une heure « HH:MM » (heure de l'appareil). */
export function instantVisite(jour: Date, heure: string): Date {
  const [h, m] = heure.split(':').map(Number)
  const dt = new Date(jour)
  dt.setHours(h, m, 0, 0)
  return dt
}

export function respectePreavisVisite(date: Date, maintenant: number = Date.now()): boolean {
  return date.getTime() - maintenant >= PREAVIS_VISITE_MS
}
