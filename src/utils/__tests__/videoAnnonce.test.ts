import { describe, expect, it } from 'vitest'
import { erreurVideo, videoMp4 } from '../videoAnnonce'

const Mo = 1024 * 1024

describe('erreurVideo', () => {
  it('accepte un MP4 de 50 Mo au plus', () => {
    expect(erreurVideo({ type: 'video/mp4', size: 50 * Mo })).toBeNull()
  })
  it('refuse un autre format', () => {
    expect(erreurVideo({ type: 'video/quicktime', size: Mo })).toMatch(/MP4/)
  })
  it('refuse une vidéo trop lourde', () => {
    expect(erreurVideo({ type: 'video/mp4', size: 50 * Mo + 1 })).toMatch(/50 Mo/)
  })
  it('accepte un fichier .mp4 dont le navigateur ne donne pas le type', () => {
    expect(erreurVideo({ type: '', size: Mo, name: 'visite.MP4' })).toBeNull()
    expect(erreurVideo({ type: 'application/octet-stream', size: Mo, name: 'visite.mp4' })).toBeNull()
  })
  it('refuse un fichier sans type qui ne se termine pas par .mp4', () => {
    expect(erreurVideo({ type: '', size: Mo, name: 'visite.mov' })).toMatch(/MP4/)
  })
})

describe('videoMp4', () => {
  it('garde tel quel un fichier déjà typé video/mp4', () => {
    const f = new File(['x'], 'a.mp4', { type: 'video/mp4' })
    expect(videoMp4(f)).toBe(f)
  })
  it('donne le type video/mp4 à un .mp4 sans type, pour que le serveur l\'accepte', () => {
    const f = new File(['x'], 'a.mp4', { type: '' })
    const r = videoMp4(f)
    expect(r.type).toBe('video/mp4')
    expect(r.name).toBe('a.mp4')
    expect(r.size).toBe(f.size)
  })
})
