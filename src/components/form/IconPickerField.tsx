import { forwardRef, useState } from 'react'
import type { ComponentRef } from 'react'
import { Wallet } from 'lucide-react'
import { IconPicker } from '@/components/ui'
import type { IconPickerProps } from '@/components/ui'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'
import { FINANCE_ICON_REGISTRY } from '@/shared/finance-icons'
import { useIsMobile } from '@/shared/media/use-is-mobile'
import { cn } from '@/lib/utils'
import { Field, FieldDescription, FieldError, FieldLegend, Fieldset } from './Field'
import { SelectionFieldRow } from './SelectionFieldRow'

export interface IconPickerFieldProps extends Omit<
    IconPickerProps,
    | 'id'
    | 'required'
    | 'disabled'
    | 'invalid'
    | 'aria-labelledby'
    | 'aria-describedby'
    | 'searchQuery'
    | 'onOptionClick'
> {
    id: string
    label: string
    description?: string
    error?: string
    required?: boolean
    disabled?: boolean
    className?: string
    fieldClassName?: string
    'aria-describedby'?: string
}

export const IconPickerField = forwardRef<ComponentRef<typeof IconPicker>, IconPickerFieldProps>(
    (
        {
            id,
            label,
            description,
            error,
            required,
            disabled,
            className,
            fieldClassName,
            'aria-describedby': ariaDescribedBy,
            ...pickerProps
        },
        ref,
    ) => {
        const isMobile = useIsMobile()
        const [open, setOpen] = useState(false)
        const [search, setSearch] = useState('')
        const selectedIcon = FINANCE_ICON_REGISTRY.find(
            (option) => option.value === pickerProps.value,
        )
        const SelectedIcon = selectedIcon?.Component ?? Wallet
        const describedBy =
            [ariaDescribedBy, description && `${id}-description`, error && `${id}-error`]
                .filter(Boolean)
                .join(' ') || undefined

        return (
            <Field invalid={Boolean(error)} disabled={disabled} className={fieldClassName}>
                <Fieldset disabled={disabled} className={cn('space-y-1.5', className)}>
                    <FieldLegend id={`${id}-legend`} variant="label">
                        {label}
                        {required && (
                            <span className="ml-1 text-destructive-border" aria-hidden="true">
                                *
                            </span>
                        )}
                    </FieldLegend>
                    {isMobile ? (
                        <SelectionDrawer
                            open={open}
                            onOpenChange={(nextOpen) => {
                                setOpen(nextOpen)
                                if (!nextOpen) setSearch('')
                            }}
                            title="Choose icon"
                            trigger={
                                <SelectionFieldRow
                                    ref={ref}
                                    id={id}
                                    label={label}
                                    value={selectedIcon?.label ?? 'Choose icon'}
                                    disabled={disabled}
                                    aria-describedby={describedBy}
                                    data-invalid={Boolean(error) || undefined}
                                    data-required={required || undefined}
                                    leading={
                                        <span className="grid size-10 place-items-center rounded-xl bg-muted text-muted-foreground">
                                            <SelectedIcon className="size-5" />
                                        </span>
                                    }
                                />
                            }
                            search={{
                                label: 'Search icons',
                                value: search,
                                onChange: setSearch,
                            }}
                        >
                            <IconPicker
                                {...pickerProps}
                                id={id}
                                required={required}
                                disabled={disabled}
                                invalid={Boolean(error)}
                                aria-labelledby={`${id}-legend`}
                                aria-describedby={describedBy}
                                searchQuery={search}
                                onOptionClick={(option) => {
                                    if (option === pickerProps.value) setOpen(false)
                                }}
                                onValueChange={(value) => {
                                    pickerProps.onValueChange(value)
                                    setOpen(false)
                                }}
                            />
                        </SelectionDrawer>
                    ) : (
                        <IconPicker
                            {...pickerProps}
                            ref={ref}
                            id={id}
                            required={required}
                            disabled={disabled}
                            invalid={Boolean(error)}
                            aria-labelledby={`${id}-legend`}
                            aria-describedby={describedBy}
                        />
                    )}
                    {description && (
                        <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
                    )}
                    <FieldError id={`${id}-error`}>{error}</FieldError>
                </Fieldset>
            </Field>
        )
    },
)

IconPickerField.displayName = 'IconPickerField'
