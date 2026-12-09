import { expect, test } from '@playwright/test'

import { mockAuthenticatedSession } from './auth-fixtures.js'
import { LoginPage } from './pages/login.page.js'

test.describe('Settings', () => {
    test('changes the theme and preserves it after refresh', async ({ page }) => {
        await mockAuthenticatedSession(page)

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await page.getByRole('button', { name: 'Open menu' }).click()
        await page.getByRole('link', { name: /Settings/ }).click()

        await expect(page).toHaveURL(/\/tools\/settings/)
        await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
        const themeSelect = page.getByRole('combobox', { name: 'Theme' })
        await expect(themeSelect).toContainText('System')
        await themeSelect.click()
        await page.getByRole('option', { name: /^Dark/ }).click()
        await expect(themeSelect).toContainText('Dark')
        await expect(page.locator('html')).toHaveClass(/dark/)

        await page.reload()

        await expect(page.getByRole('combobox', { name: 'Theme' })).toContainText('Dark')
        await expect(page.locator('html')).toHaveClass(/dark/)
    })

    test('keeps theme controls usable without overflow at responsive viewports', async ({
        page,
    }) => {
        await mockAuthenticatedSession(page)

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await page.goto('/tools/settings')
        await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()

        for (const width of [320, 430, 768, 1280]) {
            await page.setViewportSize({ width, height: 900 })

            if (width <= 1023) {
                const themeTrigger = page.getByRole('button', { name: /^Theme:/ })
                await expect(themeTrigger).toBeVisible()

                if (width === 320) {
                    await themeTrigger.click()
                    const themeDrawer = page.getByRole('dialog', { name: 'Select theme' })
                    await expect(themeDrawer.getByRole('radio', { name: /^Light/ })).toBeVisible()
                    await expect(themeDrawer.getByRole('radio', { name: /^Dark/ })).toBeVisible()
                    await expect(themeDrawer.getByRole('radio', { name: /^System/ })).toBeVisible()
                    await themeDrawer.getByRole('radio', { name: /^Dark/ }).click()
                    await expect(page.getByRole('button', { name: 'Theme: Dark' })).toBeVisible()
                }
            } else {
                const themeSelect = page.getByRole('combobox', { name: 'Theme' })
                await expect(themeSelect).toBeVisible()
                await expect(themeSelect).toContainText('Dark')
            }

            expect(
                await page.evaluate(
                    () =>
                        document.documentElement.scrollWidth <=
                        document.documentElement.clientWidth,
                ),
            ).toBe(true)
        }
    })
})
