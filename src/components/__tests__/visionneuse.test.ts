import { describe, expect, it } from 'vitest'
import { indexVoisin, pasDuGlissement, pasDeLaTouche } from '../visionneuseLogique'

describe('Visionneuse de photos', () => {
  it('tourne en boucle dans les deux sens', () => {
    expect(indexVoisin(0, -1, 3)).toBe(2)
    expect(indexVoisin(2, 1, 3)).toBe(0)
    expect(indexVoisin(0, 1, 3)).toBe(1)
  })
  it('suit les flèches du clavier et ignore les autres touches', () => {
    expect(pasDeLaTouche('ArrowRight')).toBe(1)
    expect(pasDeLaTouche('ArrowLeft')).toBe(-1)
    expect(pasDeLaTouche('Enter')).toBe(0)
  })
  it('suit le glissement du doigt à partir de 40 px', () => {
    expect(pasDuGlissement(200, 100)).toBe(1)
    expect(pasDuGlissement(100, 200)).toBe(-1)
    expect(pasDuGlissement(100, 120)).toBe(0)
  })
})
