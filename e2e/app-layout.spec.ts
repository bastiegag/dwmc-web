import { test, expect } from '@playwright/test'
import { LoginPage } from './pages/login.page.js'
import { mockAuthenticatedSession } from './auth-fixtures.js'

test.describe('App Layout', () => {
    test.beforeEach(async ({ page }) => {
        await mockAuthenticatedSession(page)

        const loginPage = new LoginPage(page)
        await loginPage.goto()
        await loginPage.login('test@example.com', 'Password123')
        await expect(page).toHaveURL('/dashboard')
    })

    test.describe('Mobile viewport', () => {
        test.use({ viewport: { width: 375, height: 667 } })

        test('shows the mobile bottom navigation', async ({ page }) => {
            await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible()
            await expect(page.getByTestId('desktop-sidebar')).not.toBeVisible()
            await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
        })

        test('floating action button opens the transaction dialog on the dashboard', async ({
            page,
        }) => {
            const opener = page.getByTestId('primary-action-button')
            await opener.click()
            const dialog = page.getByRole('dialog', { name: 'New Transaction' })
            await expect(dialog).toBeVisible()
            await expect(dialog.locator(':focus')).toBeVisible()

            const focusable = dialog.locator(
                'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]',
            )
            const first = focusable.first()
            const last = focusable.last()
            await last.focus()
            await page.keyboard.press('Tab')
            await expect(first).toBeFocused()

            await first.focus()
            await page.keyboard.press('Shift+Tab')
            await expect(last).toBeFocused()

            await page.keyboard.press('Escape')
            await expect(dialog).not.toBeVisible()
            await expect(opener).toBeFocused()
        })

        test('floating action button opens the budget dialog on the budgets page', async ({
            page,
        }) => {
            await page.goto('/budgets')
            await page.getByTestId('primary-action-button').click()
            await expect(page.getByRole('heading', { name: 'New Budget' })).toBeVisible()
        })

        test('keeps the floating action accessible on the right', async ({ page }) => {
            for (const width of [375, 390, 430, 768]) {
                await page.setViewportSize({ width, height: 844 })
                const navigation = page.getByTestId('mobile-bottom-nav')
                const action = page.getByTestId('primary-action-button')

                await expect(navigation).toBeVisible()
                await expect(action).toBeVisible()
                await expect(action).toBeEnabled()

                const navigationBox = await navigation.boundingBox()
                const actionBox = await action.boundingBox()
                const linkBoxes = await Promise.all(
                    (await navigation.getByRole('link').all()).map((link) => link.boundingBox()),
                )

                expect(navigationBox).not.toBeNull()
                expect(actionBox).not.toBeNull()
                expect(linkBoxes).toHaveLength(4)
                expect(linkBoxes.every((box) => box !== null)).toBe(true)

                if (!navigationBox || !actionBox || linkBoxes.some((box) => box === null)) {
                    continue
                }

                const viewport = page.viewportSize()
                const actionRight = actionBox.x + actionBox.width
                const actionBottom = actionBox.y + actionBox.height
                const navigationBottom = navigationBox.y + navigationBox.height

                expect(actionBox.width).toBeGreaterThanOrEqual(44)
                expect(actionBox.height).toBeGreaterThanOrEqual(44)
                expect(actionBox.x + actionBox.width / 2).toBeGreaterThan(width / 2)
                expect(actionBox.x).toBeGreaterThanOrEqual(0)
                expect(actionRight).toBeLessThanOrEqual(viewport?.width ?? width)
                expect(actionBox.y).toBeGreaterThanOrEqual(0)
                expect(actionBottom).toBeLessThanOrEqual(viewport?.height ?? 844)
                expect(actionBottom <= navigationBox.y || actionBox.y >= navigationBottom).toBe(
                    true,
                )

                for (const linkBox of linkBoxes) {
                    expect(linkBox!.width).toBeGreaterThanOrEqual(44)
                    expect(linkBox!.height).toBeGreaterThanOrEqual(44)
                }
            }
        })
    })

    test.describe('Intermediate viewport widths', () => {
        test('avoids horizontal overflow at 430px', async ({ page }) => {
            await page.setViewportSize({ width: 430, height: 844 })
            await expect(page).toHaveURL('/dashboard')

            const overflow = await page.evaluate(() => ({
                documentWidth: document.documentElement.scrollWidth,
                viewportWidth: document.documentElement.clientWidth,
            }))

            expect(overflow.documentWidth).toBeLessThanOrEqual(overflow.viewportWidth)
        })

        test('avoids horizontal overflow at 768px', async ({ page }) => {
            await page.setViewportSize({ width: 768, height: 900 })
            await expect(page).toHaveURL('/dashboard')

            const overflow = await page.evaluate(() => ({
                documentWidth: document.documentElement.scrollWidth,
                viewportWidth: document.documentElement.clientWidth,
            }))

            expect(overflow.documentWidth).toBeLessThanOrEqual(overflow.viewportWidth)
        })
    })

    test.describe('Desktop viewport', () => {
        test.use({ viewport: { width: 1280, height: 720 } })

        test('skip link targets the focusable main content', async ({ page }) => {
            const skipLink = page.getByRole('link', { name: 'Skip to main content' })
            await expect(page.getByTestId('desktop-sidebar')).toBeAttached()
            await page.evaluate(() => {
                ;(document.activeElement as HTMLElement | null)?.blur()
            })
            await page.keyboard.press('Tab')

            await expect(skipLink).toBeFocused()
            await expect(skipLink).toHaveAttribute('href', '#main-content')
            const hasVisibleFocus = await skipLink.evaluate((element) => {
                const style = getComputedStyle(element)
                return (
                    (style.outlineStyle !== 'none' && style.outlineWidth !== '0px') ||
                    style.boxShadow !== 'none'
                )
            })
            expect(hasVisibleFocus).toBe(true)
            await page.keyboard.press('Enter')

            await expect(page).toHaveURL(/#main-content$/)
            await expect(page.locator('#main-content')).toHaveAttribute('tabindex', '-1')
        })

        test('supports keyboard selection in the transaction form', async ({ page }) => {
            await page.setViewportSize({ width: 390, height: 844 })
            await page.getByTestId('primary-action-button').focus()
            await page.keyboard.press('Enter')

            const dialog = page.getByRole('dialog', { name: 'New Transaction' })
            await expect(dialog).toBeVisible()
            const type = dialog.getByRole('radiogroup', { name: 'Type' })
            const expense = type.getByRole('radio', { name: 'Expense' })
            await expense.focus()
            await page.keyboard.press('ArrowRight')

            await expect(type.getByRole('radio', { name: 'Transfer' })).toHaveAttribute(
                'aria-checked',
                'true',
            )
            await expect(dialog.getByRole('button', { name: /^From account:/ })).toBeVisible()
            await expect(dialog.getByRole('button', { name: /^To account:/ })).toBeVisible()
        })

        test('shows the desktop sidebar', async ({ page }) => {
            await expect(page.getByTestId('desktop-sidebar')).toBeVisible()
            await expect(page.getByTestId('mobile-bottom-nav')).not.toBeVisible()
            const navigation = page.getByRole('navigation', { name: 'Main navigation' })
            await expect(navigation.getByRole('link')).toHaveCount(4)
            for (const section of ['Dashboard', 'Transactions', 'Budgets', 'Accounts']) {
                await expect(navigation.getByRole('link', { name: section })).toBeVisible()
            }
            await expect(navigation.getByRole('link', { name: 'Tools' })).toHaveCount(0)
            await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
        })

        test('period navigator updates the Transactions URL', async ({ page }) => {
            await page.goto('/transactions?month=2026-12')

            await page.getByLabel('Go to next period').click()
            await expect(page).toHaveURL('/transactions?month=2027-01')
        })

        test('monthly navigation replaces history instead of adding month entries', async ({
            page,
        }) => {
            await page.goto('/budgets?month=2026-05')
            const historyLength = await page.evaluate(() => window.history.length)

            await page.getByLabel('Go to next period').click()

            await expect(page).toHaveURL('/budgets?month=2026-06')
            await expect.poll(() => page.evaluate(() => window.history.length)).toBe(historyLength)
        })

        test('does not render a period navigator on the Dashboard', async ({ page }) => {
            await page.goto('/dashboard?month=2026-12')

            await expect(page).toHaveURL('/dashboard')
            await expect(page.getByLabel('Go to previous period')).toBeHidden()
            await expect(page.getByLabel('Go to next period')).toBeHidden()
        })
    })
})
