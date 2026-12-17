import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Bien } from '../../../../types/api'
import { DetailContent } from '../DetailSections'

function rendu(video: Partial<Bien>) {
  const bien = { id: 1, type: 'appartement', photos: [], ...video } as unknown as Bien
  return renderToStaticMarkup(
    <DetailContent bien={bien} isOwnBien={false} isLocation composition={null} logementRows={[]}
      terrainRows={[]} voisinageLabels={[]} visitesPlanifiees={null} visitesConfirmees={null} />,
  )
}

describe("Vidéo d'annonce", () => {
  it('propose le WebM en premier puis le MP4 en secours', () => {
    const html = rendu({ video_url: 'https://v/a.mp4', video_webm_url: 'https://v/a.webm' })

    expect(html.indexOf('https://v/a.webm')).toBeGreaterThan(-1)
    expect(html.indexOf('https://v/a.webm')).toBeLessThan(html.indexOf('https://v/a.mp4'))
    expect(html).toContain('type="video/webm; codecs=&quot;vp9, opus&quot;"')
  })

  it('lit le MP4 seul tant que la copie WebM n’existe pas', () => {
    const html = rendu({ video_url: 'https://v/a.mp4', video_webm_url: null })

    expect(html).toContain('<source src="https://v/a.mp4" type="video/mp4"/>')
    expect(html).not.toContain('video/webm')
  })
})
