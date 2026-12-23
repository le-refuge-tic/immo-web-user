import { describe, expect, it } from 'vitest'
import { estVisiteEnCours } from '../helpers'

const HEURE = 60 * 60 * 1000
const MAINTENANT = new Date('2026-12-21T12:00:00Z').getTime()
const dans = (ms: number) => new Date(MAINTENANT + ms).toISOString()

/** Plan recette 2.9 — le profil suit la même règle que /mes-visites. */
describe('estVisiteEnCours', () => {
  it('en attente ou contre-proposée, créneau à venir : en cours', () => {
    expect(estVisiteEnCours({ statut: 'en_attente', date_souhaitee: dans(HEURE) }, MAINTENANT)).toBe(true)
    expect(estVisiteEnCours({ statut: 'contre_proposee', date_contre_proposee: dans(HEURE) }, MAINTENANT)).toBe(true)
  })

  it('en attente au créneau passé (« Créneau expiré ») : plus en cours', () => {
    expect(estVisiteEnCours({ statut: 'en_attente', date_souhaitee: dans(-HEURE) }, MAINTENANT)).toBe(false)
    expect(estVisiteEnCours({ statut: 'contre_proposee', date_contre_proposee: dans(-HEURE) }, MAINTENANT)).toBe(false)
  })

  it('confirmée : en cours jusqu’à 2 h après le créneau, échouée ensuite', () => {
    expect(estVisiteEnCours({ statut: 'confirmee', date_souhaitee: dans(-HEURE) }, MAINTENANT)).toBe(true)
    expect(estVisiteEnCours({ statut: 'confirmee', date_souhaitee: dans(-3 * HEURE) }, MAINTENANT)).toBe(false)
  })

  it('effectuée, annulée ou échouée : jamais en cours', () => {
    for (const statut of ['effectuee', 'annulee', 'echouee']) {
      expect(estVisiteEnCours({ statut, date_souhaitee: dans(HEURE) }, MAINTENANT)).toBe(false)
    }
  })
})
