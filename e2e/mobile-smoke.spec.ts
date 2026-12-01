import { expect, test } from '@playwright/test'
import { mockAuthenticatedSession } from './auth-fixtures.js'
import { waitForDrawerAnimation } from './form-helpers.js'
import { LoginPage } from './pages/login.page.js'

test('mobile users can navigate and safely cancel a transaction form', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 7, 15, 12) })
    await mockAuthenticatedSession(page)

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')

    await expect(page.getByTestId('mobile-bottom-nav')).toBeVisible()
    await page.goto('/dashboard?month=2026-08')
    await page.getByTestId('mobile-bottom-nav').getByRole('link', { name: 'Transactions' }).click()
    await expect(page).toHaveURL('/transactions')
    await expect(
        page.getByTestId('mobile-bottom-nav').getByRole('link', { name: 'Transactions' }),
    ).toHaveAttribute('aria-current', 'page')

    await page.getByTestId('primary-action-button').click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(dialog).toBeVisible()
    await dialog.getByLabel('Note (optional)').scrollIntoViewIfNeeded()
    await expect(dialog.getByRole('heading', { name: 'New Transaction' })).toBeInViewport()
    await expect(dialog.getByRole('button', { name: 'Save' })).toBeInViewport()
    await dialog.getByRole('button', { name: 'Close transaction dialog' }).click()
    await expect(dialog).not.toBeVisible()

    await page.getByTestId('primary-action-button').click()
    const reopenedDialog = page.getByRole('dialog', { name: 'New Transaction' })
    const note = reopenedDialog.getByLabel('Note (optional)')
    await note.fill('Keep this draft')
    await reopenedDialog.getByRole('button', { name: /^Account:/ }).click()
    const accountSelector = page.getByRole('dialog', { name: 'Select account' })
    await expect(accountSelector).toBeVisible()
    await waitForDrawerAnimation(accountSelector)
    const selectorHandle = accountSelector.locator('[data-drawer-handle]')
    const selectorHandleBounds = await selectorHandle.boundingBox()
    if (!selectorHandleBounds) throw new Error('The account selector handle is not visible.')

    await page.mouse.move(
        selectorHandleBounds.x + selectorHandleBounds.width / 2,
        selectorHandleBounds.y + selectorHandleBounds.height / 2,
    )
    await page.mouse.down()
    await page.mouse.move(
        selectorHandleBounds.x + selectorHandleBounds.width / 2,
        selectorHandleBounds.y + selectorHandleBounds.height / 2 + 220,
        { steps: 10 },
    )
    await page.mouse.up()
    await expect(accountSelector).not.toBeVisible()
    await expect(reopenedDialog).toBeVisible()
    await expect(note).toHaveValue('Keep this draft')

    const handle = reopenedDialog.locator('[data-drawer-handle]')
    const handleBounds = await handle.boundingBox()
    if (!handleBounds) throw new Error('The transaction drawer handle is not visible.')

    await page.mouse.move(
        handleBounds.x + handleBounds.width / 2,
        handleBounds.y + handleBounds.height / 2,
    )
    await page.mouse.down()
    await page.mouse.move(
        handleBounds.x + handleBounds.width / 2,
        handleBounds.y + handleBounds.height / 2 + 220,
        { steps: 10 },
    )
    await page.mouse.up()
    await expect(reopenedDialog).not.toBeVisible()

    await page.goBack()
    await expect(page).toHaveURL('/dashboard')
    await page.goForward()
    await expect(page).toHaveURL('/transactions')
})

test('transaction drawer animates on mobile, respects reduced motion, and centers on desktop', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await mockAuthenticatedSession(page)

    const loginPage = new LoginPage(page)
    await loginPage.goto()
    await loginPage.login('test@example.com', 'Password123')
    await page.goto('/transactions')

    const transition = page.evaluate(
        () =>
            new Promise<{ duration: string; isRunning: boolean } | null>((resolve) => {
                const timeout = window.setTimeout(() => {
                    document.removeEventListener('transitionrun', onTransition, true)
                    resolve(null)
                }, 1000)
                const onTransition = (event: Event) => {
                    const target = event.target
                    const transitionEvent = event as TransitionEvent
                    if (
                        !(target instanceof HTMLElement) ||
                        !target.matches('[role="dialog"]') ||
                        transitionEvent.propertyName !== 'translate'
                    ) {
                        return
                    }

                    window.clearTimeout(timeout)
                    document.removeEventListener('transitionrun', onTransition, true)
                    resolve({
                        duration: getComputedStyle(target).transitionDuration,
                        isRunning: target
                            .getAnimations()
                            .some(
                                (animation) =>
                                    animation instanceof CSSTransition &&
                                    animation.transitionProperty === 'translate' &&
                                    animation.playState === 'running',
                            ),
                    })
                }

                document.addEventListener('transitionrun', onTransition, true)
            }),
    )

    await page.getByRole('button', { name: 'Add transaction' }).click()
    const dialog = page.getByRole('dialog', { name: 'New Transaction' })
    await expect(dialog).toBeVisible()
    expect(await transition).toEqual({ duration: '0.3s', isRunning: true })

    await dialog.getByRole('button', { name: 'Close transaction dialog' }).click()
    await expect(dialog).not.toBeVisible()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('button', { name: 'Add transaction' }).click()
    await expect(dialog).toBeVisible()
    expect(await dialog.evaluate((element) => getComputedStyle(element).transitionProperty)).toBe(
        'none',
    )

    await dialog.getByRole('button', { name: 'Close transaction dialog' }).click()
    await expect(dialog).not.toBeVisible()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.getByRole('button', { name: 'Add transaction' }).click()
    await expect(dialog).toBeVisible()

    const bounds = await dialog.boundingBox()
    if (!bounds) throw new Error('The desktop transaction dialog is not positioned.')
    expect(Math.abs(bounds.x + bounds.width / 2 - 640)).toBeLessThan(2)
    expect(Math.abs(bounds.y + bounds.height / 2 - 400)).toBeLessThan(2)
})
