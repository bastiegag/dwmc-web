import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect } from 'storybook/test'
import { ThemeProvider, type Theme } from '@/shared/theme'
import { ThemePreferenceControl } from './ThemePreferenceControl'

const renderThemePreference = (theme: Theme) => () => (
    <ThemeProvider defaultTheme={theme} storageKey={`storybook-theme-${theme}`}>
        <ThemePreferenceControl />
    </ThemeProvider>
)

const meta = {
    title: 'Design System/Product/Settings/Theme Preference',
    component: ThemePreferenceControl,
    tags: ['autodocs'],
} satisfies Meta<typeof ThemePreferenceControl>

export default meta
type Story = StoryObj<typeof meta>

export const Light: Story = { render: renderThemePreference('light') }

export const Dark: Story = { render: renderThemePreference('dark') }

export const SystemPreference: Story = { render: renderThemePreference('system') }

export const KeyboardNavigation: Story = {
    render: renderThemePreference('system'),
    play: async ({ canvas, userEvent }) => {
        const systemOption = canvas.getByRole('radio', { name: /system/i })
        systemOption.focus()
        await userEvent.keyboard('{ArrowLeft}')
        await expect(canvas.getByRole('radio', { name: /dark/i })).toBeChecked()
    },
}
