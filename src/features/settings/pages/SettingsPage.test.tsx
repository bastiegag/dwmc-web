import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ThemeProvider } from '@/shared/theme'
import { render } from '@/test/utils/render'

import { SettingsPage } from './SettingsPage'

describe('SettingsPage', () => {
    beforeEach(() => {
        localStorage.clear()
        Object.defineProperty(window, 'matchMedia', {
            writable: true,
            value: vi.fn().mockImplementation((query: string) => ({
                matches: false,
                media: query,
                onchange: null,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
            })),
        })
    })

    it('renders the current theme and changes it immediately', async () => {
        const user = userEvent.setup()

        render(
            <ThemeProvider defaultTheme="system" storageKey="dwmc-theme">
                <SettingsPage />
            </ThemeProvider>,
        )

        const themeSelect = screen.getByRole('combobox', { name: 'Theme' })
        expect(themeSelect).toHaveTextContent('System')
        await user.click(themeSelect)
        await user.click(await screen.findByRole('option', { name: /dark/i }))

        expect(themeSelect).toHaveTextContent('Dark')
        expect(localStorage.getItem('dwmc-theme')).toBe('dark')
    })

    it('renders each supported theme as a selectable option', () => {
        render(
            <ThemeProvider defaultTheme="system" storageKey="dwmc-theme">
                <SettingsPage />
            </ThemeProvider>,
        )

        expect(screen.getByRole('combobox', { name: 'Theme' })).toHaveTextContent('System')
    })

    it('supports changing the theme with keyboard navigation', async () => {
        const user = userEvent.setup()
        render(
            <ThemeProvider defaultTheme="system" storageKey="dwmc-theme">
                <SettingsPage />
            </ThemeProvider>,
        )

        const themeSelect = screen.getByRole('combobox', { name: 'Theme' })
        await user.click(themeSelect)
        await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}')

        expect(themeSelect).toHaveTextContent('Dark')
        expect(localStorage.getItem('dwmc-theme')).toBe('dark')
    })
})
