import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import TransactionForm from '@/features/transactions/components/TransactionForm'

import {
    createAccount,
    createCategory,
    createSectionWithCategories,
    createUncategorizedSection,
} from '@/test/fixtures/domain'
import { mockMatchMedia } from '@/test/utils/mock-match-media'
import { render, screen, waitFor, within } from '@/test/utils/render'

const defaultSections = [createUncategorizedSection()]

const chooseOption = async (
    user: ReturnType<typeof userEvent.setup>,
    label: string,
    value: string,
) => {
    const radioGroup = screen.queryByRole('radiogroup', { name: label })
    if (radioGroup) {
        await user.click(within(radioGroup).getByRole('radio', { name: value }))
        return
    }

    const mobileTrigger = screen
        .getAllByRole('button')
        .find((button) => button.getAttribute('aria-label')?.startsWith(`${label}: `))
    if (mobileTrigger) {
        await user.click(mobileTrigger)
        const mobileRadioGroup = await screen.findByRole('radiogroup', { name: label })
        await user.click(within(mobileRadioGroup).getByRole('radio', { name: value }))
        return
    }

    await user.click(screen.getByRole('combobox', { name: label }))
    await user.click(await screen.findByRole('option', { name: value }))
}

describe('TransactionForm', () => {
    it('disables account and category controls until their options are available', () => {
        render(
            <TransactionForm
                accounts={[]}
                sections={[]}
                optionsAvailable={{ accounts: false, categories: false }}
                onSubmit={vi.fn()}
            />,
        )

        const accountControl =
            screen.queryByRole('combobox', { name: 'Account' }) ??
            screen.getByRole('button', { name: /^Account:/ })
        const categoryControl =
            screen.queryByRole('combobox', { name: 'Category' }) ??
            screen.getByRole('button', { name: /^Category:/ })

        expect(accountControl).toBeDisabled()
        expect(categoryControl).toBeDisabled()
    })

    it('allows editing a historical transaction with a deleted account relation', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(
            <TransactionForm
                accounts={[]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: null,
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        expect(screen.getByText('Deleted account')).toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Save' }))
        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'EXPENSE', accountId: null }),
        )
    })

    it.each([
        ['missing source', null, 'a1', 1],
        ['missing destination', 'a1', null, 1],
        ['both accounts missing', null, null, 2],
    ] as const)(
        'allows editing a historical transfer with %s relation',
        async (_description, fromAccountId, toAccountId, deletedAccountCount) => {
            const user = userEvent.setup()
            const onSubmit = vi.fn()

            render(
                <TransactionForm
                    accounts={[createAccount()]}
                    sections={defaultSections}
                    initialValues={{
                        type: 'TRANSFER',
                        amount: 20,
                        date: '2026-06-01',
                        accountId: null,
                        fromAccountId,
                        toAccountId,
                        categoryId: null,
                        merchant: null,
                        note: null,
                    }}
                    onSubmit={onSubmit}
                />,
            )

            expect(screen.getAllByText('Deleted account')).toHaveLength(deletedAccountCount)
            await user.click(screen.getByRole('button', { name: 'Save' }))
            await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ type: 'TRANSFER', fromAccountId, toAccountId }),
            )
        },
    )

    it('clears expense-only fields when changing to a transfer', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const category = createCategory()

        render(
            <TransactionForm
                accounts={[createAccount(), createAccount({ id: 'a2', name: 'Savings' })]}
                sections={[createSectionWithCategories([category])]}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: category.id,
                    merchant: 'Market',
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        await chooseOption(user, 'Type', 'Transfer')
        await chooseOption(user, 'From account', 'Checking')
        await chooseOption(user, 'To account', 'Savings')
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'TRANSFER',
                accountId: null,
                categoryId: null,
                merchant: null,
                fromAccountId: 'a1',
                toAccountId: 'a2',
            }),
        )
    })

    it('clears transfer-only fields when changing to an expense', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(
            <TransactionForm
                accounts={[createAccount(), createAccount({ id: 'a2', name: 'Savings' })]}
                sections={defaultSections}
                initialValues={{
                    type: 'TRANSFER',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: null,
                    fromAccountId: 'a1',
                    toAccountId: 'a2',
                    categoryId: null,
                    merchant: null,
                    note: 'Move money',
                }}
                onSubmit={onSubmit}
            />,
        )

        await chooseOption(user, 'Type', 'Expense')
        await chooseOption(user, 'Account', 'Checking')
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'EXPENSE',
                accountId: 'a1',
                fromAccountId: null,
                toAccountId: null,
            }),
        )
    })

    it('parses decimal currency input as a numeric transaction amount', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(
            <TransactionForm
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        const amount = screen.getByRole('textbox', { name: 'Amount' })
        await user.clear(amount)
        await user.type(amount, '123.45')
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ amount: 123.45 }))
    })

    it('exposes all transaction types as an accessible segmented radio group', async () => {
        const user = userEvent.setup()

        render(
            <TransactionForm
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={vi.fn()}
            />,
        )

        const group = screen.getByRole('radiogroup', { name: 'Type' })
        expect(within(group).getAllByRole('radio')).toHaveLength(3)
        expect(within(group).getByRole('radio', { name: 'Expense' })).toHaveAttribute(
            'aria-checked',
            'true',
        )
        await user.click(within(group).getByRole('radio', { name: 'Transfer' }))
        expect(within(group).getByRole('radio', { name: 'Transfer' })).toHaveAttribute(
            'aria-checked',
            'true',
        )
    })

    it('submits a selected calendar day as a local date-only value', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()

        render(
            <TransactionForm
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        await user.click(screen.getByRole('button', { name: /Choose transaction date:/ }))
        await user.click(await screen.findByRole('button', { name: /June 15th, 2026/ }))
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-06-15' }))
    })

    it('shows semantic account and category previews in mobile selection rows', async () => {
        const restoreMatchMedia = mockMatchMedia(true)
        const category = createCategory()
        render(
            <TransactionForm
                accounts={[createAccount({ icon: 'wallet', color: 'success' })]}
                sections={[createSectionWithCategories([category], { color: 'warning' })]}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: category.id,
                    merchant: null,
                    note: null,
                }}
                onSubmit={vi.fn()}
            />,
        )

        const accountTrigger = screen.getByRole('button', { name: 'Account: Checking' })
        expect(accountTrigger.querySelector('.lucide-wallet')).toBeInTheDocument()
        expect(accountTrigger.querySelector('.rounded-full')).toHaveClass('bg-success')

        const categoryTrigger = screen.getByRole('button', {
            name: `Category: ${category.name}`,
        })
        expect(categoryTrigger.querySelector('.lucide-shopping-cart')).toBeInTheDocument()
        expect(categoryTrigger.querySelector('.rounded-full')).toHaveClass('bg-warning')
        restoreMatchMedia()
    })

    it('selects a different category without changing transaction type', async () => {
        const user = userEvent.setup()
        const onSubmit = vi.fn()
        const category = createCategory()

        render(
            <TransactionForm
                accounts={[createAccount()]}
                sections={[createSectionWithCategories([category])]}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: category.id,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        await chooseOption(user, 'Category', 'Groceries')
        await user.click(screen.getByRole('button', { name: 'Save' }))

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
        expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ categoryId: 'cat-1' }))
    })

    it.each(['INCOME', 'EXPENSE'] as const)(
        'preselects the renamed system category ID for a new %s transaction',
        async (type) => {
            const user = userEvent.setup()
            const onSubmit = vi.fn()
            const defaultCategory = createCategory({
                id: 'default-category-id',
                name: 'Miscellaneous',
                icon: 'banknote',
                isSystem: true,
            })
            const sections = [
                createSectionWithCategories([defaultCategory], {
                    name: 'General',
                    color: 'info',
                    isSystem: true,
                }),
            ]
            const restoreMatchMedia = mockMatchMedia(true)

            render(
                <TransactionForm
                    accounts={[createAccount()]}
                    sections={sections}
                    onSubmit={onSubmit}
                />,
            )

            const categoryTrigger = await screen.findByRole('button', {
                name: 'Category: Miscellaneous',
            })
            expect(categoryTrigger.querySelector('.lucide-banknote')).toBeInTheDocument()
            expect(categoryTrigger.querySelector('.rounded-full')).toHaveClass('bg-info')

            await chooseOption(user, 'Type', type === 'INCOME' ? 'Income' : 'Expense')
            await user.type(screen.getByRole('textbox', { name: 'Amount' }), '20')
            await chooseOption(user, 'Account', 'Checking')
            await user.click(screen.getByRole('button', { name: 'Save' }))
            await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
            expect(onSubmit).toHaveBeenCalledWith(
                expect.objectContaining({ type, categoryId: 'default-category-id' }),
            )
            restoreMatchMedia()
        },
    )

    it('shows an accessible error when a transfer uses the same account twice', async () => {
        const user = userEvent.setup()

        render(
            <TransactionForm
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'TRANSFER',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: null,
                    fromAccountId: 'a1',
                    toAccountId: 'a1',
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={vi.fn()}
            />,
        )

        await user.click(screen.getByRole('button', { name: 'Save' }))

        expect(
            await screen.findByText('From and To accounts must be different'),
        ).toBeInTheDocument()
        const toAccountField =
            screen.queryByRole('button', { name: 'To account: Checking' }) ??
            screen.getByRole('combobox', { name: 'To account' })
        expect(toAccountField).toHaveAttribute('aria-describedby', 'toAccountId-error')
    })

    it('prevents a second submit while the first submission is pending', async () => {
        const user = userEvent.setup()
        let resolveSubmission: (() => void) | undefined
        const onSubmit = vi.fn(
            () =>
                new Promise<void>((resolve) => {
                    resolveSubmission = resolve
                }),
        )

        render(
            <TransactionForm
                accounts={[createAccount()]}
                sections={defaultSections}
                initialValues={{
                    type: 'EXPENSE',
                    amount: 20,
                    date: '2026-06-01',
                    accountId: 'a1',
                    fromAccountId: null,
                    toAccountId: null,
                    categoryId: null,
                    merchant: null,
                    note: null,
                }}
                onSubmit={onSubmit}
            />,
        )

        const saveButton = screen.getByRole('button', { name: 'Save' })
        await user.click(saveButton)
        await waitFor(() => expect(saveButton).toHaveAttribute('aria-disabled', 'true'))
        await user.click(saveButton)

        expect(onSubmit).toHaveBeenCalledTimes(1)
        resolveSubmission?.()
        await waitFor(() => expect(saveButton).not.toHaveAttribute('aria-disabled', 'true'))
    })
})
