import { forwardRef, useState } from 'react'
import type { ComponentRef } from 'react'
import { ColorPicker } from '@/components/ui'
import type { ColorPickerProps } from '@/components/ui'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'
import { cn } from '@/lib/utils'
import { SEMANTIC_COLOR_OPTIONS } from '@/shared/semantic-colors'
import { useIsMobile } from '@/shared/media/use-is-mobile'
import { Field, FieldDescription, FieldError, FieldLegend, Fieldset } from './Field'
import type { SemanticColor } from '@/shared/semantic-colors'
import { SelectionFieldRow } from './SelectionFieldRow'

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
        const selectedColor = SEMANTIC_COLOR_OPTIONS.find(
            (option) => option.value === pickerProps.value,
        )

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
                            onOpenChange={setOpen}
                            title="Choose color"
                            trigger={
                                <SelectionFieldRow
                                    ref={ref}
                                    id={id}
                                    label={label}
                                    value={selectedColor?.label ?? 'Choose color'}
                                    disabled={disabled}
                                    aria-describedby={describedBy}
                                    data-invalid={Boolean(error) || undefined}
                                    data-required={required || undefined}
                                    leading={
                                        <span
                                            aria-hidden="true"
                                            className={cn(
                                                'block size-8 shrink-0 rounded-full border-0',
                                                selectedColor?.swatchClassName ?? 'bg-muted',
                                            )}
                                        />
                                    }
                                />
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
