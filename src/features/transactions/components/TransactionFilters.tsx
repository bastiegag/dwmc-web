import { Input } from '@/components/ui'
import { FormField, SelectField } from '@/components/form'
import type {
    TransactionFilterValues,
    TransactionType,
} from '@/features/transactions/types/transaction.types'
import type { Account } from '@/features/accounts'
import type { SectionWithCategories } from '@/features/categories/types'

const ALL_FILTERS_VALUE = '__all__'

const isTransactionType = (value: string): value is TransactionType =>
    value === 'INCOME' || value === 'EXPENSE' || value === 'TRANSFER'

type TransactionFiltersProps = {
    accounts: Account[]
    sections: SectionWithCategories[]
    values: TransactionFilterValues
    onChange: (filters: TransactionFilterValues) => void
}

export const TransactionFilters = ({
    accounts,
    sections,
    values,
    onChange,
}: TransactionFiltersProps) => {
    const selectedType = values.type && isTransactionType(values.type) ? values.type : undefined
    const removeFilter = (key: 'type' | 'accountId' | 'categoryId') => {
        const nextValues = { ...values }
        delete nextValues[key]
        onChange(nextValues)
    }

    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectField
                id="filter-type"
                label="Type"
                placeholder="All"
                value={selectedType ?? ALL_FILTERS_VALUE}
                onValueChange={(value) => {
                    if (value === ALL_FILTERS_VALUE) return removeFilter('type')
                    if (typeof value === 'string' && isTransactionType(value))
                        onChange({ ...values, type: value })
                }}
                options={[
                    { value: ALL_FILTERS_VALUE, label: 'All' },
                    { value: 'INCOME', label: 'Income' },
                    { value: 'EXPENSE', label: 'Expense' },
                    { value: 'TRANSFER', label: 'Transfer' },
                ]}
            />

            <SelectField
                id="filter-account"
                label="Account"
                placeholder="All accounts"
                value={values.accountId ?? ALL_FILTERS_VALUE}
                onValueChange={(value) => {
                    if (typeof value !== 'string') return
                    if (value === ALL_FILTERS_VALUE) return removeFilter('accountId')
                    onChange({ ...values, accountId: value })
                }}
                options={[
                    { value: ALL_FILTERS_VALUE, label: 'All accounts' },
                    ...accounts.map((account) => ({ value: account.id, label: account.name })),
                ]}
            />

            <SelectField
                id="filter-category"
                label="Category"
                placeholder="All categories"
                value={values.categoryId ?? ALL_FILTERS_VALUE}
                onValueChange={(value) => {
                    if (typeof value !== 'string') return
                    if (value === ALL_FILTERS_VALUE) return removeFilter('categoryId')
                    onChange({ ...values, categoryId: value })
                }}
                options={[{ value: ALL_FILTERS_VALUE, label: 'All categories' }]}
                groups={sections.map((section) => ({
                    label: section.name,
                    options: section.categories.map((category) => ({
                        value: category.id,
                        label: category.name,
                    })),
                }))}
            />

            <FormField id="filter-search" label="Search">
                <div className="flex gap-2">
                    <Input
                        id="filter-search"
                        className="min-w-0 flex-1"
                        placeholder="merchant or note"
                        maxLength={120}
                        value={values.search}
                        onChange={(event) => onChange({ ...values, search: event.target.value })}
                    />
                </div>
            </FormField>
        </div>
    )
}

export default TransactionFilters
