import { forwardRef } from 'react'
import type { ComponentRef, FocusEventHandler } from 'react'
import { SelectField } from './SelectField'
import { FinanceSelectionBadge } from './FinanceSelectionBadge'
import type { Account } from '@/features/accounts/types/account.types'

type AccountSelectionOption = Pick<Account, 'id' | 'name' | 'isArchived'> & {
    icon: string
    color: string
}

export type AccountSelectionFieldProps = {
    id: string
    label: string
    name?: string
    accounts: AccountSelectionOption[]
    value: string | null
    onValueChange: (value: string | null) => void
    onBlur?: FocusEventHandler<HTMLButtonElement>
    placeholder?: string
    description?: string
    error?: string
    required?: boolean
    disabled?: boolean
    className?: string
    fieldClassName?: string
}

export const AccountSelectionField = forwardRef<
    ComponentRef<typeof SelectField>,
    AccountSelectionFieldProps
>(
    (
        {
            id,
            label,
            name,
            accounts,
            value,
            onValueChange,
            onBlur,
            placeholder = 'Select account',
            description,
            error,
            required,
            disabled,
            className,
            fieldClassName,
        },
        ref,
    ) => (
        <SelectField
            ref={ref}
            id={id}
            label={label}
            name={name}
            title="Select account"
            options={accounts.map((account) => {
                const textValue = `${account.name}${account.isArchived ? ' (archived)' : ''}`

                return {
                    value: account.id,
                    label: textValue,
                    textValue,
                    searchText: account.name,
                    disabled: account.isArchived && account.id !== value,
                    leading: <FinanceSelectionBadge icon={account.icon} color={account.color} />,
                    selectedLeading: (
                        <FinanceSelectionBadge
                            icon={account.icon}
                            color={account.color}
                            size="selected"
                        />
                    ),
                }
            })}
            search={{ label: 'Search accounts' }}
            value={value}
            onValueChange={(nextValue) => onValueChange(nextValue || null)}
            onBlur={onBlur}
            placeholder={placeholder}
            description={description}
            error={error}
            required={required}
            disabled={disabled}
            className={className}
            fieldClassName={fieldClassName}
        />
    ),
)

AccountSelectionField.displayName = 'AccountSelectionField'
