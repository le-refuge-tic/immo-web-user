import type { Bien } from '../types/api'

/** Une modification de l'annonce attend la décision d'un administrateur : l'ancienne version reste en ligne. */
export function BadgeModification({ bien }: { bien: Pick<Bien, 'modification_en_attente'> }) {
  if (!bien.modification_en_attente) return null
  return (
    <span className="inline-block mb-2 px-2 py-0.5 rounded-full text-[10px] font-bold"
      style={{ background: 'rgba(255,152,0,0.12)', color: 'var(--tx-amber)' }}>
      Modification en attente
    </span>
  )
}
