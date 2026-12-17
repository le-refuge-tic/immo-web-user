import { describe, it, expect } from 'vitest'
import { visiteIntegrationOuverte } from '../visiteIntegration'
import type { Visite } from '../../types/api'

const visite = (v: Partial<Visite>): Visite => ({
  id: 1, statut: 'effectuee', client_decision_integration: true, paiement_integration_effectue: false,
  bien: { id: 2 }, ...v,
} as Visite)

describe('visiteIntegrationOuverte', () => {
  it('trouve la visite effectuée et acceptée du bien', () => {
    expect(visiteIntegrationOuverte([visite({})], 2)?.id).toBe(1)
  })

  it("refuse un bien sans visite du compte", () => {
    expect(visiteIntegrationOuverte([visite({})], 3)).toBeUndefined()
  })

  it.each([
    ['visite non effectuée', { statut: 'confirmee' as const }],
    ['intégration non acceptée', { client_decision_integration: null }],
    ['intégration déjà payée', { paiement_integration_effectue: true }],
  ])('refuse : %s', (_cas, champs) => {
    expect(visiteIntegrationOuverte([visite(champs)], 2)).toBeUndefined()
  })
})
