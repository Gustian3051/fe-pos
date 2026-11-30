import { expect, type Page } from '@playwright/test'

export const password = process.env.E2E_PASSWORD ?? 'sandi-e2e-12345'

// Kode dua usaha yang didaftarkan scripts/e2e.mjs.
export const code = process.env.E2E_CODE ?? ''
export const codeB = process.env.E2E_CODE_B ?? ''

export async function login(page: Page, username: 'pemilik' | 'admin' | 'kasir', storeCode = code) {
  await page.goto('/login')
  await page.getByLabel('Kode toko').fill(storeCode)
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByRole('navigation', { name: 'Menu utama' })).toBeVisible()
}
