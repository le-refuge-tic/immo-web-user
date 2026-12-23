import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { biensApi } from '../../api/biensApi'
import { visitesApi } from '../../api/visitesApi'
import { paiementApi } from '../../api/paiementApi'
import { bienTypeLabel } from '../../utils/bienType'
import { usePageTitle } from '../../utils/usePageTitle'
import { openPaymentUrl } from '../../utils/paymentUrl'
import { apiMessage } from '../../utils/apiMessage'
import { readPaymentConflict } from '../../utils/paymentAttempt'
import { usePaymentAttempt } from '../../hooks/usePaymentAttempt'
import { usePaymentPolling } from '../../hooks/usePaymentPolling'
import { unwrapList } from '../../utils/unwrapList'
import { visiteIntegrationOuverte } from '../../utils/visiteIntegration'
import type { Bien, Visite } from '../../types/api'
import ErrorState from '../../components/ErrorState'

const TEAL = 'var(--c-sky)'

export default function PaiementIntegrationPage() {
  const { bienId } = useParams<{ bienId: string }>()
  const navigate = useNavigate()
  usePageTitle("Paiement d'intégration")

  const [bien, setBien]         = useState<Bien | null>(null)
  const [visite, setVisite]     = useState<Visite | null>(null)
  const [visiteId, setVisiteId] = useState<number | null>(null)
  const [payUrl, setPayUrl]     = useState('')
  const [state, setState]       = useState<'idle'|'waiting'|'success'|'error'>('idle')
  const [errMsg, setErrMsg]     = useState('')
  const [refId, setRefId]       = useState('')
  const polling                 = usePaymentPolling()
  const payerEnCoursRef         = useRef(false)
  const attempt                 = usePaymentAttempt()
  // Échec du chargement du bien ou des visites : sans lui le montant à payer serait faux (0 FCFA).
  const [loadError, setLoadError] = useState(false)
  // Visites chargées sans visite éligible : rien à payer pour ce bien sur ce compte.
  const [sansVisite, setSansVisite] = useState(false)

  const charger = () => {
    if (!bienId) return
    setLoadError(false)
    biensApi.byId(Number(bienId))
      .then(d => setBien(d.bien || d))
      .catch(() => setLoadError(true))
    visitesApi.mesVisites()
      .then(data => {
        const found = visiteIntegrationOuverte(unwrapList(data), Number(bienId))
        if (found) { setVisiteId(found.id); setVisite(found) }
        setSansVisite(!found)
      })
      .catch(() => setLoadError(true))
  }
  useEffect(charger, [bienId])

  // FedaPay se paie sur une page hébergée ouverte à part : on laisse le temps de terminer (~8 min).
  const suivre = (ref: string, urlPaiement?: string) => {
    setRefId(ref)
    setPayUrl(urlPaiement ?? '')
    setState('waiting')
    polling.start({
      intervalMs: 5000,
      maxAttempts: urlPaiement ? 100 : 20,
      check: async () => {
        const { statut } = await paiementApi.statutIntegration(ref)
        if (statut === 'reussi' || statut === 'confirme' || statut === 'success') return 'success'
        if (statut === 'echoue' || statut === 'failed') return 'failed'
        return 'waiting'
      },
      onSuccess: () => { attempt.reset(); setState('success') },
      onFailed: () => { attempt.reset(); setState('error'); setErrMsg('Paiement refusé. Vérifiez votre solde Mobile Money.') },
      onTimeout: () => { setState('error'); setErrMsg('Délai de confirmation expiré.') },
    })
  }

  const payer = async () => {
    if (!visiteId || payerEnCoursRef.current) return
    payerEnCoursRef.current = true
    setState('waiting')
    try {
      const res = await paiementApi.initierIntegration({ visite_id: visiteId }, attempt.key())
      // Lien refusé par la liste de domaines autorisés : rien n'est ouvert, donc rien à suivre.
      if (res.url_paiement && !openPaymentUrl(res.url_paiement)) {
        attempt.reset()
        setState('error'); setErrMsg('Le lien de paiement reçu est invalide. Vérifiez votre historique avant de réessayer.')
        return
      }
      suivre(res.referenceId, res.url_paiement)
    } catch (e: unknown) {
      const conflit = readPaymentConflict(e)
      if (conflit?.code === 'PAIEMENT_EN_ATTENTE' && conflit.referenceId) {
        // Un paiement est déjà ouvert chez l'opérateur : on reprend son suivi sans débiter à nouveau.
        suivre(conflit.referenceId, conflit.urlPaiement)
      } else if (conflit?.code === 'PAIEMENT_DEJA_CONFIRME') {
        attempt.reset()
        if (conflit.referenceId) setRefId(conflit.referenceId)
        setState('success')
      } else {
        attempt.fail(e)
        setState('error'); setErrMsg(apiMessage(e) || 'Erreur lors du paiement')
      }
    } finally {
      payerEnCoursRef.current = false
    }
  }

  const prix = Number(bien?.prix || 0)
  const avanceMois = Number(bien?.amenites?.avance_mois ?? 2)
  const prepayeMois = Number(bien?.amenites?.loyer_prepaye_mois ?? 0)
  const cautionEau = Number(bien?.amenites?.caution_eau || 0)
  const cautionElec = Number(bien?.amenites?.caution_elec || 0)
  const avanceTotal = prix * avanceMois
  const prepayeTotal = prix * prepayeMois
  const remiseVisite = visite?.paiement_effectue ? Number(visite.frais_visite || 0) : 0
  const total = avanceTotal + prepayeTotal + cautionEau + cautionElec - remiseVisite

  if (state === 'success') return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-6 text-center" style={{ background: 'var(--c-page-green)' }}>
      <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4" style={{ background: 'var(--c-success)' }}>
        <svg className="w-10 h-10 text-white" fill="none" stroke="white" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
      </div>
      <h2 className="text-2xl font-bold text-text-dark mb-2">Paiement confirmé !</h2>
      <p className="text-text-grey text-sm mb-8">Votre intégration a été validée. Bienvenue dans votre nouveau logement.</p>
      <button onClick={() => navigate('/gestion-via-app')}
        className="w-full max-w-xs py-4 rounded-xl font-bold text-white shadow-btn mb-3"
        style={{ background: 'linear-gradient(135deg,var(--c-green),var(--c-success-bright))' }}>
        Continuer
      </button>
      {refId && (
        <button onClick={() => navigate(`/recu/integration/${refId}`)} className="text-sm font-semibold text-primary mb-2">
          Voir mon reçu
        </button>
      )}
      <button onClick={() => navigate('/locataire')} className="text-sm font-semibold text-text-grey">Aller à mon logement</button>
    </div>
  )

  return (
    <div className="min-h-dvh flex flex-col" style={{ background: 'var(--c-page-grey)' }}>
      {/* Header */}
      <div className="flex-shrink-0 px-5 pt-[calc(env(safe-area-inset-top,0px)+1.5rem)] md:pt-6 pb-5"
        style={{ background: `linear-gradient(135deg, var(--c-navy-deep), ${TEAL})`, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <button onClick={() => navigate(-1)} aria-label="Retour" className="w-10 h-10 flex items-center justify-center rounded-[11px]"
            style={{ background: 'rgba(255,255,255,0.12)' }}>
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
          </button>
          <div>
            <h1 className="text-white font-bold text-lg">Paiement d'intégration</h1>
            <p className="text-white/60 text-xs mt-0.5">Payez pour finaliser votre intégration</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-5 py-6 pb-32 space-y-4">

          {/* Récap bien */}
          {bien && (
            <div className="rounded-2xl p-4" style={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(0,0,0,0.07)' }}>
              <p className="font-bold text-text-dark text-sm mb-1">{bienTypeLabel(bien)}</p>
              <p className="text-xs text-text-grey">{bien.localisation?.quartier ? `${bien.localisation.quartier}, ` : ''}{bien.localisation?.ville}</p>
            </div>
          )}

          {loadError && (
            <div className="rounded-2xl" style={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(0,0,0,0.07)' }}>
              <ErrorState title="Impossible de charger le paiement" hint="Le montant à payer n'est pas disponible. Vérifiez votre connexion et réessayez." onRetry={charger} className="py-8" />
            </div>
          )}

          {!loadError && sansVisite && (
            <div className="rounded-2xl p-6 text-center space-y-3" style={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(0,0,0,0.07)' }}>
              <p className="font-bold text-text-dark">Aucun paiement d'intégration pour ce bien</p>
              <p className="text-sm text-text-grey">Le paiement s'ouvre après une visite effectuée, quand vous avez accepté d'intégrer le logement.</p>
              <button onClick={() => navigate('/mes-visites')} className="mt-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white" style={{ background: 'var(--c-brand)' }}>Voir mes visites</button>
            </div>
          )}

          {/* Détail paiement */}
          {!loadError && !sansVisite && <div className="rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(0,0,0,0.07)' }}>
            <p className="font-bold text-text-dark mb-4">Détail du paiement</p>
            <div className="space-y-3">
              {avanceTotal > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-grey">Avance ({avanceMois} mois × {prix.toLocaleString('fr-FR')} F)</span>
                  <span className="font-semibold text-text-dark">{avanceTotal.toLocaleString('fr-FR')} FCFA</span>
                </div>
              )}
              {prepayeTotal > 0 && (
                <div>
                  <div className="flex justify-between text-sm">
                    <span className="text-text-grey">Passez {prepayeMois} mois sans loyer</span>
                    <span className="font-semibold text-text-dark">{prepayeTotal.toLocaleString('fr-FR')} FCFA</span>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--tx-green)' }}>Inclus dans votre paiement</p>
                </div>
              )}
              {cautionEau > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-grey">Caution eau</span>
                  <span className="font-semibold text-text-dark">{cautionEau.toLocaleString('fr-FR')} FCFA</span>
                </div>
              )}
              {cautionElec > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-grey">Caution électricité</span>
                  <span className="font-semibold text-text-dark">{cautionElec.toLocaleString('fr-FR')} FCFA</span>
                </div>
              )}
              {remiseVisite > 0 && (
                <div className="flex justify-between text-sm">
                  <div>
                    <span className="font-semibold" style={{ color: 'var(--tx-green)' }}>Remise frais de visite</span>
                    <p className="text-xs" style={{ color: 'var(--tx-green)' }}>Déduits car visite déjà payée</p>
                  </div>
                  <span className="font-semibold" style={{ color: 'var(--tx-green)' }}>− {remiseVisite.toLocaleString('fr-FR')} FCFA</span>
                </div>
              )}
              <div className="border-t border-divider pt-3 flex justify-between">
                <span className="font-bold text-text-dark">Total à payer</span>
                <span className="font-bold text-text-dark text-lg">{total.toLocaleString('fr-FR')} FCFA</span>
              </div>
            </div>
          </div>}

          {/* Paiement FedaPay */}
          {loadError || (sansVisite && state === 'idle') ? null : state === 'idle' || state === 'error' ? (
            <div className="rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(0,0,0,0.07)' }}>
              <p className="font-bold text-text-dark mb-4">Paiement par FedaPay</p>
              {state === 'error' && (
                <div className="mb-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <p className="text-red-500 text-sm">{errMsg}</p>
                </div>
              )}
              <div className="flex items-start gap-2 text-xs text-text-grey mb-4">
                <svg className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                <span>Vous serez redirigé vers la page de paiement sécurisée FedaPay (carte ou Mobile Money).</span>
              </div>
              <button onClick={payer} disabled={!visiteId}
                className="w-full py-4 rounded-xl font-bold text-white disabled:opacity-40"
                style={{ background: `linear-gradient(135deg, var(--c-navy-deep), ${TEAL})`, boxShadow: '0 4px 14px rgba(14,165,233,0.35)' }}>
                Payer {total.toLocaleString('fr-FR')} FCFA
              </button>
              {!visiteId && (
                <p className="text-xs text-danger mt-2 text-center">Aucune visite avec intégration validée trouvée pour ce bien.</p>
              )}
            </div>
          ) : (
            <div className="rounded-2xl p-8 flex flex-col items-center" style={{ background: 'rgba(255,255,255,0.9)', border: '1px solid rgba(0,0,0,0.07)' }}>
              <div className="w-12 h-12 border-3 border-t-transparent rounded-full animate-spin mb-4" style={{ borderColor: TEAL, borderTopColor: 'transparent', borderWidth: 3 }} />
              <p className="font-bold text-text-dark mb-1">Confirmation en cours…</p>
              {payUrl ? (
                <>
                  <p className="text-sm text-text-grey text-center mb-4">Terminez le paiement dans l'onglet ouvert, puis revenez ici.</p>
                  <button onClick={() => openPaymentUrl(payUrl)}
                    className="w-full py-3 rounded-xl font-bold text-white text-sm" style={{ background: `linear-gradient(135deg, var(--c-navy-deep), ${TEAL})` }}>
                    Rouvrir la page de paiement
                  </button>
                </>
              ) : (
                <p className="text-sm text-text-grey text-center">Nous attendons la confirmation de FedaPay.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
