import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

/** La messagerie utilise la mise en page publique : sans ce lien, le locataire ne revient pas chez lui. */
export default function RetourEspaceLocataire() {
  const { activeRole } = useAuth()
  if (activeRole !== 'locataire') return null
  return (
    <Link to="/locataire" className="inline-flex items-center min-h-[44px] text-xs font-semibold" style={{ color: 'var(--tx-blue)' }}>
      ← Mon espace locataire
    </Link>
  )
}
