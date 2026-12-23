import { Link } from 'react-router-dom'
import BienCard from '../../../components/BienCard'
import type { Bien } from '../../../types/api'

/** Derniers biens d’une opération, à partir de `lg` ; en dessous : RecentMobile. */
export default function RecentRow({ titre, lien, biens, favIds, onFavoriteToggle }: {
  titre: string
  lien: string
  biens: Bien[]
  favIds: Set<number>
  onFavoriteToggle: (id: number, added: boolean) => void
}) {
  if (biens.length === 0) return null
  return (
    <section className="hidden lg:block max-w-[1180px] mx-auto px-8 pt-12">
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--h-text)' }}>{titre}</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--h-muted)' }}>Les dernières annonces publiées.</p>
        </div>
        <Link to={lien} className="text-sm font-semibold py-2" style={{ color: 'var(--tx-blue)' }}>Tout voir →</Link>
      </div>
      <div className="grid grid-cols-3 xl:grid-cols-4 gap-5">
        {biens.slice(0, 4).map((bien, i) => (
          <div key={bien.id} className={i === 3 ? 'hidden xl:block' : undefined}>
            <BienCard bien={bien} favoriteIds={favIds} onFavoriteToggle={onFavoriteToggle} showPhotoCount showAddedDate />
          </div>
        ))}
      </div>
    </section>
  )
}
