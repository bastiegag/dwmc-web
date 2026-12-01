import { forwardRef } from 'react'
import type { ComponentRef } from 'react'
import { format, isValid } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { enCA } from 'date-fns/locale'
import { Button, DatePicker } from '@/components/ui'
import type { DatePickerProps } from '@/components/ui'
import { cn } from '@/lib/utils'
import { FormField } from './FormField'
import { getFieldDescribedBy } from './fieldUtils'

export interface DateNavigatorFieldProps extends Omit<
    DatePickerProps,
    'id' | 'className' | 'aria-label'
> {
    id: string
    label: string
    description?: string
    error?: string
    required?: boolean
    fieldClassName?: string
    className?: string
    isDateDisabled?: (date: Date) => boolean
    'aria-describedby'?: string
}

const stepLocalDate = (date: Date, amount: number) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount)

export const DateNavigatorField = forwardRef<
    ComponentRef<typeof DatePicker>,
    DateNavigatorFieldProps
>(
    (
        {
            id,
            label,
            description,
            error,
            required,
            disabled,
            fieldClassName,
            className,
            isDateDisabled,
            'aria-describedby': ariaDescribedBy,
            date,
            onSelect,
            disabledDates,
            locale = enCA,
            dateFormat = 'EEE, MMM d',
            onBlur,
        },
        ref,
    ) => {
        const selectedDate = date && isValid(date) ? date : undefined
        const baseDate = selectedDate ?? new Date()
        const previousDate = stepLocalDate(baseDate, -1)
        const nextDate = stepLocalDate(baseDate, 1)
        const calendarDisabledDates = [
            ...(disabledDates
                ? Array.isArray(disabledDates)
                    ? disabledDates
                    : [disabledDates]
                : []),
            ...(isDateDisabled ? [isDateDisabled] : []),
        ]
        const describedBy =
            [
                getFieldDescribedBy(id, ariaDescribedBy, description, error),
                required && `${id}-required`,
            ]
                .filter(Boolean)
                .join(' ') || undefined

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
                <div className="flex min-w-0 items-center gap-1">
                    <Button
                        type="button"
                        variant="link"
                        icon
                        className="size-11"
                        disabled={disabled || isDateDisabled?.(previousDate)}
                        aria-label="Previous day"
                        onBlur={onBlur}
                        onClick={() => onSelect(previousDate)}
                    >
                        <ChevronLeft aria-hidden="true" />
                    </Button>
                    <DatePicker
                        ref={ref}
                        id={id}
                        date={selectedDate}
                        onSelect={onSelect}
                        onBlur={onBlur}
                        disabled={disabled}
                        disabledDates={calendarDisabledDates}
                        locale={locale}
                        dateFormat={dateFormat}
                        placeholder="Choose a date"
                        aria-label={
                            selectedDate
                                ? `Choose transaction date: ${format(selectedDate, 'PPPP', { locale })}`
                                : 'Choose transaction date'
                        }
                        aria-describedby={describedBy}
                        data-invalid={Boolean(error) || undefined}
                        data-required={required || undefined}
                        className={cn(
                            'h-12 min-w-0 flex-1 justify-center border-x-0 bg-transparent px-2 text-center shadow-none',
                            className,
                        )}
                    />
                    <Button
                        type="button"
                        variant="link"
                        icon
                        className="size-11"
                        disabled={disabled || isDateDisabled?.(nextDate)}
                        aria-label="Next day"
                        onBlur={onBlur}
                        onClick={() => onSelect(nextDate)}
                    >
                        <ChevronRight aria-hidden="true" />
                    </Button>
                </div>
                {required ? (
                    <span id={`${id}-required`} className="sr-only">
                        Required
                    </span>
                ) : null}
            </FormField>
        )
    },
)

DateNavigatorField.displayName = 'DateNavigatorField'
