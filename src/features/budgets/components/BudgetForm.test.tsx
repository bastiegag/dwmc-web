import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@/test/utils/render'
import BudgetForm from '@/features/budgets/components/BudgetForm'
import { createBudget, createCategory, createSectionWithCategories } from '@/test/fixtures/domain'
import type { BudgetFormInput } from '@/features/budgets/schemas/budget.schema'
import { formatMonthLabel } from '@/shared/month'

const sections = [createSectionWithCategories()]

describe('BudgetForm', () => {
    it('shows the fixed budget month and submits it with the other form values', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const initialValues: BudgetFormInput = {
            categoryId: '',
            month: '2026-06',
            amount: '0',
        }
        render(
            <BudgetForm
                sections={sections}
                initialValues={initialValues}
                existingBudgets={[]}
                submitLabel="Create budget"
                onSubmit={onSubmit}
            />,
        )

        expect(screen.getByText('Budget month').parentElement).toHaveTextContent(
            formatMonthLabel('2026-06'),
        )
        expect(screen.queryByLabelText(/^Month$/)).not.toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: /create budget/i }))
        expect(await screen.findByText(/Category is required/i)).toBeInTheDocument()

        await user.click(screen.getByRole('combobox', { name: /category/i }))
        await user.click(await screen.findByRole('option', { name: 'Groceries' }))
        const amount = screen.getByLabelText(/Amount/i)
        await user.clear(amount)
        await user.type(amount, '0')
        await user.click(screen.getByRole('button', { name: /create budget/i }))

        await waitFor(() => {
            expect(onSubmit).toHaveBeenCalledWith({
                categoryId: 'cat-1',
                month: '2026-06',
                amount: 0,
            })
        })
    })

    it('preserves a selected archived category when editing', () => {
        const archivedCategory = createCategory({ isArchived: true })
        const archivedSection = createSectionWithCategories([archivedCategory], {
            isArchived: true,
        })
        const initialValues: BudgetFormInput = {
            categoryId: archivedCategory.id,
            month: '2026-06',
            amount: '25',
        }

        render(
            <BudgetForm
                sections={[archivedSection]}
                initialValues={initialValues}
                existingBudgets={[createBudget({ id: 'editing-budget' })]}
                editingBudgetId="editing-budget"
                submitLabel="Save changes"
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('combobox', { name: /category/i })).toHaveTextContent(
            'Groceries (archived)',
        )
    })

    it('disables archived category options for new budgets', () => {
        const archivedCategory = createCategory({ isArchived: true })
        const section = createSectionWithCategories([archivedCategory], { isArchived: true })

        render(
            <BudgetForm
                sections={[section]}
                initialValues={{ categoryId: '', month: '2026-06', amount: '100' }}
                existingBudgets={[]}
                submitLabel="Create budget"
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('combobox', { name: /category/i })).toBeDisabled()
        expect(
            screen.queryByRole('option', { name: /groceries \(archived\)/i }),
        ).not.toBeInTheDocument()
        expect(screen.getByText(/No available categories for this month/i)).toBeInTheDocument()
    })

    it('excludes categories with an existing monthly budget', async () => {
        const user = userEvent.setup()
        const groceries = createCategory({ id: 'cat-1', name: 'Groceries' })
        const transit = createCategory({ id: 'cat-transit', name: 'Transit' })

        render(
            <BudgetForm
                sections={[createSectionWithCategories([groceries, transit])]}
                initialValues={{ categoryId: '', month: '2026-06', amount: '100' }}
                existingBudgets={[createBudget({ id: 'groceries-budget' })]}
                submitLabel="Create budget"
                onSubmit={vi.fn()}
            />,
        )

        const categoryField = screen.getByRole('combobox', { name: 'Category' })
        expect(categoryField).toBeEnabled()
        await user.click(categoryField)
        expect(await screen.findByRole('option', { name: 'Transit' })).toBeInTheDocument()
        expect(screen.queryByRole('option', { name: 'Groceries' })).not.toBeInTheDocument()
    })

    it('excludes the edited budget by ID from duplicate checks', () => {
        const currentBudget = createBudget({ id: 'editing-budget' })

        render(
            <BudgetForm
                sections={sections}
                initialValues={{ categoryId: 'cat-1', month: '2026-06', amount: '100' }}
                existingBudgets={[currentBudget]}
                editingBudgetId="editing-budget"
                submitLabel="Save changes"
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('combobox', { name: 'Category' })).toBeEnabled()
        expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Groceries')
    })

    it('keeps category selection enabled during a background budget refetch with cached data', () => {
        render(
            <BudgetForm
                sections={sections}
                initialValues={{ categoryId: '', month: '2026-06', amount: '100' }}
                existingBudgets={[]}
                isBudgetsFetching
                submitLabel="Create budget"
                onSubmit={vi.fn()}
            />,
        )

        expect(screen.getByRole('combobox', { name: 'Category' })).toBeEnabled()
    })

    it('keeps form controls disabled and prevents repeat submissions while pending', async () => {
        const user = userEvent.setup()
        let finishSubmit: (() => void) | undefined
        const onSubmit = vi.fn(
            () =>
                new Promise<void>((resolve) => {
                    finishSubmit = resolve
                }),
        )
        const initialValues: BudgetFormInput = {
            categoryId: 'cat-1',
            month: '2026-06',
            amount: '25.50',
        }

        render(
            <BudgetForm
                sections={sections}
                initialValues={initialValues}
                existingBudgets={[]}
                submitLabel="Save changes"
                onSubmit={onSubmit}
            />,
        )

        const submitButton = screen.getByRole('button', { name: 'Save changes' })
        await user.click(submitButton)
        await waitFor(() => expect(submitButton).toBeDisabled())

        expect(screen.getByLabelText(/Amount/)).toBeDisabled()
        expect(onSubmit).toHaveBeenCalledTimes(1)

        finishSubmit?.()
        await waitFor(() => expect(submitButton).toBeEnabled())
    })
})
