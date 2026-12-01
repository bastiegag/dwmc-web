import { forwardRef, useState } from 'react'
import type { ComponentRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { ColorPicker } from '@/components/ui'
import type { ColorPickerProps } from '@/components/ui'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'
import { cn } from '@/lib/utils'
import { SEMANTIC_COLOR_OPTIONS } from '@/shared/semantic-colors'
import { useIsMobile } from '@/shared/media/use-is-mobile'
import { Field, FieldDescription, FieldError, FieldLegend, Fieldset } from './Field'
import type { SemanticColor } from '@/shared/semantic-colors'

export interface ColorPickerFieldProps extends Omit<
    ColorPickerProps,
    | 'id'
    | 'required'
    | 'disabled'
    | 'invalid'
    | 'aria-labelledby'
    | 'aria-describedby'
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

export const ColorPickerField = forwardRef<ComponentRef<typeof ColorPicker>, ColorPickerFieldProps>(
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
                            onOpenChange={setOpen}
                            title="Choose color"
                            trigger={
                                <button
                                    ref={ref}
                                    id={id}
                                    type="button"
                                    disabled={disabled}
                                    aria-label={`${label}: ${SEMANTIC_COLOR_OPTIONS.find((option) => option.value === pickerProps.value)?.label ?? 'Choose color'}`}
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
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'size-6 shrink-0 rounded-full',
                                                SEMANTIC_COLOR_OPTIONS.find(
                                                    (option) => option.value === pickerProps.value,
                                                )?.swatchClassName,
                                            )}
                                        />
                                        <span className="truncate">
                                            {SEMANTIC_COLOR_OPTIONS.find(
                                                (option) => option.value === pickerProps.value,
                                            )?.label ?? 'Choose color'}
                                        </span>
                                    </span>
                                    <ChevronDown
                                        className="size-4 shrink-0 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                </button>
                            }
                        >
                            <ColorPicker
                                {...pickerProps}
                                id={id}
                                required={required}
                                disabled={disabled}
                                invalid={Boolean(error)}
                                aria-labelledby={`${id}-legend`}
                                aria-describedby={describedBy}
                                onOptionClick={(option) => {
                                    if (option === pickerProps.value) setOpen(false)
                                }}
                                onValueChange={(value: SemanticColor) => {
                                    pickerProps.onValueChange(value)
                                    setOpen(false)
                                }}
                            />
                        </SelectionDrawer>
                    ) : (
                        <ColorPicker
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

ColorPickerField.displayName = 'ColorPickerField'
