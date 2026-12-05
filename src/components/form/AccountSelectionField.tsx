import { forwardRef, useMemo, useState } from 'react'
import type { ComponentRef, FocusEventHandler } from 'react'
import { Wallet } from 'lucide-react'
import { FormField } from '@/components/form/FormField'
import { RadioGroup, RadioGroupItem } from '@/components/ui/forms/RadioGroup'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'
import { SelectField } from './SelectField'
import { cn } from '@/lib/utils'
import type { Account } from '@/features/accounts/types/account.types'
import { useIsMobile } from '@/shared/media/use-is-mobile'
import { getFieldDescribedBy } from './fieldUtils'
import { SelectionFieldRow } from './SelectionFieldRow'
import { getFinanceIconOption, isFinanceIconName } from '@/shared/finance-icons'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'

export type AccountSelectionFieldProps = {
    id: string
    label: string
    name?: string
    accounts: Account[]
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
    ) => {
        const isMobile = useIsMobile()
        const [open, setOpen] = useState(false)
        const [search, setSearch] = useState('')
        const selectedAccount = accounts.find((account) => account.id === value)
        const selectedAccountLabel = selectedAccount
            ? `${selectedAccount.name}${selectedAccount.isArchived ? ' (archived)' : ''}`
            : placeholder
        const selectedAccountIcon =
            selectedAccount && isFinanceIconName(selectedAccount.icon)
                ? getFinanceIconOption(selectedAccount.icon)
                : undefined
        const accountColor =
            selectedAccountIcon && selectedAccount && isSemanticColor(selectedAccount.color)
                ? selectedAccount.color
                : undefined
        const AccountIcon = selectedAccountIcon?.Component ?? Wallet
        const filteredAccounts = useMemo(() => {
            const query = search.trim().toLocaleLowerCase()
            return accounts.filter((account) => account.name.toLocaleLowerCase().includes(query))
        }, [accounts, search])

        if (!isMobile) {
            return (
                <SelectField
                    ref={ref}
                    id={id}
                    label={label}
                    name={name}
                    options={accounts.map((account) => ({
                        value: account.id,
                        label: account.name,
                        disabled: account.isArchived && account.id !== value,
                    }))}
                    value={value}
                    onValueChange={(nextValue) =>
                        onValueChange(typeof nextValue === 'string' ? nextValue : null)
                    }
                    onBlur={onBlur}
                    placeholder={placeholder}
                    description={description}
                    error={error}
                    required={required}
                    disabled={disabled}
                    className={className}
                    fieldClassName={fieldClassName}
                />
            )
        }

        return (
            <FormField
                id={id}
                label={label}
                description={description}
                error={error}
                required={required}
                disabled={disabled}
                className={fieldClassName}
            >
                <SelectionDrawer
                    open={open}
                    onOpenChange={(nextOpen) => {
                        setOpen(nextOpen)
                        if (!nextOpen) setSearch('')
                    }}
                    title="Select account"
                    trigger={
                        <SelectionFieldRow
                            ref={ref}
                            id={id}
                            label={label}
                            value={selectedAccountLabel}
                            disabled={disabled}
                            data-invalid={Boolean(error) || undefined}
                            data-required={required || undefined}
                            aria-describedby={getFieldDescribedBy(
                                id,
                                undefined,
                                description,
                                error,
                            )}
                            onBlur={onBlur}
                            className={className}
                            leading={
                                selectedAccount ? (
                                    <span
                                        className={cn(
                                            'grid size-10 place-items-center rounded-xl',
                                            accountColor
                                                ? getSemanticColorClassName(accountColor)
                                                : 'bg-muted text-muted-foreground',
                                        )}
                                        style={
                                            accountColor
                                                ? { color: `var(--${accountColor}-foreground)` }
                                                : undefined
                                        }
                                    >
                                        <AccountIcon className="size-5" />
                                    </span>
                                ) : undefined
                            }
                        />
                    }
                    search={{
                        label: 'Search accounts',
                        value: search,
                        onChange: setSearch,
                    }}
                >
                    {filteredAccounts.length ? (
                        <RadioGroup
                            aria-label="Accounts"
                            value={value ?? ''}
                            onValueChange={(nextValue) => {
                                onValueChange(nextValue)
                                setOpen(false)
                            }}
                            className="gap-2"
                        >
                            {filteredAccounts.map((account) => (
                                <RadioGroupItem
                                    key={account.id}
                                    value={account.id}
                                    disabled={account.isArchived && account.id !== value}
                                    onClick={() => {
                                        if (account.id === value) setOpen(false)
                                    }}
                                    className={cn(
                                        'h-auto w-full justify-start gap-3 rounded-lg border border-border p-3',
                                        'text-left text-foreground data-checked:border-primary data-checked:bg-primary-background',
                                    )}
                                >
                                    <span className="min-w-0 flex-1 truncate">
                                        {account.name}
                                        {account.isArchived ? ' (archived)' : ''}
                                    </span>
                                </RadioGroupItem>
                            ))}
                        </RadioGroup>
                    ) : (
                        <p className="py-8 text-center text-sm text-muted-foreground">
                            No accounts match your search.
                        </p>
                    )}
                </SelectionDrawer>
            </FormField>
        )
    },
)

AccountSelectionField.displayName = 'AccountSelectionField'
