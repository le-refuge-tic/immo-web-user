/** Taille maximale d'une vidéo d'annonce, alignée sur la limite du backend (POST /biens/:id/video). */
export const TAILLE_MAX_VIDEO_MO = 50

/** Certains navigateurs mobiles ne donnent pas le type d'un .mp4 (type vide ou générique). */
function estMp4(fichier: Pick<File, 'type'> & { name?: string }): boolean {
  if (fichier.type === 'video/mp4') return true
  const sansType = fichier.type === '' || fichier.type === 'application/octet-stream'
  return sansType && /\.mp4$/i.test(fichier.name ?? '')
}

/** Message d'erreur si la vidéo choisie ne sera pas acceptée par le serveur, sinon null. */
export function erreurVideo(fichier: Pick<File, 'type' | 'size'> & { name?: string }): string | null {
  if (!estMp4(fichier)) return 'Seules les vidéos MP4 sont acceptées.'
  if (fichier.size > TAILLE_MAX_VIDEO_MO * 1024 * 1024) {
    return `La vidéo dépasse ${TAILLE_MAX_VIDEO_MO} Mo : choisissez une vidéo plus courte ou compressée.`
  }
  return null
}

/**
 * Le serveur refuse tout envoi qui ne se déclare pas video/mp4 (il vérifie ensuite le contenu) :
 * un .mp4 sans type reçoit donc le bon type avant l'envoi.
 */
export function videoMp4(fichier: File): File {
  return fichier.type === 'video/mp4' ? fichier : new File([fichier], fichier.name, { type: 'video/mp4' })
}

/** Type de la copie WebM produite par le serveur : un navigateur sans VP9 passe au MP4. */
export const TYPE_WEBM = 'video/webm; codecs="vp9, opus"'
