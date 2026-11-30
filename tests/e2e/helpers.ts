import { expect, type Page } from '@playwright/test'

export const password = process.env.E2E_PASSWORD ?? 'sandi-e2e-12345'

export async function login(page: Page, username: 'pemilik' | 'admin' | 'kasir') {
  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByRole('navigation', { name: 'Menu utama' })).toBeVisible()
}
