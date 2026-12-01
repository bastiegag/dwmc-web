import { useState } from 'react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@/test/utils/render'
import TransactionFilters from '@/features/transactions/components/TransactionFilters'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'

const ControlledFilters = ({
    onChange,
    initialValues = { search: '' },
}: {
    onChange: (filters: TransactionFilterValues) => void
    initialValues?: TransactionFilterValues
}) => {
    const [values, setValues] = useState(initialValues)
    return (
        <TransactionFilters
            accounts={[]}
            sections={[]}
            values={values}
            onChange={(nextValues) => {
                setValues(nextValues)
                onChange(nextValues)
            }}
        />
    )
}

const chooseOption = async (
    user: ReturnType<typeof userEvent.setup>,
    label: string,
    value: string,
) => {
    await user.click(screen.getByRole('combobox', { name: label }))
    await user.click(await screen.findByRole('option', { name: value }))
}

describe('TransactionFilters', () => {
    it('receives and changes its controlled filter values', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <ControlledFilters
                initialValues={{ search: '', type: 'EXPENSE', accountId: 'account-1' }}
                onChange={onChange}
            />,
        )

        expect(screen.getByRole('combobox', { name: 'Type' })).toHaveTextContent('Expense')
        expect(screen.getByRole('combobox', { name: 'Account' })).toHaveTextContent('account-1')

        await chooseOption(user, 'Type', 'Income')
        await user.type(screen.getByLabelText('Search'), 'groceries')

        await waitFor(() => {
            expect(onChange).toHaveBeenLastCalledWith({
                search: 'groceries',
                type: 'INCOME',
                accountId: 'account-1',
            })
        })
    })

    it('updates search immediately without a debounce', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(<ControlledFilters onChange={onChange} />)

        await user.type(screen.getByLabelText('Search'), 'coffee')

        expect(onChange).toHaveBeenLastCalledWith({ search: 'coffee' })
        expect(screen.getByLabelText('Search')).toHaveValue('coffee')
    })

    it('keeps grouped category options and clears one selected filter when All is chosen', async () => {
        const user = userEvent.setup()
        const onChange = vi.fn()

        render(
            <TransactionFilters
                accounts={[]}
                sections={[
                    {
                        id: 'section-1',
                        name: 'Living',
                        color: 'primary',
                        isArchived: false,
                        createdAt: '',
                        updatedAt: '',
                        categories: [
                            {
                                id: 'category-1',
                                name: 'Groceries',
                                icon: 'shopping-cart',
                                sectionId: 'section-1',
                                isArchived: false,
                                createdAt: '',
                                updatedAt: '',
                            },
                        ],
                    },
                ]}
                values={{ search: '', categoryId: 'category-1' }}
                onChange={onChange}
            />,
        )

        expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Groceries')
        await chooseOption(user, 'Category', 'All categories')

        expect(onChange).toHaveBeenCalledWith({ search: '' })
    })
})
