import { describe, it, expect } from 'vitest'
import { bienLabel, lireOnglet } from '../outils'

describe('lireOnglet', () => {
  it('reconnaît un onglet connu', () => expect(lireOnglet('loyers')).toBe('loyers'))
  it('refuse le reste', () => {
    expect(lireOnglet('inconnu')).toBeNull()
    expect(lireOnglet(null)).toBeNull()
  })
})

describe('bienLabel', () => {
  it('affiche le nom saisi d’une guesthouse', () => {
    expect(bienLabel({ type: 'guesthouse', description: 'Villa Awa\n\nCalme.' })).toBe('Villa Awa')
  })
  it('garde le type sans nom', () => {
    expect(bienLabel({ type: 'guesthouse', description: 'Calme.' })).toBe('Guesthouse')
    expect(bienLabel({ type: 'maison', description: 'Belle\n\nmaison' })).toBe('Maison')
  })
})
