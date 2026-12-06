import { describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@/test/utils/render'
import { formatSignedCurrency } from '@/lib/format-currency'
import { AccountBalanceAdjustmentDialog } from './AccountBalanceAdjustmentDialog'

const normalizeCurrency = (value: number) => formatSignedCurrency(value).replace(/\u00a0/g, ' ')

describe('AccountBalanceAdjustmentDialog', () => {
    it('shows a decimal-safe positive correction and submits only the actual balance and note', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn().mockResolvedValue(undefined)
        render(
            <AccountBalanceAdjustmentDialog
                open
                accountName="Checking"
                currentBalance={1000.1}
                onOpenChange={vi.fn()}
                onSubmit={onSubmit}
            />,
        )

        const actualBalance = screen.getByRole('textbox', { name: 'Actual balance' })
        await user.clear(actualBalance)
        await user.type(actualBalance, '1000.2')
        expect(screen.getByTestId('balance-correction-preview')).toHaveTextContent(
            normalizeCurrency(0.1),
        )
        await user.type(screen.getByRole('textbox', { name: 'Note (optional)' }), 'Reconciled')
        await user.click(screen.getByRole('button', { name: 'Adjust balance' }))

        expect(onSubmit).toHaveBeenCalledWith({ actualBalance: 1000.2, note: 'Reconciled' })
    })

    it('supports negative actual balances and signed negative corrections', async () => {
        const user = userEvent.setup()
        render(
            <AccountBalanceAdjustmentDialog
                open
                accountName="Credit card"
                currentBalance={0}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn().mockResolvedValue(undefined)}
            />,
        )

        const actualBalance = screen.getByRole('textbox', { name: 'Actual balance' })
        await user.clear(actualBalance)
        await user.type(actualBalance, '-5.25')

        expect(screen.getByTestId('balance-correction-preview')).toHaveTextContent(
            normalizeCurrency(-5.25),
        )
        expect(screen.getByTestId('balance-correction-preview')).toHaveTextContent('-')
        expect(screen.getByRole('button', { name: 'Adjust balance' })).toBeEnabled()
    })

    it('disables submission when the actual balance matches the persisted balance', () => {
        render(
            <AccountBalanceAdjustmentDialog
                open
                accountName="Checking"
                currentBalance={1230}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByTestId('balance-correction-preview')).toHaveTextContent(
            normalizeCurrency(0),
        )
        expect(screen.getByRole('button', { name: 'Adjust balance' })).toBeDisabled()
        expect(
            screen.getByText('Balance corrections do not affect your income, expenses or budgets.'),
        ).toBeInTheDocument()
    })

    it('prevents dismissal while pending and keeps API errors visible', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()
        render(
            <AccountBalanceAdjustmentDialog
                open
                accountName="Checking"
                currentBalance={100}
                isPending
                errorMessage="The adjustment could not be saved."
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('alert')).toHaveTextContent('The adjustment could not be saved.')
        expect(screen.getByRole('button', { name: 'Adjusting balance...' })).toBeDisabled()
        expect(screen.getByRole('textbox', { name: 'Actual balance' })).toBeDisabled()
        expect(screen.getByRole('textbox', { name: 'Note (optional)' })).toBeDisabled()
        await user.keyboard('{Escape}')

        expect(onOpenChange).not.toHaveBeenCalled()
        expect(screen.getByRole('dialog', { name: 'Adjust balance' })).toBeInTheDocument()
    })

    it('has no accessibility violations in the reconciliation form', async () => {
        render(
            <AccountBalanceAdjustmentDialog
                open
                accountName="Checking"
                currentBalance={100}
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        expect((await axe(document.body)).violations).toHaveLength(0)
    })
})
