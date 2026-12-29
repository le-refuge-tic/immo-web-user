/** Remplace le contenu du tableau de bord tant que les premières données ne sont pas arrivées. */
export function TableauSquelette() {
  return (
    <div role="status" aria-label="Chargement du tableau de bord">
      <div className="skeleton h-11 w-full rounded-full mb-7" />
      <div className="skeleton h-40 w-full rounded-2xl mb-5" />
      <div className="skeleton h-40 w-full rounded-2xl" />
    </div>
  )
}
