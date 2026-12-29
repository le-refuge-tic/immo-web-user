import { describe, it, expect } from 'vitest'
import { avecPremier } from '../dateFormat'
import { accorder } from '../pluriel'
import { SOUS_TYPES, TYPES } from '../../pages/search/recherche/options'

describe('avecPremier', () => {
  it('écrit « 1er » pour le premier du mois', () => {
    expect(avecPremier('1 décembre 2026')).toBe('1er décembre 2026')
    expect(avecPremier('mardi 1 décembre')).toBe('mardi 1er décembre')
    expect(avecPremier('01 mars 2027 à 10:00')).toBe('1er mars 2027 à 10:00')
  })
  it('laisse les autres jours', () => {
    expect(avecPremier('11 décembre 2026')).toBe('11 décembre 2026')
    expect(avecPremier('21 mai')).toBe('21 mai')
  })
})

describe('accorder', () => {
  it('reste au singulier jusqu’à 1', () => {
    expect(accorder(0, 'Bien')).toBe('Bien')
    expect(accorder(1, 'bien')).toBe('bien')
    expect(accorder(2, 'Vue')).toBe('Vues')
  })
})

describe('filtres de recherche', () => {
  it('ne propose pas deux fois le même choix', () => {
    const libelles = TYPES.map(t => t.label)
    expect(SOUS_TYPES.filter(s => libelles.includes(s.label))).toEqual([])
  })
})
