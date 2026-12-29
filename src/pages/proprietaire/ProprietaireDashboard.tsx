import { useConfirmerDeconnexion } from '../../hooks/useConfirmerDeconnexion'
import { usePublierHauteurBarre } from '../../hooks/usePublierHauteurBarre'
import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { useNotifications } from '../../context/useNotifications'
import { ModalSheet } from '../../components/ui/ModalSheet'
import { useTheme } from '../../context/useTheme'
import { biensApi } from '../../api/biensApi'
import { visitesApi } from '../../api/visitesApi'
import { userApi } from '../../api/userApi'
import { loyersApi } from '../../api/loyersApi'
import logoUrl from '../../assets/REFUGE-LOGO.webp'
import villaImg from '../../assets/login/villa.jpg'
import PropertyStatsCard from '../../components/PropertyStatsCard'
import { AnimatedGroup } from '../../components/ui/animated-group'
import { motion, AnimatePresence } from 'framer-motion'
import { usePageTitle } from '../../utils/usePageTitle'
import { IcPayments, IcChevron, IcMessagesNav } from './tabs/icons'
import { IcHome, IcCal, IcClock, IcWallet, IcPlus, IcStar, IcShield, IcPin, IcLogout, LiveIndicator } from './tabs/shared'
import { TABS, NAV_ITEMS } from './tabs/navigation'
import { BLUE, ROLE_LABELS, ROLE_ROUTES, bienLabel, bienComposition, fmtPrix, statutBien, buildCountSeries, BLUE_TX, lireOnglet } from './tabs/outils'
import type { Tab } from './tabs/outils'
import { MesBiensTab } from './tabs/MesBiensTab'
import { NotificationsTab } from './tabs/NotificationsTab'
import { MessagesTab } from './tabs/MessagesTab'
import { ReservationsTab } from './tabs/ReservationsTab'
import { LoyersTab } from './tabs/LoyersTab'
import { PortefeuilleTab } from './tabs/PortefeuilleTab'
import { TransactionsTab } from './tabs/TransactionsTab'
import { RolesTab } from './tabs/RolesTab'
import { ProfilTab } from './tabs/ProfilTab'
import CarouselPauseToggle from '../../components/CarouselPauseToggle'
import { useCarouselAutoplay } from '../../hooks/useCarouselAutoplay'
import { onActivateKey } from '../../utils/keyboard'
import type { Bien, Visite } from '../../types/api'
import type { LoyersDashboard, ProprioProfil } from '../../types/proprietaire'
import { withAlpha } from '../../utils/color'
import ErrorState from '../../components/ErrorState'
import { imageDeCouverture } from '../../utils/imageCouverture'
import { suffixeUnite } from '../../utils/prix'
import { avecPremier } from '../../utils/dateFormat'
import { accorder } from '../../utils/pluriel'
import { BadgeModification } from '../../components/BadgeModification'
import { TableauSquelette } from './tabs/TableauSquelette'

// ─── MAIN ─────────────────────────────────────────────────────────────────────

const PRIMARY_TABS: Tab[] = ['tableau', 'biens', 'reservations', 'loyers']

export default function ProprietaireDashboard() {
  usePageTitle('Espace propriétaire')
  const { user: authUser, logout, rolesActifs, activeRole, setActiveRole } = useAuth()
  const { unreadMessages, unreadAlertesEspace: unreadAlertes, refresh: refreshNotifications } = useNotifications()
  const navigate = useNavigate()
  const confirmerDeconnexion = useConfirmerDeconnexion()
  // Lot 14 : la barre du bas publie sa hauteur (--bottom-nav-h) ; le contenu, le bouton flottant et les toasts s'y calent.
  const barreBasRef = useRef<HTMLDivElement>(null)
  usePublierHauteurBarre(barreBasRef)
  const deconnecter = async () => { if (await confirmerDeconnexion()) { logout(); navigate('/login') } }
  const location = useLocation()
  // Le thème suit le réglage global (Profil > Paramètres > Apparence).
  const isDark = useTheme().theme === 'dark'
  // `location.state` est typé `any` par react-router : on le déclare avec sa vraie forme.
  const navState: { fromDetail?: boolean; tab?: Tab; convId?: number } | null = location.state
  const fromDetail = !!navState?.fromDetail
  const [isScrolled, setIsScrolled] = useState(fromDetail)
  const [menuOpen, setMenuOpen] = useState(false)
  const tabMounted = useRef(false)
  const [rolesMenuOpen, setRolesMenuOpen] = useState<'sidebar' | 'topbar' | null>(null)
  // Le trigger et le panneau du menu ne se touchent pas (marge de quelques px
  // entre les deux) : sans délai, quitter le trigger pour aller vers le
  // panneau traverse un instant une zone hors des deux éléments et ferme le
  // menu avant même de l'atteindre. On referme donc après un court délai,
  // annulé si le pointeur ré-entre sur le trigger OU le panneau entre-temps.
  const rolesMenuCloseTimer = useRef<number | null>(null)
  const openRolesMenu = (which: 'sidebar' | 'topbar') => {
    if (rolesMenuCloseTimer.current != null) { clearTimeout(rolesMenuCloseTimer.current); rolesMenuCloseTimer.current = null }
    setRolesMenuOpen(which)
  }
  const scheduleCloseRolesMenu = () => {
    if (rolesMenuCloseTimer.current != null) clearTimeout(rolesMenuCloseTimer.current)
    rolesMenuCloseTimer.current = window.setTimeout(() => setRolesMenuOpen(null), 250)
  }
  useEffect(() => () => { if (rolesMenuCloseTimer.current != null) clearTimeout(rolesMenuCloseTimer.current) }, [])
  // Le flyout sidebar utilise position:fixed avec des coordonnées calculées
  // au survol — la <nav> du menu est overflow-y-auto, ce qui rend son
  // overflow-x implicitement non "visible" (spec CSS) et couperait un
  // absolute positionné "left-full" en dehors de sa boîte.
  const goToRoleSpace = (role: string) => {
    setActiveRole(role)
    navigate(ROLE_ROUTES[role] || '/')
  }
  // Un onglet = une adresse (`?onglet=`) : le rechargement et le « Précédent » le retrouvent.
  const [searchParams, setSearchParams] = useSearchParams()
  const ongletUrl = lireOnglet(searchParams.get('onglet'))
  const tab: Tab = ongletUrl ?? navState?.tab ?? 'tableau'
  const setTab = (t: Tab) => {
    if (t !== tab) setSearchParams(t === 'tableau' ? {} : { onglet: t })
  }
  // Arrivée avec l'onglet dans l'état de navigation (fiche d'un bien, alerte) : on l'inscrit dans l'adresse.
  useEffect(() => {
    if (!ongletUrl && navState?.tab && navState.tab !== 'tableau') {
      setSearchParams({ onglet: navState.tab }, { replace: true, state: navState })
    }
  }, [ongletUrl, navState, setSearchParams])
  const [moreOpen, setMoreOpen] = useState(false)
  const [messagesInitConvId, setMessagesInitConvId] = useState<number | null>(navState?.convId ?? null)
  const [messagesInitDraft, setMessagesInitDraft] = useState<string | null>(null)
  const openTab = (t: Tab, convId?: number, draftMessage?: string) => {
    if (t === 'messages') {
      if (convId != null) setMessagesInitConvId(convId)
      if (draftMessage != null) setMessagesInitDraft(draftMessage)
    }
    setTab(t)
  }
  // Ignore le premier montage : isScrolled est déjà à la bonne valeur initiale
  // (pill si on vient du détail, false sinon). Les changements de tab suivants
  // remettent bien à zéro.
  useEffect(() => {
    if (!tabMounted.current) { tabMounted.current = true; return }
    setIsScrolled(false)
    setMenuOpen(false)
    if (tab !== 'messages') { setMessagesInitConvId(null); setMessagesInitDraft(null) }
  }, [tab])

  // Animation pill → pleine largeur à l'arrivée depuis la page détail
  useEffect(() => {
    if (!fromDetail) return
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setIsScrolled(false))
    })
    return () => cancelAnimationFrame(id)
  }, [fromDetail])

  const [user, setUser] = useState<ProprioProfil | null>(null)
  const [biens, setBiens] = useState<Bien[]>([])
  const { ref: carousel2Ref, index: carousel2Idx, setIndex: setCarousel2Idx, paused: carousel2Paused, togglePause: toggleCarousel2, autoplayAvailable, containerProps: carousel2Props } =
    useCarouselAutoplay(Math.min(5, biens.length))
  const [loading, setLoading] = useState(true)
  const [loyersDash, setLoyersDash] = useState<LoyersDashboard | null>(null)
  const [visites, setVisites] = useState<Visite[]>([])
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  // Échec d'un chargement demandé par la personne (ouverture ou « Réessayer ») ; un rafraîchissement
  // automatique qui échoue garde les données déjà affichées sans bruit.
  const [loadError, setLoadError] = useState(false)
  const [hoveredOverviewEl, setHoveredOverviewEl] = useState<string | null>(null)

  const loadData = async (silent = false) => {
    if (silent) setRefreshing(true)
    try {
      const [u, b, l, v] = await Promise.allSettled([
        userApi.me(), biensApi.mesBiens(), loyersApi.dashboard(), visitesApi.reservationsRecues(),
      ])
      if (u.status === 'fulfilled') setUser(u.value?.user || u.value)
      if (b.status === 'fulfilled') setBiens(Array.isArray(b.value) ? b.value : b.value.data || [])
      if (l.status === 'fulfilled') setLoyersDash(l.value)
      if (v.status === 'fulfilled') setVisites(Array.isArray(v.value) ? v.value : v.value.data || [])
      const echec = b.status === 'rejected' || l.status === 'rejected' || v.status === 'rejected'
      if (!echec) { setLoadError(false); setLastUpdated(new Date()) }
      else if (!silent) setLoadError(true)
    } catch {
      if (!silent) setLoadError(true)
    }
    setLoading(false)
    setRefreshing(false)
  }

  // Tableau de bord "temps réel" : première charge immédiate, puis on
  // rafraîchit silencieusement toutes les 30s (et quand l'onglet redevient
  // visible) tant qu'on reste sur l'onglet Tableau — pas de spinner plein
  // écran pour ces rafraîchissements, juste l'horodatage qui bouge.
  // Rechargé à chaque changement d'espace (BUG-04 du cahier des rôles, FE-A-004) : pas de données
  // d'un espace précédent après un aller-retour dans la même session.
  // oxlint-disable-next-line react-hooks/exhaustive-deps -- loadData est recréée à chaque rendu ; seul le changement d'espace doit recharger
  useEffect(() => { loadData() }, [activeRole])
  useEffect(() => {
    if (tab !== 'tableau') return
    // Onglet masqué : aucun rafraîchissement (la reprise de visibilité recharge déjà)
    const id = setInterval(() => { if (document.visibilityState === 'visible') loadData(true) }, 30000)
    const onVisible = () => { if (document.visibilityState === 'visible') loadData(true) }
    document.addEventListener('visibilitychange', onVisible)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVisible) }
  }, [tab])

  const me = user || authUser
  const initials = `${me?.prenom?.[0] || ''}${me?.nom?.[0] || ''}`.toUpperCase()
  const score = me?.score_credibilite ?? 100
  const reservationsEnAttente = visites.filter(v => v.statut === 'en_attente').length
  const totalVues = biens.reduce((s, b) => s + (b.nb_consultations || 0), 0)

  const visitesSeries6 = buildCountSeries(visites, v => v.date_souhaitee)
  const visitesMoisActuel = visitesSeries6[visitesSeries6.length - 1]?.value ?? 0
  const visitesMoisPrecedent = visitesSeries6[visitesSeries6.length - 2]?.value ?? 0
  const visitesTrendPct = visitesMoisPrecedent > 0
    ? Math.round(((visitesMoisActuel - visitesMoisPrecedent) / visitesMoisPrecedent) * 100)
    : undefined // mois précédent à 0 : pas de pourcentage défini (« +100 % » serait trompeur)

  const hasVisites = visitesSeries6.some(m => m.value > 0)

  // Alerte loyers — réutilise les données déjà chargées (loyersDash), sans
  // appel réseau supplémentaire ; masquée si rien à signaler.
  const loyersDashList = (loyersDash?.contrats || []).flatMap(c => c.loyers || [])
  const loyersEnRetardCount = loyersDash?.stats?.loyers_en_retard ?? loyersDashList.filter(l => l.statut === 'en_retard').length
  const loyersImpayesCount = loyersDashList.filter(l => l.statut === 'impaye').length

  const biensOccupes = biens.filter(b => b.statut === 'occupe').length
  const tauxOccupation = biens.length > 0 ? Math.round((biensOccupes / biens.length) * 100) : 0
  const biensApprouves = biens.filter(b => b.statut_moderation === 'approuve').length
  const biensEnAttente = biens.filter(b => b.statut_moderation === 'en_attente').length
  const biensRejetes   = biens.filter(b => b.statut_moderation === 'rejete').length

  const lastUpdatedLabel = lastUpdated
    ? lastUpdated.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : '—'

  return (
    <div className={`proprio-root${isDark ? '' : ' proprio-light'} flex flex-col h-full`}
      style={{ background: 'var(--p-deep)' }}>

      {/* ── Navbar animée (HeroHeader pattern) ── */}
      <header className={`fixed top-0 left-0 right-0 z-50 pointer-events-none transition-[padding] duration-300${isScrolled ? ' px-2' : ''}`}>
        <nav
          className="mx-auto pointer-events-auto border backdrop-blur-xl transition-all duration-300"
          style={{
            background: isScrolled ? 'var(--p-surface-glass)' : 'var(--p-surface)',
            borderColor: 'var(--p-border)',
            borderBottomWidth: isScrolled ? '1px' : '1px',
            borderTopWidth: isScrolled ? '1px' : '0px',
            borderLeftWidth: isScrolled ? '1px' : '0px',
            borderRightWidth: isScrolled ? '1px' : '0px',
            borderRadius: isScrolled ? '1rem' : '0px',
            marginTop: isScrolled ? '8px' : '0px',
            maxWidth: isScrolled ? '72rem' : '100%',
            paddingLeft: isScrolled ? '1rem' : '0.75rem',
            paddingRight: isScrolled ? '1rem' : '0.75rem',
            boxShadow: isScrolled ? '0 8px 32px rgba(0,0,0,0.14)' : '0 1px 0 rgba(212,168,71,0.15)',
          }}>
          <div className="flex items-center gap-3 py-3">

            {/* Logo */}
            <button onClick={() => { setTab('tableau'); setIsScrolled(false) }} className="flex items-center gap-2 flex-shrink-0">
              <img loading="lazy" src={logoUrl} alt="REFUGE" className="logo-refuge w-8 h-8 rounded-[8px] object-contain" />
              <span className="hidden sm:block font-black text-[13px] tracking-tight" style={{ color: BLUE_TX }}>REFUGE</span>
            </button>

            {/* Nav tabs — desktop large uniquement : en dessous, la barre du bas (4 onglets + Plus) prend le relais */}
            <div className="hidden xl:flex items-center gap-0.5 flex-1 justify-center">
              {NAV_ITEMS.map(item => {
                const active = tab === item.key
                const badge = item.key === 'messages' ? unreadMessages : item.key === 'reservations' ? reservationsEnAttente : 0
                return (
                  <button key={item.key}
                    onClick={() => { setTab(item.key); setIsScrolled(false); if (item.key === 'messages') refreshNotifications() }}
                    className="relative whitespace-nowrap text-[11px] font-semibold px-3 py-2 rounded-lg"
                    style={{
                      ...(active ? { color: BLUE_TX, background: withAlpha(BLUE, '14') } : { color: 'var(--p-muted)' }),
                      minHeight: '36px',
                      transition: 'color 0.2s ease, background 0.2s ease',
                    }}>
                    {item.label}
                    {badge > 0 && <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--c-red-ios)' }} />}
                  </button>
                )
              })}
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-2 ml-auto">
              {/* Alertes — onglet notifications interne à l'espace propriétaire */}
              <button onClick={() => setTab('notifications')} title="Notifications"
                className="relative w-8 h-8 rounded-lg flex items-center justify-center border transition-colors"
                style={{ borderColor: tab === 'notifications' ? BLUE : 'var(--p-border)', background: 'var(--p-card)', color: tab === 'notifications' ? BLUE_TX : 'var(--p-muted)' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                {unreadAlertes > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full" style={{ background: 'var(--c-red-ios)' }} />}
              </button>
              {/* Profile + roles flyout */}
              <div className="relative" onMouseEnter={() => openRolesMenu('topbar')} onMouseLeave={scheduleCloseRolesMenu}>
                <button onClick={() => setTab('profil')} aria-label="Mon profil"
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 border transition-colors"
                  style={{ borderColor: 'var(--p-border)', background: 'var(--p-card)' }}>
                  <div className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0" style={{ background: BLUE }}>
                    {loading ? '' : initials}
                  </div>
                  <span className="hidden lg:block text-[13px] font-semibold truncate max-w-[96px]" style={{ color: 'var(--p-text)' }}>
                    {loading ? '' : me?.prenom || ''}
                  </span>
                </button>
                {rolesMenuOpen === 'topbar' && rolesActifs.length > 1 && (
                  <div className="absolute right-0 top-full mt-2 w-52 rounded-xl border py-1.5 z-30"
                    style={{ background: 'var(--p-card)', borderColor: 'var(--p-border)', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}
                    onMouseEnter={() => openRolesMenu('topbar')} onMouseLeave={scheduleCloseRolesMenu}>
                    <p className="px-3.5 pb-1.5 pt-1 text-[10px] font-bold" style={{ color: 'var(--p-muted)' }}>Mes espaces</p>
                    {rolesActifs.map(r => (
                      <button key={r} onClick={() => goToRoleSpace(r)}
                        className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm text-left transition-colors"
                        style={{ color: r === activeRole ? BLUE_TX : 'var(--p-text)', fontWeight: r === activeRole ? 700 : 500 }}>
                        {ROLE_LABELS[r] || r}
                        {r === activeRole && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0" style={{ background: withAlpha(BLUE, '22'), color: BLUE_TX }}>Actuel</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {/* Déconnexion — desktop */}
              <button onClick={() => void deconnecter()} title="Déconnexion"
                className="hidden xl:flex h-8 rounded-lg items-center justify-center gap-2 px-3 border transition-colors text-xs font-bold"
                style={{ borderColor: 'var(--p-border)', background: 'var(--p-card)', color: 'var(--tx-red)' }}>
                <IcLogout />
                <span>Déconnexion</span>
              </button>
              {/* Hamburger — mobile */}
              <button onClick={() => setMenuOpen(o => !o)} aria-expanded={menuOpen} aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
                className="xl:hidden w-8 h-8 rounded-lg flex items-center justify-center border"
                style={{ borderColor: 'var(--p-border)', background: 'var(--p-card)', color: 'var(--p-muted)' }}>
                <div style={{ width: 18, height: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <motion.span animate={menuOpen ? { rotate: 45, y: 6 } : { rotate: 0, y: 0 }} transition={{ duration: 0.32, ease: [0.4, 0, 0.2, 1] }} style={{ display: 'block', height: 2, borderRadius: 2, background: 'currentColor', transformOrigin: 'center' }} />
                  <motion.span animate={menuOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }} transition={{ duration: 0.22, ease: 'easeInOut' }} style={{ display: 'block', height: 2, borderRadius: 2, background: 'currentColor' }} />
                  <motion.span animate={menuOpen ? { rotate: -45, y: -6 } : { rotate: 0, y: 0 }} transition={{ duration: 0.32, ease: [0.4, 0, 0.2, 1] }} style={{ display: 'block', height: 2, borderRadius: 2, background: 'currentColor', transformOrigin: 'center' }} />
                </div>
              </button>
            </div>
          </div>

          {/* Mobile dropdown */}
          <AnimatePresence initial={false}>
            {menuOpen && (
              <motion.div
                className="xl:hidden overflow-hidden"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.32, ease: [0.4, 0, 0.2, 1] }}
              >
                <div className="border-t pb-4 pt-3" style={{ borderColor: 'var(--p-border)' }}>
                  <div className="grid grid-cols-4 gap-1">
                    {NAV_ITEMS.map(item => {
                      const active = tab === item.key
                      return (
                        <button key={item.key}
                          onClick={() => { setTab(item.key); setMenuOpen(false); setIsScrolled(false); if (item.key === 'messages') refreshNotifications() }}
                          className="flex flex-col items-center gap-1.5 py-3 rounded-xl text-[11px] font-medium transition-all"
                          style={active ? { color: BLUE_TX, background: withAlpha(BLUE, '14'), fontWeight: 700 } : { color: 'var(--p-muted)' }}>
                          {item.icon}
                          <span className="truncate w-full text-center px-1">{item.label}</span>
                        </button>
                      )
                    })}
                    <button onClick={() => void deconnecter()}
                      className="flex flex-col items-center gap-1.5 py-3 rounded-xl text-[11px] font-medium"
                      style={{ color: 'var(--tx-red)' }}>
                      <IcLogout />
                      <span>Déconnexion</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      </header>

      {/* ── Content area ── */}
      <div className="flex-1 overflow-hidden flex flex-col" style={{ paddingTop: '4rem', paddingBottom: 'var(--bottom-nav-h, 0px)' }}>
        <div className="flex-1 overflow-hidden flex flex-col">
        {tab === 'tableau' && (
          <div className="flex-1 overflow-y-auto overflow-x-hidden" onScroll={(e) => setIsScrolled(e.currentTarget.scrollTop > 50)}>
            {/* ── Hero photo ── */}
            <div className="relative overflow-hidden mx-5 md:mx-8 xl:mx-10 mt-5 rounded-2xl">
              <img loading="lazy" src={villaImg} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: 'center 30%' }} />
              <div className="absolute inset-0" style={{ background: 'var(--h-night)', opacity: 0.82 }} />

              <div className="relative px-5 md:px-8 py-7">
                {/* Eyebrow */}
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-px w-6" style={{ background: 'rgb(255,255,255)' }} />
                  <p className="text-[10px] font-bold" style={{ color: 'rgb(255,255,255)' }}>Espace propriétaire</p>
                </div>

                <h1 className="text-[32px] md:text-[40px] font-black tracking-tight leading-[1.1] text-white">
                  Bonjour{me?.prenom ? `,` : ''}<br />
                  {me?.prenom && <span style={{ color: 'rgb(255,255,255)' }}>{me.prenom}</span>}
                  {!me?.prenom && <span style={{ color: 'rgb(255,255,255)' }}>Propriétaire</span>}
                </h1>
                <p className="text-[12px] mt-2.5 text-white/80 font-medium">
                  {avecPremier(new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}
                </p>

                {/* Mini stats pills glassmorphic */}
                <div className="flex gap-3 mt-7 overflow-x-auto scrollbar-hide pb-0.5">
                  {[
                    { icon: <IcHome />, value: `${biens.length}`, label: accorder(biens.length, 'Bien') },
                    { icon: <IcStar />, value: `${me?.nb_etoiles ?? 0}`, label: accorder(me?.nb_etoiles ?? 0, 'Étoile') },
                    { icon: <IcShield />, value: `${score}`, label: 'Score' },
                    { icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"/><circle cx="12" cy="12" r="3"/></svg>, value: `${totalVues}`, label: accorder(totalVues, 'Vue') },
                  ].map(s => (
                    <div key={s.label} className="flex-shrink-0 flex flex-col items-center gap-1.5 rounded-2xl px-4 py-3"
                      style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.14)', minWidth: '68px', minHeight: '44px' }}>
                      <span style={{ color: 'var(--h-on-night-accent)' }}>{s.icon}</span>
                      <p className="font-black text-[18px] leading-none text-white">{loading ? '–' : s.value}</p>
                      <p className="text-[9px] font-bold" style={{ color: 'rgba(255,255,255,0.8)' }}>{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Contenu sous le hero ── */}
            <div className="px-5 md:px-8 xl:px-10 py-6">
              {loading ? <TableauSquelette /> : (
              <AnimatedGroup
                preset="blur-slide"
                stagger={0.08}
                variants={{
                  container: { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.08 } } },
                  item: { hidden: { opacity: 0, scale: 0.92, y: 16 }, visible: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 22 } } },
                }}>

              {loadError && (
                <div className="rounded-2xl mb-5 border" style={{ background: 'var(--p-card)', borderColor: 'var(--p-border)' }}>
                  <ErrorState palette="proprietaire" title="Impossible de charger votre tableau de bord" hint="Certaines informations peuvent être manquantes. Vérifiez votre connexion et réessayez." onRetry={() => loadData()} className="py-6" />
                </div>
              )}

              {/* Alert loyers */}
              {(loyersImpayesCount > 0 || loyersEnRetardCount > 0) && (
                <button onClick={() => setTab('loyers')} aria-label="Voir les loyers en retard"
                  className="w-full flex items-center gap-3 rounded-2xl mb-5 p-4 border text-left cursor-pointer transition-all duration-200 hover:scale-[1.01] hover:shadow-[0_4px_16px_rgba(244,67,54,0.12)]"
                  style={{ background: 'rgba(244,67,54,0.031)', borderColor: 'rgba(244,67,54,0.157)', minHeight: '56px' }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(244,67,54,0.094)' }}>
                    <span style={{ color: 'var(--c-red-material)' }}><IcClock /></span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm" style={{ color: 'var(--p-text)' }}>
                      {loyersImpayesCount > 0 && `${loyersImpayesCount} loyer${loyersImpayesCount > 1 ? 's' : ''} impayé${loyersImpayesCount > 1 ? 's' : ''}`}
                      {loyersImpayesCount > 0 && loyersEnRetardCount > 0 && ' · '}
                      {loyersEnRetardCount > 0 && `${loyersEnRetardCount} en retard`}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--p-muted)' }}>Nécessite votre attention</p>
                  </div>
                  <span style={{ color: 'var(--p-muted)' }}><IcChevron /></span>
                </button>
              )}

              {/* ── Actions rapides — chips scrollables ── */}
              <div className="flex items-center justify-between mb-3">
                <p className="text-[11px] font-bold" style={{ color: 'var(--p-muted)' }}>Actions rapides</p>
                <LiveIndicator label={lastUpdatedLabel} refreshing={refreshing} />
              </div>
              <div className="flex gap-2.5 mb-7 overflow-x-auto scrollbar-hide pb-1">
                {[
                  { icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>, color: BLUE_TX, label: 'Publier un bien', action: () => navigate('/nouveau-bien') },
                  { icon: <IcCal />, color: 'var(--tx-blue)', label: 'Réservations', badge: reservationsEnAttente, action: () => setTab('reservations') },
                  { icon: <IcPayments />, color: 'var(--tx-green)', label: 'Loyers', badge: loyersImpayesCount + loyersEnRetardCount, action: () => setTab('loyers') },
                  { icon: <IcMessagesNav />, color: 'var(--c-accent)', label: 'Messages', badge: unreadMessages, action: () => { setTab('messages'); refreshNotifications() } },
                  { icon: <IcWallet />, color: '#A78BFA', label: 'Portefeuille', action: () => setTab('portefeuille') },
                ].map(q => (
                  <button key={q.label} onClick={q.action} aria-label={q.label}
                    className="relative flex-shrink-0 flex items-center gap-2.5 rounded-full px-4 py-2.5 transition-all duration-200"
                    style={{ background: hoveredOverviewEl === `chip-${q.label}` ? withAlpha(q.color, '22') : withAlpha(q.color, '12'), border: `1.5px solid ${withAlpha(q.color, '30')}`, minHeight: '44px', boxShadow: hoveredOverviewEl === `chip-${q.label}` ? `0 4px 16px ${withAlpha(q.color, '25')}` : 'none' }}
                    onMouseEnter={() => setHoveredOverviewEl(`chip-${q.label}`)}
                    onMouseLeave={() => setHoveredOverviewEl(null)}>
                    <span style={{ color: q.color }}>{q.icon}</span>
                    <span className="text-[12px] font-semibold whitespace-nowrap" style={{ color: 'var(--p-text)' }}>{q.label}</span>
                    {(q.badge ?? 0) > 0 && (
                      <span className="flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[9px] font-black text-white" style={{ background: 'var(--c-red-ios)' }}>
                        {(q.badge ?? 0) > 9 ? '9+' : q.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* ── Carte portefeuille biens — PropertyStatsCard ── */}
              <div className="sticky top-0 z-10 flex items-center justify-between py-2 mb-2 -mx-1 px-1" style={{ background: 'var(--p-deep)' }}>
                <p className="text-[11px] font-bold" style={{ color: 'var(--p-muted)' }}>Mes biens</p>
                <span className="text-[13px] font-black" style={{ color: BLUE_TX }}>{biens.length}</span>
              </div>
              <div className="mb-5 mx-auto w-full px-2" style={{ maxWidth: '72rem' }}>
                <PropertyStatsCard
                  title="Mes biens"   
                  total={biens.length}
                  dark={isDark}
                  stats={[
                    { label: 'Total',       value: biens.length,   color: BLUE_TX      },
                    { label: 'Publiés',     value: biensApprouves, color: 'var(--tx-green)' },
                    { label: 'En attente',  value: biensEnAttente, color: 'var(--tx-amber)' },
                    { label: 'Rejetés',     value: biensRejetes,   color: 'var(--tx-red)' },
                  ]}
                />
              </div>

              {/* Activité — visites + occupation */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-20 mb-7">
                {[
                  {
                    label: 'Visites ce mois',
                    value: `${visitesMoisActuel}`,
                    sub: hasVisites && visitesTrendPct !== undefined
                      ? `${visitesTrendPct >= 0 ? '↑' : '↓'} ${Math.abs(visitesTrendPct)}% vs mois dernier`
                      : '— vs mois dernier',
                    subColor: hasVisites && visitesTrendPct !== undefined
                      ? (visitesTrendPct >= 0 ? 'var(--c-success)' : 'var(--c-danger)')
                      : undefined,
                    color: 'var(--c-purple-dark)',
                    icon: <IcCal />,
                  },
                  {
                    label: "Taux d'occupation",
                    value: `${tauxOccupation}%`,
                    sub: `${biensOccupes} / ${biens.length} ${accorder(biens.length, 'bien')}`,
                    color: 'var(--tx-green)',
                    icon: <IcHome />,
                  },
                ].map(card => (
                  <div key={card.label}>
                    <div className="flex flex-col items-center text-center rounded-2xl px-5 py-4 sm:px-8 sm:py-5 flex-shrink-0 w-[42vw] sm:w-auto"
                      style={{
                        background: 'var(--p-card)',
                        border: '1px solid var(--p-border)',
                        boxShadow: '0 1px 2px rgba(15,23,42,0.04), 0 4px 12px rgba(15,23,42,0.06)',
                      }}>
                      <span className="flex items-center justify-center w-10 h-10 rounded-full mb-2.5 flex-shrink-0"
                        style={{ background: withAlpha(card.color, '18'), color: card.color }}>
                        {card.icon}
                      </span>
                      <p className="font-black text-[26px] leading-none mb-1" style={{ color: card.color }}>
                        {card.value}
                      </p>
                      <p className="text-[11px] font-semibold mb-1" style={{ color: 'var(--p-muted)' }}>
                        {card.label}
                      </p>
                      {card.sub && (
                        <p className="text-[10px]" style={{ color: card.subColor ?? 'var(--p-muted)' }}>
                          {card.sub}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* ── 5 derniers biens en carousel ── */}
              {biens.length > 0 && (() => {
                const recentBiens = [...biens]
                  .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
                  .slice(0, 5)
                return (
                  <div className="mb-2">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-[11px] font-bold" style={{ color: 'var(--p-muted)' }}>Mes biens récents</p>
                      <button onClick={() => setTab('biens')} className="inline-flex min-h-[44px] items-center px-2 -mr-2 text-xs font-bold" style={{ color: BLUE_TX }}>Voir tout →</button>
                    </div>
                    <div
                      ref={carousel2Ref}
                      role="region" aria-label="Mes biens récents" tabIndex={0}
                      className="flex gap-5 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory"
                      {...carousel2Props}
                    >
                      {recentBiens.map(b => {
                        const { label: sLabel, color: sColor } = statutBien(b.statut_moderation || 'en_attente')
                        const loc = b.localisation
                        const adresse = loc ? `${loc.quartier ? loc.quartier + ', ' : ''}${loc.ville || ''}` : '—'
                        const cover = b.photos?.find(p => p.is_cover) || b.photos?.[0]
                        const compo = bienComposition(b)
                        return (
                          <div
                            key={b.id}
                            className="flex-shrink-0 snap-start group rounded-2xl overflow-hidden cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(75,107,255,0.14)] w-[85%] md:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)]"
                            style={{ background: 'var(--p-card)', border: '1px solid var(--p-border)' }}
                            role="button" tabIndex={0}
                            onKeyDown={onActivateKey(() => navigate(`/proprietaire/biens/${b.id}`, { state: { fromDashboard: true } }))}
                            onClick={() => navigate(`/proprietaire/biens/${b.id}`, { state: { fromDashboard: true } })}
                          >
                            <div className="relative overflow-hidden" style={{ height: 160 }}>
                              {cover?.url
                                ? <img loading="lazy" {...imageDeCouverture([cover], undefined, '(max-width: 768px) 85vw, 400px')} alt={bienLabel(b)} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                : <div className="w-full h-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, #1a2a4a, ${withAlpha(BLUE, '30')})` }}>
                                    <svg viewBox="0 0 24 24" fill="none" stroke={BLUE} strokeWidth={1.2} className="w-10 h-10 opacity-40"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                                  </div>
                              }
                              <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 55%)' }} />
                              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold text-white" style={{ background: sColor }}>{sLabel}</span>
                              <span className="absolute top-3 right-3 px-2 py-1 rounded-full text-[10px] font-bold" style={{ background: 'rgba(0,0,0,0.50)', color: 'rgb(255,255,255)' }}>
                                {b.transaction === 'location' ? 'À louer' : 'À vendre'}
                              </span>
                              <div className="absolute bottom-3 left-3 right-3">
                                <p className="text-white font-black text-[15px] leading-none drop-shadow">
                                  {fmtPrix(b.prix)}{suffixeUnite(b) && <span className="text-[11px] font-normal text-white/70"> {suffixeUnite(b)}</span>}
                                </p>
                              </div>
                            </div>
                            <div className="p-3">
                              <p className="font-bold text-[14px] leading-tight mb-1.5 truncate" style={{ color: 'var(--p-text)' }}>{bienLabel(b)}</p>
                              <BadgeModification bien={b} />
                              <div className="flex items-center gap-1 mb-2">
                                <span style={{ color: 'var(--p-muted)' }}><IcPin /></span>
                                <span className="text-xs truncate" style={{ color: 'var(--p-muted)' }}>{adresse}</span>
                              </div>
                              {compo && (
                                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ background: 'var(--p-border)', color: 'var(--p-muted)' }}>{compo}</span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    {recentBiens.length > 3 && (
                      <div className="flex justify-center items-center gap-2 mt-4">
                        {autoplayAvailable && <CarouselPauseToggle paused={carousel2Paused} onToggle={toggleCarousel2} subject="mes biens récents" />}
                        {recentBiens.map((_, i) => (
                          <button
                            key={i}
                            aria-label={`Afficher le bien ${i + 1} sur ${recentBiens.length}`}
                            aria-current={carousel2Idx === i}
                            onClick={() => {
                              const el = carousel2Ref.current
                              if (!el) return
                              const cardW = el.scrollWidth / recentBiens.length
                              el.scrollTo({ left: cardW * i, behavior: 'smooth' })
                              setCarousel2Idx(i)
                            }}
                            style={{ width: carousel2Idx === i ? 20 : 8, height: 8, borderRadius: 4, background: carousel2Idx === i ? 'var(--c-brand)' : 'rgba(75,107,255,0.25)', transition: 'all 0.3s ease', border: 'none', cursor: 'pointer', padding: 0 }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })()}

              </AnimatedGroup>
              )}
              <div className="h-24 xl:h-8" />
            </div>
          </div>
        )}
        {tab === 'biens'        && <MesBiensTab onScrolled={setIsScrolled} />}
        {tab === 'reservations' && <ReservationsTab biens={biens} onScrolled={setIsScrolled} onOpenMessages={(convId, draft) => openTab('messages', convId, draft)} />}
        {tab === 'messages'      && <MessagesTab initialConvId={messagesInitConvId} initialDraft={messagesInitDraft} />}
        {tab === 'notifications' && <NotificationsTab onOpenTab={openTab} />}
        {tab === 'loyers'        && <LoyersTab onScrolled={setIsScrolled} />}
        {tab === 'portefeuille' && <PortefeuilleTab onOpenTransactions={() => setTab('transactions')} />}
        {tab === 'transactions' && <TransactionsTab />}
        {tab === 'roles'        && <RolesTab />}
        {tab === 'profil'       && <ProfilTab user={me} biens={biens} visites={visites} onOpenTransactions={() => setTab('transactions')} onOpenRoles={() => setTab('roles')} onScrolled={setIsScrolled} />}
      </div>

      </div>

      {/* FAB */}
      {(tab === 'tableau' || tab === 'biens') && (
        <div className="xl:hidden fixed right-4 md:right-8 z-20" style={{ bottom: 'calc(var(--bottom-nav-h, 0px) + 16px)' }}>
          <button onClick={() => navigate('/nouveau-bien')}
            className="flex items-center gap-2 px-5 py-3.5 rounded-full font-bold shadow-lg active:scale-95 md:hover:-translate-y-0.5 transition-transform"
            style={{ background: 'var(--h-active-bg)', color: 'rgb(255,255,255)' }}>
            <IcPlus /> Publier un bien
          </button>
        </div>
      )}

      {/* Bottom Nav — fixed, mobile & tablet */}
      <div ref={barreBasRef} className="xl:hidden fixed bottom-0 left-0 right-0 z-40" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <div style={{ background: 'var(--p-surface)', borderTop: '1px solid var(--p-border)', boxShadow: '0 -4px 24px rgba(0,0,0,0.30)' }}>
          <div className="flex items-center justify-around px-2 py-2 max-w-lg mx-auto">
            {/* 4 onglets principaux + « Plus » (barre limitée à 5 entrées, comme l'app mobile) */}
            {TABS.filter(t => PRIMARY_TABS.includes(t.key)).map(t => {
              const active = tab === t.key
              return (
                <button key={t.key} onClick={() => setTab(t.key)}
                  aria-label={t.label} aria-current={active ? 'page' : undefined}
                  className="relative flex flex-col items-center gap-0.5 px-2 py-1.5 min-w-[60px] rounded-[14px] transition-all"
                  style={active ? { background: withAlpha(BLUE, '14') } : {}}>
                  <span style={{ color: active ? BLUE_TX : 'var(--p-muted)' }}>{t.icon}</span>
                  <span className="text-[10px] font-semibold" style={{ color: active ? 'var(--p-accent-text)' : 'var(--p-muted)' }}>{t.label}</span>
                </button>
              )
            })}
            {(() => {
              const moreActive = !PRIMARY_TABS.includes(tab)
              const moreBadge = unreadMessages + unreadAlertes
              return (
                <button onClick={() => setMoreOpen(true)} aria-haspopup="dialog" aria-expanded={moreOpen}
                  aria-label={'Plus' + (moreBadge > 0 ? `, ${moreBadge} non lu${moreBadge > 1 ? 's' : ''}` : '')}
                  className="relative flex flex-col items-center gap-0.5 px-2 py-1.5 min-w-[60px] rounded-[14px] transition-all"
                  style={moreActive ? { background: withAlpha(BLUE, '14') } : {}}>
                  <span className="relative" style={{ color: moreActive ? 'var(--p-accent-text)' : 'var(--p-muted)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>
                    {moreBadge > 0 && (
                      <span className="absolute -top-1.5 -right-2 flex items-center justify-center min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-bold text-white" style={{ background: 'var(--c-red-ios)' }}>
                        {moreBadge > 9 ? '9+' : moreBadge}
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] font-semibold" style={{ color: moreActive ? BLUE_TX : 'var(--p-muted)' }}>
                    {moreActive ? (NAV_ITEMS.find(n => n.key === tab)?.label ?? 'Plus') : 'Plus'}
                  </span>
                </button>
              )
            })()}
          </div>
        </div>
      </div>

      <ModalSheet open={moreOpen} onClose={() => setMoreOpen(false)} label="Plus d'options">
        <div className="rounded-t-3xl p-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]" style={{ background: 'var(--p-surface)' }}>
          <div className="w-10 h-1 rounded-full mx-auto mb-4" style={{ background: 'var(--p-border)' }} />
          <ul className="grid grid-cols-3 gap-2">
            {NAV_ITEMS.filter(n => !PRIMARY_TABS.includes(n.key)).map(n => {
              const badge = n.key === 'messages' ? unreadMessages : n.key === 'notifications' ? unreadAlertes : 0
              const active = tab === n.key
              return (
                <li key={n.key}>
                  <button
                    onClick={() => { setTab(n.key); setMoreOpen(false); if (n.key === 'messages' || n.key === 'notifications') refreshNotifications() }}
                    className="relative w-full flex flex-col items-center gap-1.5 py-3.5 rounded-2xl text-xs font-semibold"
                    style={{ background: active ? withAlpha(BLUE, '14') : 'var(--p-bg, transparent)', color: active ? BLUE_TX : 'var(--p-text)', border: '1px solid var(--p-border)' }}>
                    <span style={{ color: active ? BLUE_TX : 'var(--p-muted)' }}>{n.icon}</span>
                    {n.label}
                    {badge > 0 && (
                      <span className="absolute top-2 right-3 flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold text-white" style={{ background: 'var(--c-red-ios)' }}>
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </ModalSheet>
    </div>
  )
}
