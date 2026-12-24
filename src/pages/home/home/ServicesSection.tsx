import type { Tokens } from './tokens'

const SERVICES = [
  { title: 'Moteur de recherche', desc: 'Filtrez par ville, quartier, type de bien et budget. Trouvez votre logement en quelques secondes.', icon: <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg> },
  { title: 'Visites en ligne',    desc: 'Réservez votre créneau en quelques clics. Confirmation en temps réel, rappel automatique.', icon: <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /><path strokeLinecap="round" strokeLinejoin="round" d="M9 16l2 2 4-4" /></svg> },
  { title: 'Paiement sécurisé',  desc: 'Réglez via FedaPay, par carte ou Mobile Money. Vos transactions sont chiffrées et tracées.', icon: <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg> },
  { title: 'Messagerie intégrée', desc: 'Discutez directement avec les propriétaires, sans intermédiaires.', icon: <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg> },
  { title: 'Annonces modérées',  desc: 'Chaque annonce est examinée par notre équipe avant publication.', icon: <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg> },
  { title: 'Support réactif',    desc: "Une équipe disponible à chaque étape — de la recherche à l'emménagement.", icon: <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 18v-2a4 4 0 014-4h10a4 4 0 014 4v2M3 18a2 2 0 002 2h1a1 1 0 001-1v-4a1 1 0 00-1-1H3v6zm18 0a2 2 0 01-2 2h-1a1 1 0 01-1-1v-4a1 1 0 011-1h3v6z" /></svg> },
]

/** Ce que la plateforme apporte, sous les annonces. */
export default function ServicesSection({ tk }: { tk: Tokens }) {
  return (
    <section aria-labelledby="services-titre" className="w-full" style={{ background: tk.sectionBg, borderTop: `1px solid ${tk.sectionBdr}` }}>
      <div className="max-w-[1180px] mx-auto px-4 md:px-6 lg:px-8 py-14">
        <h2 id="services-titre" className="text-2xl md:text-3xl font-bold tracking-tight max-w-xl" style={{ color: tk.textPrimary }}>
          L’immobilier au Bénin, sans mauvaises surprises
        </h2>
        <p className="text-sm md:text-base mt-3 max-w-xl" style={{ color: tk.textSecond }}>
          De la recherche à la signature : trouver, visiter et louer au même endroit.
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8 mt-10">
          {SERVICES.map(s => (
            <li key={s.title} className="flex gap-4">
              <span className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'var(--h-page)', color: 'var(--tx-blue)' }}>
                {s.icon}
              </span>
              <div>
                <h3 className="font-bold text-[15px]" style={{ color: tk.textPrimary }}>{s.title}</h3>
                <p className="text-sm leading-relaxed mt-1" style={{ color: tk.textSecond }}>{s.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
