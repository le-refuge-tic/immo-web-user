import type { Visite } from '../types/api'

/**
 * Visite qui autorise le contrat de bail et le paiement d'intégration d'un bien :
 * visite du compte, effectuée, intégration acceptée et pas encore payée.
 * Sans elle, ces pages ne s'ouvrent pas (le serveur refuse aussi le paiement).
 */
export function visiteIntegrationOuverte(visites: readonly Visite[], bienId: number): Visite | undefined {
  return visites.find(v =>
    v.bien?.id === bienId
    && v.statut === 'effectuee'
    && v.client_decision_integration === true
    && !v.paiement_integration_effectue,
  )
}
