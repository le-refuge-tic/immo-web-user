import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const config = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'))
const csp = config.headers
  .flatMap(h => h.headers)
  .find(h => h.key === 'Content-Security-Policy').value

describe('CSP de vercel.json', () => {
  // Sans media-src, default-src 'self' bloque les vidéos d'annonce hébergées chez Supabase (recette du 10/12).
  it('autorise la lecture des vidéos hébergées hors du site', () => {
    const mediaSrc = csp.split(';').map(d => d.trim()).find(d => d.startsWith('media-src'))
    expect(mediaSrc).toBeDefined()
    expect(mediaSrc.split(/\s+/)).toContain('https:')
  })
})
