import { useAuth } from '../../context/useAuth'
import { unFiltreEstActif } from './home/filtresActifs'
import { useTheme } from '../../context/useTheme'
import { usePageTitle } from '../../utils/usePageTitle'
import { matchLoc } from './home/constants'
import { correspondAuFiltre } from '../../shared/biens/referentielTypes'
import { useTokens } from './home/tokens'
import { useHomeSearch } from './home/useHomeSearch'
import { useHomeListings } from './home/useHomeListings'
import MobileHeader from './home/MobileHeader'
import DesktopHero from './home/DesktopHero'
import RecentRow from './home/RecentRow'
import RecentMobile from './home/RecentMobile'
import ListingsSection from './home/ListingsSection'
import ServicesSection from './home/ServicesSection'
import LocationsMarquee from './home/LocationsMarquee'
import HomeFooter from './home/HomeFooter'

export default function HomePage() {
  const { isLoggedIn } = useAuth()
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  const tk = useTokens(isDark)
  usePageTitle('Accueil')

  const s = useHomeSearch()
  const { transaction, type, search, minVal, maxVal } = s
  const { biens, loading, loadError, favIds, loadBiens, handleFavToggle } = useHomeListings(isLoggedIn)

  const displayedBiens = biens
    .filter(b => !transaction || b.transaction === transaction)
    .filter(b => correspondAuFiltre(type, b))
    .filter(b => !search.trim() || matchLoc(b, search.trim()))
    .filter(b => minVal == null || Number(b.prix) >= minVal)
    .filter(b => maxVal == null || Number(b.prix) <= maxVal)

  const UN_MOIS_MS = 30 * 24 * 60 * 60 * 1000
  const recentLocation = biens
    .filter(b => b.transaction === 'location' && b.created_at && (Date.now() - new Date(b.created_at).getTime()) <= UN_MOIS_MS)
    .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
    .slice(0, 6)

  const recentVente = biens
    .filter(b => b.transaction === 'vente')
    .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
    .slice(0, 6)

  // Lot 9 : téléphone et tablette — un seul carrousel des derniers biens, location et vente.
  const recentTous = [...biens]
    .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
    .slice(0, 8)

  const quartierCounts: Record<string, number> = {}
  for (const b of biens) {
    const q = b.localisation?.quartier?.trim()
    if (q) quartierCounts[q] = (quartierCounts[q] || 0) + 1
  }
  const quartiersActifs = Object.keys(quartierCounts).sort((a, b) => a.localeCompare(b, 'fr'))

  const quartiersEnTete = [...quartiersActifs].sort((a, b) => quartierCounts[b] - quartierCounts[a]).slice(0, 4)

  return (
    <div className="min-h-full overflow-x-hidden" style={{ background: 'var(--h-page)' }}>

      {/* ══════════════ MOBILE HEADER ══════════════ */}
      <MobileHeader search={search} goToSearch={s.goToSearch} tk={tk} isDark={isDark} />

      {/* ══════════════ DESKTOP HERO ══════════════ */}
      <DesktopHero s={s} quartiers={quartiersEnTete} />

      {/* ══════════════ DERNIÈRES ANNONCES (ordinateur) ══════════════ */}
      <RecentRow titre="À louer en ce moment" lien="/search?transaction=location" biens={recentLocation} favIds={favIds} onFavoriteToggle={handleFavToggle} />
      <RecentRow titre="À vendre en ce moment" lien="/search?transaction=vente" biens={recentVente} favIds={favIds} onFavoriteToggle={handleFavToggle} />

      {/* ══════════════ GRILLE ANNONCES ══════════════ */}
      <ListingsSection
        s={s} isDark={isDark} tk={tk} displayedBiens={displayedBiens}
        loading={loading} loadError={loadError} loadBiens={loadBiens}
        favIds={favIds} onFavoriteToggle={handleFavToggle}
        // Filtre actif : le carrousel repousserait les résultats sous le pli (recette 3.3).
        avantGrille={unFiltreEstActif({ transaction, type, search, minVal, maxVal })
          ? null
          : <RecentMobile biens={recentTous} favIds={favIds} onFavoriteToggle={handleFavToggle} tk={tk} />}
      />

      {/* ══════════════ SERVICES ══════════════ */}
      <ServicesSection tk={tk} />

      {/* ══════════════ EMPLACEMENTS ══════════════ */}
      {quartiersActifs.length > 0 && (
        <LocationsMarquee quartiersActifs={quartiersActifs} quartierCounts={quartierCounts} tk={tk} />
      )}

      {/* ══════════════ FOOTER ══════════════ */}
      <HomeFooter tk={tk} />

    </div>
  )
}
