import { useState, useRef } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import { usePageTitle } from '../../utils/usePageTitle'
import img1 from '../../assets/onboarding-1.webp'
import img2 from '../../assets/onboarding-2.webp'
import img3 from '../../assets/onboarding-3.webp'
import logoUrl from '../../assets/REFUGE-ICON.webp'
import { withAlpha } from '../../utils/color'
import { INSCRIPTION_PROPRIETAIRES_UNIQUEMENT as PROPRIO_SEUL } from '../../config/inscription'
import { PARCOURS_TERMINE } from './parcoursAccueil'

const SLIDES = [
  {
    accent: 'var(--c-brand)',
    image: img1,
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2}>
        <circle cx="11" cy="11" r="8" /><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35" />
      </svg>
    ),
    title: 'Trouvez votre\nlogement idéal',
    subtitle: 'Recherchez des logements à Cotonou et Abomey-Calavi et réservez vos visites en quelques clics.',
    features: ['Recherche avancée', 'Filtres intelligents', 'Résultats en temps réel'],
    btnLabel: 'Commencer',
  },
  {
    accent: 'var(--c-accent)',
    image: img2,
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
    title: 'Planifiez vos\nvisites facilement',
    subtitle: "Réservez un créneau et payez en ligne. Le propriétaire vous contacte directement.",
    features: ['Réservation en ligne', 'Confirmation rapide', 'Rappels automatiques'],
    btnLabel: 'Continuer',
  },
  {
    accent: 'var(--c-success)',
    image: img3,
    icon: (
      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    title: 'Sécurisé et\ntransparent',
    subtitle: 'Paiements via Mobile Money, reçus automatiques et annonces modérées avant publication.',
    features: ['Mobile Money', 'Reçus automatiques', 'Annonces modérées'],
    btnLabel: "C'est parti",
  },
]

/** Inscription propriétaire uniquement : les diaporamas sont destinés aux chercheurs de logement, on les saute. */
export default function OnboardingPage() {
  if (PROPRIO_SEUL) return <Navigate to="/onboarding/destination" state={{ objectif: 'proprietaire' }} replace />
  return <Diaporama />
}

function Diaporama() {
  usePageTitle('Bienvenue sur REFUGE')
  const navigate = useNavigate()
  // Retour depuis l'étape suivante : on revient à l'écran qu'on avait quitté.
  const location = useLocation()
  const [current, setCurrent] = useState(() => (location.state as { ecran?: number } | null)?.ecran ?? 0)
  const touchStartX = useRef(0)
  const touchEndX = useRef(0)

  const slide = SLIDES[current]

  const goTo = (idx: number) => { if (idx >= 0 && idx < SLIDES.length) setCurrent(idx) }

  const next = () => {
    if (current < SLIDES.length - 1) setCurrent(current + 1)
    else {
      sessionStorage.removeItem(PARCOURS_TERMINE)
      navigate('.', { replace: true, state: { ecran: current } })
      navigate('/onboarding/projet')
    }
  }

  const skip = () => {
    localStorage.setItem('rg_onboarded', 'true')
    navigate('/', { replace: true })
  }

  const onTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX }
  const onTouchEnd = (e: React.TouchEvent) => {
    touchEndX.current = e.changedTouches[0].clientX
    const diff = touchStartX.current - touchEndX.current
    if (Math.abs(diff) > 50) {
      if (diff > 0) { if (current < SLIDES.length - 1) setCurrent(current + 1) }
      else { if (current > 0) setCurrent(current - 1) }
    }
  }

  return (
    <div
      className="min-h-dvh relative overflow-hidden flex flex-col select-none"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Images de fond — transition opacity */}
      {SLIDES.map((s, i) => (
        <img
          key={i}
          loading="lazy"
          src={s.image}
          alt=""
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
          style={{ opacity: i === current ? 1 : 0 }}
        />
      ))}

      {/* Overlay dégradé du bas */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{ background: `linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.55) 50%, rgba(0,0,0,0.22) 100%)` }}
      />

      <div className="relative z-10 flex flex-col min-h-dvh">

        {/* Top bar */}
        <div className="flex items-center justify-between px-6 md:px-16 pt-14 pb-4">
          {current > 0 ? (
            <button aria-label="Étape précédente"
              onClick={() => goTo(current - 1)}
              className="w-10 h-10 flex items-center justify-center rounded-[12px]"
              style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)' }}
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="logo-tile w-[52px] h-[52px] flex items-center justify-center rounded-[15px] flex-shrink-0">
                <img loading="lazy" src={logoUrl} alt="REFUGE" style={{ width: 36, height: 36, objectFit: 'contain' }} />
              </div>
              <span className="font-bold text-lg tracking-tight" style={{ color: 'var(--c-cyan)' }}>REFUGE</span>
            </div>
          )}

          <div className="px-3.5 py-1.5 rounded-full text-white text-[12px] font-semibold" style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)' }}>
            {current + 1} / {SLIDES.length}
          </div>

          <button onClick={skip} className="px-3.5 py-1.5 rounded-full text-white text-[13px] font-medium" style={{ background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)' }}>
            Passer
          </button>
        </div>

        <div className="flex-1" />

        {/* Contenu bas — key=current force le re-render et rejoue l'animation */}
        <div key={current} className="px-7 md:px-16 pb-10 md:pb-16">

          {/* Icone + dots */}
          <div className="flex items-center gap-3 mb-5 anim-fade-up">
            <div className="w-11 h-11 rounded-[13px] flex items-center justify-center flex-shrink-0 anim-bounce-in" style={{ background: slide.accent, boxShadow: `0 4px 12px ${withAlpha(slide.accent, '66')}` }}>
              {slide.icon}
            </div>
            <div className="flex items-center gap-1.5">
              {SLIDES.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Écran ${i + 1} sur ${SLIDES.length}`}
                  aria-current={i === current ? 'step' : undefined}
                  className="h-2 rounded-full cursor-pointer transition-all duration-300"
                  style={{ width: i === current ? 28 : 8, background: i === current ? slide.accent : 'rgba(255,255,255,0.3)' }}
                />
              ))}
            </div>
          </div>

          <h1
            className="text-white font-bold leading-[1.1] tracking-tight mb-3 anim-blur-up d-100"
            style={{ fontSize: 'clamp(2rem, 4vw, 3.8rem)', whiteSpace: 'pre-line' }}
          >
            {slide.title}
          </h1>
          <p className="text-white/65 leading-relaxed mb-6 anim-fade-up d-200" style={{ fontSize: 'clamp(0.875rem, 1.5vw, 1.1rem)' }}>
            {slide.subtitle}
          </p>

          <div className="flex flex-wrap gap-2 mb-7 anim-fade-up d-300">
            {slide.features.map((f, i) => (
              <div
                key={i}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium text-white/90 anim-scale-in"
                style={{
                  background: `${withAlpha(slide.accent, '33')}`,
                  border: `1px solid ${withAlpha(slide.accent, '55')}`,
                  animationDelay: `${300 + i * 60}ms`,
                }}
              >
                <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke={slide.accent} strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                {f}
              </div>
            ))}
          </div>

          <button
            onClick={next}
            className="w-full md:w-auto md:px-12 h-[54px] rounded-[16px] flex items-center justify-center gap-3 font-bold text-white text-base hover:opacity-90 transition-opacity anim-scale-in d-500 btn-press"
            style={{ background: slide.accent, boxShadow: `0 4px 16px ${withAlpha(slide.accent, '55')}` }}
          >
            <span>{slide.btnLabel}</span>
            <div className="w-7 h-7 rounded-[8px] flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.2)' }}>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}
