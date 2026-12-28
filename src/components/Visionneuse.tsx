import { useEffect, useRef } from 'react'
import { ModalSheet } from './ui/ModalSheet'
import { indexVoisin, pasDeLaTouche, pasDuGlissement } from './visionneuseLogique'

interface Props {
  ouverte: boolean
  onFermer: () => void
  urls: string[]
  index: number
  setIndex: (updater: (i: number) => number) => void
  alt: string
}

const BOUTON = 'absolute w-11 h-11 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/30 text-white'

/** Photos en plein écran : flèches, Échap, ✕ et glissement du doigt. */
export default function Visionneuse({ ouverte, onFermer, urls, index, setIndex, alt }: Props) {
  const departX = useRef<number | null>(null)
  const total = urls.length
  const aller = (pas: number) => { if (pas && total > 1) setIndex(i => indexVoisin(i, pas, total)) }
  const allerRef = useRef(aller)
  useEffect(() => { allerRef.current = aller })

  useEffect(() => {
    if (!ouverte) return
    const touche = (e: KeyboardEvent) => allerRef.current(pasDeLaTouche(e.key))
    document.addEventListener('keydown', touche)
    return () => document.removeEventListener('keydown', touche)
  }, [ouverte])

  return (
    <ModalSheet open={ouverte} onClose={onFermer} label="Photos en plein écran" placement="center"
      panelClassName="relative w-full h-full" backdropOpacity={0.95} zIndex={1000}>
      <div className="w-full h-full flex items-center justify-center touch-pan-y"
        onTouchStart={e => { departX.current = e.touches[0].clientX }}
        onTouchEnd={e => {
          if (departX.current !== null) aller(pasDuGlissement(departX.current, e.changedTouches[0].clientX))
          departX.current = null
        }}>
        <img src={urls[index]} alt={alt} className="max-w-full max-h-full object-contain select-none" />
      </div>
      <button type="button" onClick={onFermer} aria-label="Fermer" className={`${BOUTON} top-[env(safe-area-inset-top,0px)] right-0`}>✕</button>
      {total > 1 && (
        <>
          <button type="button" onClick={() => aller(-1)} aria-label="Photo précédente" className={`${BOUTON} left-0 top-1/2 -translate-y-1/2`}>‹</button>
          <button type="button" onClick={() => aller(1)} aria-label="Photo suivante" className={`${BOUTON} right-0 top-1/2 -translate-y-1/2`}>›</button>
          <p aria-live="polite" className="absolute bottom-0 left-1/2 -translate-x-1/2 bg-black/60 text-white text-sm px-3 py-1.5 rounded-full">
            {index + 1} / {total}
          </p>
        </>
      )}
    </ModalSheet>
  )
}
