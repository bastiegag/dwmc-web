import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, within, waitFor } from '@/test/utils/render'
import { BudgetDialog } from '@/features/budgets/components/BudgetDialog'
import type { BudgetFormInput } from '@/features/budgets/schemas/budget.schema'
import { createBudgetSection, createSectionWithCategories } from '@/test/fixtures/domain'
import { formatMonthLabel } from '@/shared/month'

const sections = [createSectionWithCategories()]
const budgetSections = [createBudgetSection()]

describe('BudgetDialog', () => {
    beforeEach(() => {
        vi.stubEnv('VITE_API_URL', 'http://localhost:8787')
    })

    it('shows the selected create month as read-only context', () => {
        render(
            <BudgetDialog
                open
                mode="create"
                sections={sections}
                budgetSections={budgetSections}
                defaultMonth="2026-06"
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('dialog', { name: 'New Budget' })).toBeInTheDocument()
        expect(screen.getByText('Budget month').parentElement).toHaveTextContent(
            formatMonthLabel('2026-06'),
        )
        expect(screen.queryByLabelText(/^Month$/)).not.toBeInTheDocument()
    })

    it('uses the category name as the edit title and presents server errors accessibly', () => {
        const initialValues: BudgetFormInput = {
            categoryId: 'cat-1',
            budgetSectionId: 'budget-section-1',
            month: '2026-05',
            amount: '125.50',
        }

        render(
            <BudgetDialog
                open
                mode="edit"
                sections={sections}
                budgetSections={budgetSections}
                defaultMonth="2026-06"
                initialValues={initialValues}
                categoryName="Groceries"
                errorMessage="A budget already exists for this category and month."
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('dialog', { name: 'Groceries' })).toBeInTheDocument()
        expect(screen.getByText('Budget month').parentElement).toHaveTextContent(
            formatMonthLabel('2026-05'),
        )
        expect(screen.queryByLabelText(/^Month$/)).not.toBeInTheDocument()
        expect(screen.getByLabelText<HTMLInputElement>(/Amount/).value).toContain('125')
        expect(screen.getByRole('alert')).toHaveTextContent(
            'A budget already exists for this category and month.',
        )
    })

    it('offers archive confirmation only in edit mode and reports archive errors in place', async () => {
        const user = userEvent.setup()
        const onArchive = vi.fn().mockRejectedValue(new Error('Archive denied'))
        const initialValues: BudgetFormInput = {
            categoryId: 'cat-1',
            budgetSectionId: 'budget-section-1',
            month: '2026-05',
            amount: '125.50',
        }
        const { rerender } = render(
            <BudgetDialog
                open
                mode="edit"
                sections={sections}
                budgetSections={budgetSections}
                defaultMonth="2026-05"
                initialValues={initialValues}
                categoryName="Groceries"
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
                onArchive={onArchive}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Archive budget' }))
        const confirmation = screen.getByRole('alertdialog', { name: 'Archive budget?' })
        await user.click(within(confirmation).getByRole('button', { name: 'Archive' }))
        expect(await within(confirmation).findByRole('alert')).toHaveTextContent('Archive denied')
        await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }))
        expect(screen.getByRole('dialog', { name: 'Groceries' })).toBeInTheDocument()

        rerender(
            <BudgetDialog
                open
                mode="create"
                sections={sections}
                budgetSections={budgetSections}
                defaultMonth="2026-06"
                onOpenChange={vi.fn()}
                onSubmit={vi.fn()}
            />,
        )
        await waitFor(() =>
            expect(
                screen.queryByRole('button', { name: 'Archive budget' }),
            ).not.toBeInTheDocument(),
        )
    })

    it('prevents dismissal while a save is pending', async () => {
        const user = userEvent.setup()
        const onOpenChange = vi.fn()

        render(
            <BudgetDialog
                open
                mode="create"
                sections={sections}
                budgetSections={budgetSections}
                defaultMonth="2026-06"
                isPending
                onOpenChange={onOpenChange}
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByLabelText(/Amount/)).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Close budget dialog' })).toBeDisabled()
        await user.keyboard('{Escape}')
        await user.click(document.body)

        expect(screen.getByRole('dialog', { name: 'New Budget' })).toBeInTheDocument()
        expect(onOpenChange).not.toHaveBeenCalled()
    })
})
