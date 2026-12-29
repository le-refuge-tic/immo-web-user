import { expect, test, type Page } from '@playwright/test'
import { BIEN, mockApp } from './support/mockApi'

// Recette navigateur des 8-10/12 : points majeurs 3.1 (galerie), 3.3 (filtres) et 3.17 (locataire).

const AVEC_PHOTOS = { ...BIEN, photos: [{ id: 1, url: 'https://cdn.test/p1.png' }, { id: 2, url: 'https://cdn.test/p2.png' }, { id: 3, url: 'https://cdn.test/p3.png' }] }

const IMAGE = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#4160F2"/></svg>'

// Sans cela, le service worker va chercher les images lui-même et échappe aux routes simulées.
test.use({ serviceWorkers: 'block' })

for (const [nom, viewport] of [['téléphone', { width: 390, height: 844 }], ['ordinateur', { width: 1440, height: 900 }]] as const) {
  test(`galerie plein écran sur ${nom} : flèches, Échap et ✕`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await mockApp(page, { mocks: { bienDetail: { status: 200, body: AVEC_PHOTOS } } })
    await page.route('https://cdn.test/**', r => r.fulfill({ contentType: 'image/svg+xml', body: IMAGE }))
    await page.goto('/biens/1')

    await page.getByRole('button', { name: 'Agrandir la photo' }).click()
    const vue = page.getByRole('dialog', { name: 'Photos en plein écran' })
    await expect(vue.getByText('1 / 3')).toBeVisible()
    await expect(vue.getByRole('img')).toBeInViewport({ ratio: 0.9 })
    await expect.poll(() => vue.getByRole('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0)
    await page.keyboard.press('ArrowRight')
    await expect(vue.getByText('2 / 3')).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(vue.getByText('3 / 3')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(vue).toBeHidden()

    await page.getByRole('button', { name: 'Agrandir la photo' }).click()
    await vue.getByRole('button', { name: 'Fermer' }).click()
    await expect(vue).toBeHidden()
  })
}

test('accueil : le carrousel « Récemment ajoutés » s’efface quand un filtre est actif', async ({ page }) => {
  const recent = { ...BIEN, created_at: new Date().toISOString() }
  await mockApp(page, { mocks: { biens: { status: 200, body: { data: [recent] } } } })
  await page.goto('/')
  const carrousel = page.getByRole('heading', { name: 'Récemment ajoutés' })
  await expect(carrousel).toBeVisible()
  await page.getByRole('radio', { name: 'À louer' }).click()
  await expect(carrousel).toBeHidden()
  await page.getByRole('radio', { name: 'Tous' }).click()
  await expect(carrousel).toBeVisible()
})

test('recherche sur téléphone : « Voir les résultats » referme les filtres', async ({ page }) => {
  await mockApp(page, { mocks: { biens: { status: 200, body: { data: [BIEN] } } } })
  await page.goto('/search')
  await page.getByRole('button', { name: 'Filtres', exact: true }).click()
  const panneau = page.getByRole('dialog', { name: 'Filtres de recherche' })
  const voir = panneau.getByRole('button', { name: /^Voir les résultats/ })
  // Visible sans faire défiler les critères.
  await expect(voir).toBeInViewport()
  await voir.click()
  await expect(panneau).toBeHidden()
})

test('messagerie : le locataire revient à son espace', async ({ page }) => {
  await mockApp(page, { role: 'locataire' })
  await page.goto('/locataire')
  await page.getByRole('button', { name: 'Messages' }).click()
  await expect(page).toHaveURL(/\/conversations/)
  await page.getByRole('link', { name: 'Mon espace locataire' }).click()
  await expect(page).toHaveURL(/\/locataire/)
})

// Mineurs 3.6, 3.8, 3.10 et 3.22.

test('filtres : « Appart. meublé » et « Terrain » ne sont proposés qu’une fois', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await mockApp(page)
  await page.goto('/search')
  await expect(page.getByRole('button', { name: 'Appart. meublé', exact: true })).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Terrain', exact: true })).toHaveCount(1)
})

test('fiche : une silhouette s’affiche pendant le chargement, puis « 1er » dans la date', async ({ page }) => {
  const bien = { ...BIEN, created_at: '2026-12-01T12:00:00Z' }
  await mockApp(page, { mocks: { biens: { status: 200, body: { data: [bien] } }, bienDetail: { status: 200, body: bien, delayMs: 1500 } } })
  await page.goto('/biens/1')
  const silhouette = page.getByRole('status', { name: 'Chargement du bien' })
  await expect(silhouette).toBeVisible()
  await expect(silhouette).toBeHidden()
  await page.goto('/')
  await expect(page.getByText('Ajouté le 1er décembre 2026').filter({ visible: true }).first()).toBeVisible()
})

test('tableau de bord propriétaire : pas de zéros pendant le chargement, singulier pour un bien', async ({ page }) => {
  await mockApp(page, { role: 'proprietaire', mocks: { routes: { 'GET /biens/mes-biens': { status: 200, body: { data: [BIEN] } , delayMs: 1500 } } } })
  await page.goto('/proprietaire')
  const silhouette = page.getByRole('status', { name: 'Chargement du tableau de bord' })
  await expect(silhouette).toBeVisible()
  await expect(page.getByText(/À jour/)).toHaveCount(0)
  await expect(silhouette).toBeHidden()
  await expect(page.getByText('Bien', { exact: true })).toBeVisible()
  await expect(page.getByText(/\/ 1 bien$/)).toBeVisible()
})

// Mineurs 3.12, 3.13 et 3.14.

/** Parcours d'accueil d'un visiteur jamais passé par là (mockApp le marque comme déjà vu). */
const ouvrirAccueilInitial = async (page: Page) => {
  await mockApp(page, { loggedIn: false })
  await page.goto('/onboarding')
  await page.getByRole('button', { name: 'Commencer' }).click()
  await page.getByRole('button', { name: 'Continuer' }).click()
  await page.getByRole('button', { name: "C'est parti" }).click()
  await expect(page).toHaveURL(/\/onboarding\/projet/)
}

test('onboarding : « Retour » et le Précédent du navigateur reviennent d’une étape', async ({ page }) => {
  await ouvrirAccueilInitial(page)
  await page.getByRole('button', { name: 'Retour' }).click()
  await expect(page.getByText('3 / 3')).toBeVisible()
  await page.getByRole('button', { name: "C'est parti" }).click()
  await page.getByRole('button', { name: 'Suivant' }).click()
  await expect(page).toHaveURL(/\/onboarding\/destination/)
  await page.goBack()
  await expect(page).toHaveURL(/\/onboarding\/projet/)
  await page.goBack()
  await expect(page.getByText('3 / 3')).toBeVisible()
})

test('onboarding : « Passer » à l’étape 1, et pas de retour dans le parcours une fois fini', async ({ page }) => {
  await ouvrirAccueilInitial(page)
  await page.getByRole('button', { name: 'Passer' }).click()
  await expect(page).toHaveURL(/localhost:\d+\/$/)
  await page.goBack()
  await expect(page).not.toHaveURL(/\/onboarding\/projet/)
})

test('déconnexion volontaire : pas de « Session expirée » quand une requête en cours échoue ensuite', async ({ page }) => {
  await mockApp(page, { mocks: { visites: { status: 401, body: { message: 'Unauthorized' }, delayMs: 5000 } } })
  await page.goto('/profil')
  const reponse = page.waitForResponse(r => r.url().includes('/visites') && r.status() === 401)
  await page.getByRole('button', { name: 'Déconnexion' }).click()
  await page.getByRole('dialog').or(page.getByRole('alertdialog')).getByRole('button', { name: 'Se déconnecter' }).click()
  await reponse
  await page.waitForTimeout(1500)
  await expect(page).not.toHaveURL(/\/login/)
  await expect(page.getByRole('heading', { name: 'Session expirée' })).toHaveCount(0)
})
