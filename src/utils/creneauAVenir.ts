/**
 * Plan recette 2.10 — même règle que l'application mobile (reservation_screen.dart) :
 * aujourd'hui, seules les heures après l'heure en cours sont proposées (à 16 h 59,
 * 17 h l'est encore ; à 17 h 00, plus). Pas de préavis : le serveur exige
 * seulement une date dans le futur.
 */
export const MESSAGE_HEURE_PASSEE = 'Cette heure est déjà passée : choisissez une heure à venir.'

/** Instant envoyé au serveur pour le jour choisi et une heure « HH:MM » (heure de l'appareil). */
export function instantVisite(jour: Date, heure: string): Date {
  const [h, m] = heure.split(':').map(Number)
  const dt = new Date(jour)
  dt.setHours(h, m, 0, 0)
  return dt
}

export function estCreneauAVenir(date: Date, maintenant: number = Date.now()): boolean {
  return date.getTime() > maintenant
}
