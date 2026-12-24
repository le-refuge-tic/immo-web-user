import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/useAuth'
import { BUDGET_PRESETS, HERO_IMG, TRANSACTIONS } from './constants'
import { FILTRES_TYPE } from '../../../shared/biens/referentielTypes'
import { PinIcon, SearchIcon } from './icons'
import type { HomeSearch } from './useHomeSearch'

interface DesktopHeroProps {
  s: HomeSearch
  /** Quartiers qui ont le plus d’annonces, proposés en raccourci sous la barre. */
  quartiers: string[]
}

const LIBELLE_OPERATION: Record<string, string> = { '': 'Tous', location: 'Louer', vente: 'Acheter' }
const champ = 'w-full bg-transparent outline-none text-sm font-semibold'
const etiquette = 'block text-caption font-semibold mb-0.5'

/** En-tête ordinateur : accroche, barre de recherche unique et raccourcis par quartier. */
export default function DesktopHero({ s, quartiers }: DesktopHeroProps) {
  const {
    search, setSearch, showSuggest, setShowSuggest, suggestions, goToSearch,
    transaction, setTransaction, type, setType, prixMax, setPrixMin, setPrixMax,
  } = s
  const { isLoggedIn } = useAuth()
  const navigate = useNavigate()
  const [survol, setSurvol] = useState<number | null>(null)

  return (
    <section aria-labelledby="accueil-titre" className="hidden lg:block relative" style={{ background: 'var(--h-night)' }}>
      <img src={HERO_IMG} alt="" fetchPriority="high" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(8,28,54,0.96) 0%, rgba(8,28,54,0.88) 48%, rgba(8,28,54,0.55) 100%)' }} />

      <div className="relative max-w-[1180px] mx-auto px-8 pt-16 pb-12">
        <h1 id="accueil-titre" className="text-white font-extrabold tracking-tight leading-[1.08] max-w-3xl text-balance" style={{ fontSize: 'clamp(2.25rem, 3.6vw, 3.25rem)' }}>
          Trouvez votre logement au Bénin, <span style={{ color: 'var(--h-on-night-accent)' }}>visitez-le en confiance.</span>
        </h1>
        <p className="mt-4 text-base text-white/80 max-w-xl">
          Maisons, appartements et terrains à Cotonou, Abomey-Calavi et ailleurs. Chaque annonce est examinée avant publication.
        </p>

        <form role="search" className="mt-8 max-w-[1000px]" onSubmit={e => { e.preventDefault(); goToSearch() }}>
          <div role="radiogroup" aria-label="Opération" className="inline-flex gap-1 mb-2">
            {TRANSACTIONS.map(t => {
              const actif = transaction === t.key
              return (
                <button key={t.key || 'tous'} type="button" role="radio" aria-checked={actif} onClick={() => setTransaction(t.key)}
                  className="px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors"
                  style={actif ? { background: 'var(--h-chip-on-night)', color: 'var(--h-night)' } : { background: 'rgba(255,255,255,0.12)', color: '#FFFFFF' }}>
                  {LIBELLE_OPERATION[t.key]}
                </button>
              )
            })}
          </div>

          <div className="surface-card !transform-none rounded-2xl p-2 flex items-stretch">
            <div className="relative flex-[1.5] min-w-0 flex items-center gap-2.5 px-3">
              <span style={{ color: 'var(--tx-blue)' }}><PinIcon /></span>
              <label className="flex-1 min-w-0">
                <span className={etiquette} style={{ color: 'var(--h-muted)' }}>Ville ou quartier</span>
                <input value={search} placeholder="Ex. : Fidjrossè"
                  onChange={e => { setSearch(e.target.value); setShowSuggest(true) }}
                  onFocus={() => setShowSuggest(true)}
                  onBlur={() => setTimeout(() => setShowSuggest(false), 150)}
                  className={champ} style={{ color: 'var(--h-text)' }} />
              </label>
              {showSuggest && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-3 z-30 rounded-xl overflow-hidden"
                  style={{ background: 'var(--h-surface)', border: '1px solid var(--h-border)', boxShadow: '0 16px 40px rgba(11,37,69,0.20)' }}>
                  {suggestions.map((q, i) => (
                    <button key={`${q.nom}-${i}`} type="button"
                      onClick={() => { setSearch(q.nom); setShowSuggest(false) }}
                      onMouseEnter={() => setSurvol(i)} onMouseLeave={() => setSurvol(null)}
                      className="w-full text-left px-4 py-2.5 text-sm flex items-center justify-between gap-2"
                      style={{ color: 'var(--h-text)', background: survol === i ? 'rgba(75,107,255,0.10)' : 'transparent' }}>
                      <span className="font-medium">{q.nom}</span>
                      <span className="text-xs flex-shrink-0" style={{ color: 'var(--h-muted)' }}>{q.ville}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <label className="flex-1 min-w-0 px-4 py-1" style={{ borderLeft: '1px solid var(--h-border)' }}>
              <span className={etiquette} style={{ color: 'var(--h-muted)' }}>Type de bien</span>
              <select value={type} onChange={e => setType(e.target.value)} className={champ} style={{ color: 'var(--h-text)', background: 'var(--h-surface)' }}>
                {FILTRES_TYPE.map(t => <option key={t.cle || 'tous'} value={t.cle}>{t.cle ? t.libelle : 'Tous les types'}</option>)}
              </select>
            </label>
            <label className="flex-1 min-w-0 px-4 py-1" style={{ borderLeft: '1px solid var(--h-border)' }}>
              <span className={etiquette} style={{ color: 'var(--h-muted)' }}>Budget maximum</span>
              <select value={prixMax} onChange={e => { setPrixMin(''); setPrixMax(e.target.value) }} className={champ} style={{ color: 'var(--h-text)', background: 'var(--h-surface)' }}>
                <option value="">Sans limite</option>
                {BUDGET_PRESETS.map(p => <option key={p.max} value={String(p.max)}>{p.max.toLocaleString('fr-FR')} FCFA</option>)}
              </select>
            </label>
            <button type="submit" className="flex items-center gap-2 px-7 rounded-xl font-bold text-[15px] transition-opacity hover:opacity-90"
              style={{ background: 'var(--c-accent)', color: 'var(--c-ink-navy)' }}>
              <SearchIcon /> Rechercher
            </button>
          </div>
        </form>

        <div className="mt-6 flex items-center justify-between gap-6 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap min-h-[36px]">
            {quartiers.length > 0 && <span className="text-sm text-white/70 mr-1">Quartiers avec des annonces :</span>}
            {quartiers.map(q => (
              <button key={q} type="button" onClick={() => navigate(`/search?q=${encodeURIComponent(q)}`)}
                className="px-3 py-1.5 rounded-full text-sm font-medium text-white transition-colors hover:bg-white/20"
                style={{ border: '1px solid rgba(255,255,255,0.28)' }}>
                {q.charAt(0).toUpperCase() + q.slice(1)}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => navigate(isLoggedIn ? '/nouveau-bien' : '/register')}
            className="text-sm font-semibold text-white underline underline-offset-4 decoration-white/40 hover:decoration-white">
            Vous êtes propriétaire ? Publier mon bien gratuitement
          </button>
        </div>
      </div>
    </section>
  )
}
