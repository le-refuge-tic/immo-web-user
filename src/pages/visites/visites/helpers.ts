import type { Visite } from '../../../types/api'
import { dateEffectiveVisite, type VisiteDatable } from '../../../utils/dateVisite'
import { estCreneauExpire, STATUTS_NON_CONFIRMES } from '../../../utils/creneauExpire'

/** Champs de date lus pour juger l'état d'une visite. */
type VisiteDatee = { statut: Visite['statut'] | string } & VisiteDatable

// Une visite confirmée qui n'a pas eu lieu est "échouée" 2h après la date programmée. Lot 10 : une
// visite non confirmée (en attente, contre-proposée) au créneau passé est « Créneau expiré »
// (`estCreneauExpire`), pas échouée.
export function isEchoueeVisite(v: VisiteDatee, maintenant: number = Date.now()): boolean {
  if (v.statut === 'echouee') return true
  if (v.statut === 'effectuee' || v.statut === 'annulee' || STATUTS_NON_CONFIRMES.includes(v.statut)) return false
  const raw = dateEffectiveVisite(v)
  if (!raw) return false
  return maintenant > new Date(raw).getTime() + 2 * 60 * 60 * 1000
}

/**
 * Plan recette 2.9 — visite « en cours » (profil) : même règle que /mes-visites. Non confirmée
 * au créneau à venir, ou confirmée et pas encore échouée ; jamais au « Créneau expiré ».
 */
export function estVisiteEnCours(v: VisiteDatee, maintenant: number = Date.now()): boolean {
  if (STATUTS_NON_CONFIRMES.includes(v.statut)) return !estCreneauExpire(v, maintenant)
  return v.statut === 'confirmee' && !isEchoueeVisite(v, maintenant)
}

export function isDatePasseeVisite(v: VisiteDatable): boolean {
  const raw = dateEffectiveVisite(v)
  if (!raw) return false
  return Date.now() > new Date(raw).getTime()
}

export function fmtDate(raw: string | undefined | null) {
  if (!raw) return '--'
  try {
    const dt = new Date(raw)
    return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()} à ${String(dt.getHours()).padStart(2, '0')}h${String(dt.getMinutes()).padStart(2, '0')}`
  } catch { return raw }
}
