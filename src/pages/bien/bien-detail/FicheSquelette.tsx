/** Silhouette de la fiche (photo, titre, prix, texte) affichée pendant son chargement. */
export function FicheSquelette() {
  return (
    <div role="status" aria-label="Chargement du bien" className="min-h-full w-full max-w-5xl mx-auto p-4 lg:p-8">
      <div className="skeleton w-full aspect-[4/3] lg:aspect-[21/9] rounded-2xl" />
      <div className="skeleton h-7 w-2/3 rounded-lg mt-5" />
      <div className="skeleton h-4 w-1/3 rounded mt-3" />
      <div className="skeleton h-9 w-40 rounded-lg mt-5" />
      {['w-full', 'w-11/12', 'w-4/5'].map(largeur => (
        <div key={largeur} className={`skeleton h-4 ${largeur} rounded mt-3`} />
      ))}
    </div>
  )
}
