import { forwardRef, useState, type ReactNode } from 'react'
import type { ComponentPropsWithoutRef, ComponentRef, FocusEventHandler } from 'react'
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectGroupLabel,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui'
import type { SelectContentProps } from '@/components/ui'
import { RadioGroup } from '@/components/ui/forms/RadioGroup'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'
import { useIsMobile } from '@/shared/media/use-is-mobile'
import { SelectionFieldRow } from './SelectionFieldRow'
import { SelectionMenuOption } from './SelectionMenuOption'

export type ResponsiveSelectOption = {
    value: string
    label: ReactNode
    disabled?: boolean
}

export type ResponsiveSelectGroup = {
    label: ReactNode
    options: ResponsiveSelectOption[]
}

export type ResponsiveSelectProps = Omit<
    ComponentPropsWithoutRef<typeof Select>,
    'children' | 'value' | 'defaultValue' | 'onValueChange' | 'disabled' | 'required'
> & {
    id: string
    label: string
    value?: string | null
    defaultValue?: string
    onValueChange?: (value: string, ...details: unknown[]) => void
    onBlur?: FocusEventHandler<HTMLButtonElement>
    placeholder?: string
    valueLabel?: ReactNode
    options?: ResponsiveSelectOption[]
    groups?: ResponsiveSelectGroup[]
    mobileOptions?: ResponsiveSelectOption[]
    disabled?: boolean
    required?: boolean
    invalid?: boolean
    describedBy?: string
    leading?: ReactNode
    title?: string
    className?: string
    contentProps?: Omit<SelectContentProps, 'children'>
    children?: ReactNode
}

const getNodeText = (node: ReactNode): string => {
    if (node == null || typeof node === 'boolean') return ''
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(getNodeText).join('')
    return ''
}

export const ResponsiveSelect = forwardRef<
    ComponentRef<typeof SelectTrigger>,
    ResponsiveSelectProps
>(
    (
        {
            id,
            label,
            value,
            defaultValue,
            onValueChange,
            onBlur,
            placeholder = 'Select an option',
            valueLabel,
            options = [],
            groups = [],
            mobileOptions,
            disabled,
            required,
            invalid,
            describedBy,
            leading,
            title,
            className,
            contentProps,
            children,
            ...selectProps
        },
        ref,
    ) => {
        const isMobile = useIsMobile()
        const [open, setOpen] = useState(false)
        const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
        const selectedValue = value !== undefined ? value : uncontrolledValue
        const allOptions = [...options, ...groups.flatMap((group) => group.options)]
        const selectedOption = allOptions.find((option) => option.value === selectedValue)
        const selectedLabel = valueLabel ?? selectedOption?.label
        const displayValue = selectedLabel ?? placeholder
        const accessibleValue = getNodeText(displayValue) || placeholder
        const drawerOptions = mobileOptions ?? allOptions

        const handleValueChange = (nextValue: unknown, ...details: unknown[]) => {
            if (typeof nextValue !== 'string') return
            if (value === undefined) setUncontrolledValue(nextValue)
            onValueChange?.(nextValue, ...details)
            setOpen(false)
        }

        if (isMobile) {
            return (
                <SelectionDrawer
                    open={open}
                    onOpenChange={setOpen}
                    title={title ?? `Select ${label.toLocaleLowerCase()}`}
                    trigger={
                        <SelectionFieldRow
                            ref={ref}
                            id={id}
                            label={label}
                            value={displayValue}
                            ariaValueLabel={accessibleValue}
                            disabled={disabled}
                            aria-describedby={describedBy}
                            data-invalid={invalid || undefined}
                            data-required={required || undefined}
                            onBlur={onBlur}
                            leading={leading}
                            className={className}
                        />
                    }
                >
                    <RadioGroup
                        aria-label={label}
                        value={selectedValue ?? ''}
                        onValueChange={handleValueChange}
                        className="gap-0"
                    >
                        {groups.length > 0
                            ? groups.map((group, index) => (
                                  <div key={index} className="space-y-2">
                                      <p className="px-1 text-xs font-semibold text-muted-foreground">
                                          {group.label}
                                      </p>
                                      {group.options.map((option) => (
                                          <SelectionMenuOption
                                              key={option.value}
                                              value={option.value}
                                              selected={option.value === selectedValue}
                                              disabled={option.disabled}
                                              onSameSelected={() => setOpen(false)}
                                          >
                                              {option.label}
                                          </SelectionMenuOption>
                                      ))}
                                  </div>
                              ))
                            : drawerOptions.map((option) => (
                                  <SelectionMenuOption
                                      key={option.value}
                                      value={option.value}
                                      selected={option.value === selectedValue}
                                      disabled={option.disabled}
                                      onSameSelected={() => setOpen(false)}
                                  >
                                      {option.label}
                                  </SelectionMenuOption>
                              ))}
                    </RadioGroup>
                </SelectionDrawer>
            )
        }

        return (
            <Select
                {...selectProps}
                value={value}
                defaultValue={defaultValue}
                onValueChange={handleValueChange}
                required={required}
                disabled={disabled}
            >
                <SelectTrigger
                    ref={ref}
                    id={id}
                    aria-label={label}
                    aria-invalid={invalid || undefined}
                    aria-required={required || undefined}
                    aria-describedby={describedBy}
                    data-invalid={invalid || undefined}
                    onBlur={onBlur}
                    className={className}
                >
                    <SelectValue placeholder={placeholder}>{selectedLabel}</SelectValue>
                </SelectTrigger>
                <SelectContent {...contentProps}>
                    {children ?? (
                        <>
                            {options.map((option) => (
                                <SelectItem
                                    key={option.value}
                                    value={option.value}
                                    disabled={option.disabled}
                                >
                                    {option.label}
                                </SelectItem>
                            ))}
                            {groups.map((group, index) => (
                                <SelectGroup key={index}>
                                    <SelectGroupLabel>{group.label}</SelectGroupLabel>
                                    {group.options.map((option) => (
                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                            disabled={option.disabled}
                                        >
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectGroup>
                            ))}
                        </>
                    )}
                </SelectContent>
            </Select>
        )
    },
)

ResponsiveSelect.displayName = 'ResponsiveSelect'
