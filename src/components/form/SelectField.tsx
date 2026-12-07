import { Children, forwardRef, isValidElement, useState } from 'react'
import type { ComponentPropsWithoutRef, ComponentRef, ReactNode } from 'react'
import { FormField } from './FormField'
import { getFieldDescribedBy } from './fieldUtils'
import {
    ResponsiveSelect,
    type ResponsiveSelectGroup,
    type ResponsiveSelectOption,
    type ResponsiveSelectSearch,
} from './ResponsiveSelect'
import { Select, SelectTrigger } from '@/components/ui'
import type { SelectContentProps } from '@/components/ui'

export type SelectFieldOption = ResponsiveSelectOption

export type SelectFieldGroup = ResponsiveSelectGroup

export interface SelectFieldProps extends Omit<
    ComponentPropsWithoutRef<typeof Select>,
    'children' | 'value' | 'defaultValue' | 'onValueChange'
> {
    id: string
    label: string
    description?: string
    error?: string
    placeholder?: string
    options?: SelectFieldOption[]
    groups?: SelectFieldGroup[]
    search?: ResponsiveSelectSearch
    title?: string
    valueLabel?: ReactNode
    value?: string | null
    defaultValue?: string
    onValueChange?: (value: string, ...details: unknown[]) => void
    children?: ReactNode
    className?: string
    fieldClassName?: string
    contentProps?: Omit<SelectContentProps, 'children'>
    onBlur?: React.FocusEventHandler<HTMLButtonElement>
    'aria-describedby'?: string
}

export const SelectField = forwardRef<ComponentRef<typeof SelectTrigger>, SelectFieldProps>(
    (
        {
            id,
            label,
            description,
            error,
            placeholder = 'Select an option',
            options,
            groups,
            search,
            title,
            valueLabel,
            children,
            className,
            fieldClassName,
            contentProps,
            required,
            disabled,
            value,
            defaultValue,
            onValueChange,
            onBlur,
            'aria-describedby': ariaDescribedBy,
            ...selectProps
        },
        ref,
    ) => {
        const [uncontrolledValue, setUncontrolledValue] = useState(value ?? defaultValue)
        const describedBy = getFieldDescribedBy(id, ariaDescribedBy, description, error)
        const selectedValue = value !== undefined ? value : uncontrolledValue
        const allOptions = [
            ...(options ?? []),
            ...(groups?.flatMap((group) => group.options) ?? []),
        ]
        const selectedLabel =
            valueLabel ?? allOptions.find((option) => option.value === selectedValue)?.label
        const childrenOptions: SelectFieldOption[] = []
        const collectChildOptions = (nodes: ReactNode) => {
            Children.forEach(nodes, (node) => {
                if (!isValidElement(node)) return

                const childProps = node.props as {
                    value?: unknown
                    disabled?: boolean
                    children?: ReactNode
                }
                if (typeof childProps.value === 'string') {
                    childrenOptions.push({
                        value: childProps.value,
                        label: childProps.children,
                        disabled: childProps.disabled,
                    })
                    return
                }
                collectChildOptions(childProps.children)
            })
        }
        collectChildOptions(children)
        const mobileOptions = options?.length || groups?.length ? allOptions : childrenOptions
        const handleValueChange: NonNullable<SelectFieldProps['onValueChange']> = (
            nextValue,
            ...details
        ) => {
            if (value === undefined) setUncontrolledValue(nextValue)
            onValueChange?.(nextValue, ...details)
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
                <ResponsiveSelect
                    {...selectProps}
                    id={id}
                    label={label}
                    value={value}
                    defaultValue={defaultValue}
                    onValueChange={handleValueChange}
                    required={required}
                    disabled={disabled}
                    ref={ref}
                    onBlur={onBlur}
                    placeholder={placeholder}
                    valueLabel={selectedLabel}
                    options={options}
                    groups={groups}
                    search={search}
                    title={title}
                    mobileOptions={mobileOptions}
                    invalid={Boolean(error)}
                    describedBy={describedBy}
                    className={className}
                    contentProps={contentProps}
                    children={children}
                />
            </FormField>
        )
    },
)

SelectField.displayName = 'SelectField'
