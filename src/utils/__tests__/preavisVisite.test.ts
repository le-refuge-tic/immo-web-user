import { describe, expect, it } from 'vitest'
import { instantVisite, respectePreavisVisite } from '../preavisVisite'

/** Plan recette 2.10 : à 16 h 05, 17 h et 18 h 00 sont trop proches ; 18 h 05 et au-delà passent. */
describe('préavis de 2 heures', () => {
  const jour = new Date(2026, 11, 21)
  const maintenant = instantVisite(jour, '16:05').getTime()

  it('construit l’instant du jour et de l’heure choisis', () => {
    expect(instantVisite(jour, '17:30')).toEqual(new Date(2026, 11, 21, 17, 30, 0, 0))
  })

  it('refuse un créneau à moins de 2 h, accepte à 2 h ou plus', () => {
    expect(respectePreavisVisite(instantVisite(jour, '17:00'), maintenant)).toBe(false)
    expect(respectePreavisVisite(instantVisite(jour, '18:00'), maintenant)).toBe(false)
    expect(respectePreavisVisite(instantVisite(jour, '18:05'), maintenant)).toBe(true)
    expect(respectePreavisVisite(instantVisite(jour, '19:00'), maintenant)).toBe(true)
  })

  it('un créneau déjà passé est refusé', () => {
    expect(respectePreavisVisite(instantVisite(jour, '09:00'), maintenant)).toBe(false)
  })
})
