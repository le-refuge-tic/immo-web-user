/**
 * Sans timeout, une requête lente (ex: réveil à froid du serveur) laisse
 * un bouton en chargement indéfiniment — l'utilisateur croit l'app plantée
 * alors qu'elle attend juste une réponse qui ne viendra jamais assez vite.
 * 30s laisse le temps à un cold start tout en garantissant un retour.
 */
export const DELAI_DEFAUT = 30_000

/**
 * Le cold start Render free tier (~50s) peut dépasser les 30s par défaut sur
 * les mutations (POST/PATCH/DELETE), causant des échecs apparents alors que
 * la requête a en fait abouti côté serveur. On leur laisse 90s.
 */
export const DELAI_ECRITURE = 90_000

/**
 * Une vidéo de 50 Mo met plusieurs minutes à partir sur une connexion mobile
 * (environ 7 min à 1 Mbit/s) : avec 90 s, l'envoi était coupé puis abandonné.
 */
export const DELAI_ENVOI_VIDEO = 15 * 60_000

/** Délai d'une requête : un délai choisi par l'appel est gardé, celui par défaut des écritures est allongé. */
export function delaiRequete(methode: string | undefined, delai: number | undefined): number | undefined {
  const m = methode?.toLowerCase()
  const ecriture = !!m && m !== 'get' && m !== 'head'
  return ecriture && (delai === undefined || delai === DELAI_DEFAUT) ? DELAI_ECRITURE : delai
}
