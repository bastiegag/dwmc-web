import { forwardRef, useState } from 'react'
import type { ComponentRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { IconPicker } from '@/components/ui'
import type { IconPickerProps } from '@/components/ui'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'
import { cn } from '@/lib/utils'
import { FINANCE_ICON_REGISTRY } from '@/shared/finance-icons'
import { useIsMobile } from '@/shared/media/use-is-mobile'
import { Field, FieldDescription, FieldError, FieldLegend, Fieldset } from './Field'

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
        const SelectedIcon = selectedIcon?.Component
        const describedBy =
            [ariaDescribedBy, description && `${id}-description`, error && `${id}-error`]
                .filter(Boolean)
                .join(' ') || undefined

        return (
            <Field invalid={Boolean(error)} disabled={disabled} className={fieldClassName}>
                <Fieldset disabled={disabled} className={className}>
                    <FieldLegend id={`${id}-legend`}>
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
                                <button
                                    ref={ref}
                                    id={id}
                                    type="button"
                                    disabled={disabled}
                                    aria-label={`${label}: ${selectedIcon?.label ?? 'Choose icon'}`}
                                    aria-describedby={describedBy}
                                    data-invalid={Boolean(error) || undefined}
                                    data-required={required || undefined}
                                    className={cn(
                                        'flex h-11 w-full items-center justify-between gap-3 rounded-md border border-input bg-card px-3 text-sm text-foreground',
                                        'cursor-pointer transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                        'focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50',
                                    )}
                                >
                                    <span className="flex min-w-0 items-center gap-3">
                                        {SelectedIcon ? (
                                            <SelectedIcon
                                                className="size-5 shrink-0 text-muted-foreground"
                                                aria-hidden="true"
                                            />
                                        ) : null}
                                        <span className="truncate">
                                            {selectedIcon?.label ?? 'Choose icon'}
                                        </span>
                                    </span>
                                    <ChevronDown
                                        className="size-4 shrink-0 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                </button>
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
