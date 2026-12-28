import { describe, expect, it } from 'vitest'
import { unFiltreEstActif } from '../home/filtresActifs'

const aucun = { transaction: '', type: '', search: '', minVal: null, maxVal: null }

describe('Accueil : filtre actif', () => {
  it('ne signale rien sans filtre, même avec des espaces dans la recherche', () => {
    expect(unFiltreEstActif(aucun)).toBe(false)
    expect(unFiltreEstActif({ ...aucun, search: '   ' })).toBe(false)
  })
  it.each([
    { transaction: 'location' }, { type: 'maison' }, { search: 'Cotonou' }, { minVal: 0 }, { maxVal: 50000 },
  ])('signale le filtre %o', filtre => {
    expect(unFiltreEstActif({ ...aucun, ...filtre })).toBe(true)
  })
})
