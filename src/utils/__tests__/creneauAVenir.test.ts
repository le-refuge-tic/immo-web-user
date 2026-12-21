import { describe, expect, it } from 'vitest'
import { estCreneauAVenir, instantVisite } from '../creneauAVenir'

/** Plan recette 2.10 : comme l'app mobile, l'heure en cours n'est plus proposée. */
describe('créneau à venir', () => {
  const jour = new Date(2026, 11, 21)
  const a = (heure: string) => instantVisite(jour, heure).getTime()

  it('construit l’instant du jour et de l’heure choisis', () => {
    expect(instantVisite(jour, '17:30')).toEqual(new Date(2026, 11, 21, 17, 30, 0, 0))
  })

  it('à 17 h 45, 17 h est passé et 18 h est proposé (bug du 10/12)', () => {
    expect(estCreneauAVenir(instantVisite(jour, '17:00'), a('17:45'))).toBe(false)
    expect(estCreneauAVenir(instantVisite(jour, '18:00'), a('17:45'))).toBe(true)
  })

  it('à 16 h 59, 17 h reste proposé ; à 17 h 00, plus', () => {
    expect(estCreneauAVenir(instantVisite(jour, '17:00'), a('16:59'))).toBe(true)
    expect(estCreneauAVenir(instantVisite(jour, '17:00'), a('17:00'))).toBe(false)
  })
})
