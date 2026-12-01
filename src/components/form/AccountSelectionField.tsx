import { forwardRef, useMemo, useState } from 'react'
import type { ComponentRef, FocusEventHandler } from 'react'
import { ChevronDown } from 'lucide-react'
import { FormField } from '@/components/form/FormField'
import { RadioGroup, RadioGroupItem } from '@/components/ui/forms/RadioGroup'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'
import { SelectField } from './SelectField'
import { cn } from '@/lib/utils'
import type { Account } from '@/features/accounts/types/account.types'
import { useIsMobile } from '@/shared/media/use-is-mobile'
import { getFieldDescribedBy } from './fieldUtils'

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
                        <button
                            ref={ref}
                            id={id}
                            type="button"
                            disabled={disabled}
                            aria-label={
                                selectedAccount ? `${label}: ${selectedAccount.name}` : label
                            }
                            data-invalid={Boolean(error) || undefined}
                            data-required={required || undefined}
                            aria-describedby={getFieldDescribedBy(
                                id,
                                undefined,
                                description,
                                error,
                            )}
                            onBlur={onBlur}
                            className={cn(
                                'flex h-10 w-full min-w-0 items-center justify-between gap-2',
                                'rounded-md border border-input bg-card px-3 py-2',
                                'text-sm text-foreground transition-colors motion-reduce:transition-none',
                                'cursor-pointer outline-none hover:bg-accent/50',
                                'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                                'disabled:cursor-not-allowed disabled:opacity-50',
                                'data-[invalid=true]:border-destructive',
                                className,
                            )}
                        >
                            <span className="min-w-0 flex-1 truncate text-left">
                                {selectedAccount?.name ?? placeholder}
                            </span>
                            <ChevronDown
                                className="size-4 shrink-0 text-muted-foreground"
                                aria-hidden="true"
                            />
                        </button>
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
