import type { ReactNode } from 'react'

interface Props {
  titre: ReactNode
  sousTitre?: string
  onRetour: () => void
  action?: ReactNode
  /** Classes du conteneur (ex. « print:hidden »). */
  className?: string
}

/** En-tête sobre des pages sans barre de navigation : retour, titre et action facultative. */
export default function EnTetePage({ titre, sousTitre, onRetour, action, className = '' }: Props) {
  return (
    <div className={`flex-shrink-0 px-5 pt-[calc(env(safe-area-inset-top,0px)+1.25rem)] md:pt-6 ${className}`}>
      <div className="max-w-2xl mx-auto flex items-center gap-4">
        <button onClick={onRetour} aria-label="Retour" className="surface-panel w-10 h-10 flex items-center justify-center flex-shrink-0 text-text-dark">
          <svg aria-hidden="true" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-text-dark font-bold text-xl">{titre}</h1>
          {sousTitre && <p className="text-text-grey text-xs">{sousTitre}</p>}
        </div>
        {action}
      </div>
    </div>
  )
}
