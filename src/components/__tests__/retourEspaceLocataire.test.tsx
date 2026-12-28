import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import RetourEspaceLocataire from '../RetourEspaceLocataire'

const auth = vi.hoisted(() => ({ activeRole: 'locataire' }))
vi.mock('../../context/useAuth', () => ({ useAuth: () => auth }))

const rendu = () => renderToStaticMarkup(<MemoryRouter><RetourEspaceLocataire /></MemoryRouter>)

describe('Retour vers l’espace locataire', () => {
  it('propose le lien au locataire', () => {
    auth.activeRole = 'locataire'
    expect(rendu()).toContain('href="/locataire"')
  })
  it('n’affiche rien dans un autre espace', () => {
    auth.activeRole = 'prospect'
    expect(rendu()).toBe('')
  })
})
