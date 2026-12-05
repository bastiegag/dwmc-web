import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@/test/utils/render'
import { PeriodNavigator } from './PeriodNavigator'

describe('PeriodNavigator', () => {
    it('renders a period label and optional subtitle', () => {
        const { rerender } = render(
            <PeriodNavigator label="November 2026" subtitle="23 transactions" />,
        )

        expect(screen.getByText('November 2026')).toBeInTheDocument()
        expect(screen.getByText('23 transactions')).toBeInTheDocument()

        rerender(<PeriodNavigator label="November 2026" />)
        expect(screen.queryByText('23 transactions')).not.toBeInTheDocument()
        expect(screen.getByText('November 2026')).toBeInTheDocument()
    })

    it('shows a generic loading subtitle without exposing a stale subtitle', () => {
        render(
            <PeriodNavigator label="November 2026" subtitle="23 transactions" isSubtitleLoading />,
        )

        expect(screen.getByText('Loading…')).toHaveAttribute('role', 'status')
        expect(screen.queryByText('23 transactions')).not.toBeInTheDocument()
    })

    it('calls previous and next callbacks', async () => {
        const user = userEvent.setup()
        const onPrevious = vi.fn()
        const onNext = vi.fn()
        render(<PeriodNavigator label="November 2026" onPrevious={onPrevious} onNext={onNext} />)

        await user.click(screen.getByRole('button', { name: 'Go to previous period' }))
        await user.click(screen.getByRole('button', { name: 'Go to next period' }))

        expect(onPrevious).toHaveBeenCalledOnce()
        expect(onNext).toHaveBeenCalledOnce()
    })

    it('offers the period selection callback as a keyboard-accessible button', async () => {
        const user = userEvent.setup()
        const onPeriodClick = vi.fn()
        render(
            <PeriodNavigator
                label="November 2026"
                onPeriodClick={onPeriodClick}
                onPrevious={vi.fn()}
                onNext={vi.fn()}
            />,
        )

        const periodButton = screen.getByRole('button', {
            name: 'Choose period: November 2026',
        })
        expect(periodButton.querySelector('button')).toBeNull()
        await user.tab()
        await user.tab()
        expect(periodButton).toHaveFocus()
        expect(periodButton).toHaveClass('focus-visible:ring-2')
        await user.keyboard('{Enter}')
        await user.keyboard(' ')

        expect(onPeriodClick).toHaveBeenCalledTimes(2)
    })

    it('keeps the label non-interactive when period selection is unavailable', () => {
        render(<PeriodNavigator label="November 2026" />)

        expect(screen.queryByRole('button', { name: /choose period/i })).not.toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Go to previous period' })).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Go to next period' })).toBeDisabled()
    })

    it('disables explicitly unavailable navigation controls', () => {
        render(
            <PeriodNavigator
                label="November 2026"
                onPrevious={vi.fn()}
                onNext={vi.fn()}
                previousDisabled
            />,
        )

        expect(screen.getByRole('button', { name: 'Go to previous period' })).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Go to next period' })).toBeEnabled()
    })
})
