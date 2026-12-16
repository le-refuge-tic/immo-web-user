import { describe, expect, it } from 'vitest'
import { DELAI_DEFAUT, DELAI_ECRITURE, DELAI_ENVOI_VIDEO, delaiRequete } from '../delaiRequete'

describe('delaiRequete', () => {
  it('laisse le délai par défaut aux lectures', () => {
    expect(delaiRequete('get', DELAI_DEFAUT)).toBe(DELAI_DEFAUT)
  })
  it('allonge le délai par défaut des écritures (réveil à froid du serveur)', () => {
    expect(delaiRequete('post', DELAI_DEFAUT)).toBe(DELAI_ECRITURE)
    expect(delaiRequete('PATCH', undefined)).toBe(DELAI_ECRITURE)
  })
  it('garde le délai choisi par l\'appel, comme celui de l\'envoi d\'une vidéo', () => {
    expect(delaiRequete('post', DELAI_ENVOI_VIDEO)).toBe(DELAI_ENVOI_VIDEO)
    expect(delaiRequete('post', 5000)).toBe(5000)
  })
  it('laisse plus de temps à une vidéo de 50 Mo qu\'à une simple écriture', () => {
    expect(DELAI_ENVOI_VIDEO).toBeGreaterThan(DELAI_ECRITURE)
  })
})
