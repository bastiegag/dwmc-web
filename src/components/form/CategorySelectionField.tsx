import { forwardRef } from 'react'
import type { ComponentRef, FocusEventHandler } from 'react'
import { FinanceSelectionBadge } from './FinanceSelectionBadge'
import { SelectField } from './SelectField'
import type { Category } from '@/features/categories/types/category.types'
import type { SectionWithCategories } from '@/features/categories/types/section.types'

const NO_CATEGORY_VALUE = '__no_category__'

type CategorySelectionSection = Omit<SectionWithCategories, 'categories' | 'color'> & {
    color: string
    categories: (Omit<Category, 'icon'> & { icon: string })[]
}

export type CategorySelectionFieldProps = {
    id: string
    label: string
    name?: string
    sections: CategorySelectionSection[]
    value: string | null
    onValueChange: (value: string | null) => void
    onBlur?: FocusEventHandler<HTMLButtonElement>
    placeholder?: string
    description?: string
    error?: string
    required?: boolean
    disabled?: boolean
    includeNoCategory?: boolean
    className?: string
    fieldClassName?: string
}

export const CategorySelectionField = forwardRef<
    ComponentRef<typeof SelectField>,
    CategorySelectionFieldProps
>(
    (
        {
            id,
            label,
            name,
            sections,
            value,
            onValueChange,
            onBlur,
            placeholder = 'Select a category',
            description,
            error,
            required,
            disabled,
            includeNoCategory = false,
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
            title="Select category"
            options={
                includeNoCategory
                    ? [{ value: NO_CATEGORY_VALUE, label: 'No category', textValue: 'No category' }]
                    : undefined
            }
            groups={sections
                .filter((section) => section.categories.length > 0)
                .map((section) => ({
                    label: section.isArchived ? `${section.name} (archived)` : section.name,
                    searchText: section.name,
                    options: section.categories.map((category) => {
                        const textValue = `${category.name}${category.isArchived ? ' (archived)' : ''}`

                        return {
                            value: category.id,
                            label: textValue,
                            textValue,
                            searchText: `${category.name} ${section.name}`,
                            disabled: category.isArchived && category.id !== value,
                            leading: (
                                <FinanceSelectionBadge icon={category.icon} color={section.color} />
                            ),
                            selectedLeading: (
                                <FinanceSelectionBadge
                                    icon={category.icon}
                                    color={section.color}
                                    size="selected"
                                />
                            ),
                        }
                    }),
                }))}
            search={{ label: 'Search categories' }}
            value={includeNoCategory && value === null ? NO_CATEGORY_VALUE : value}
            onValueChange={(nextValue) =>
                onValueChange(nextValue === NO_CATEGORY_VALUE ? null : nextValue || null)
            }
            onBlur={onBlur}
            placeholder={includeNoCategory ? 'No category' : placeholder}
            description={description}
            error={error}
            required={required}
            disabled={disabled}
            className={className}
            fieldClassName={fieldClassName}
        />
    ),
)

CategorySelectionField.displayName = 'CategorySelectionField'
