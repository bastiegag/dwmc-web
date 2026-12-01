import { forwardRef, useMemo, useState } from 'react'
import type { ComponentRef, FocusEventHandler } from 'react'
import { Wallet } from 'lucide-react'
import { FormField } from '@/components/form/FormField'
import { RadioGroup, RadioGroupItem } from '@/components/ui/forms/RadioGroup'
import { SelectionDrawer } from '@/components/ui/overlays/SelectionDrawer'
import { SelectField } from './SelectField'
import { cn } from '@/lib/utils'
import type { Category } from '@/features/categories/types/category.types'
import type { SectionWithCategories } from '@/features/categories/types/section.types'
import { useIsMobile } from '@/shared/media/use-is-mobile'
import { getFieldDescribedBy } from './fieldUtils'
import { SelectionFieldRow } from './SelectionFieldRow'
import { getFinanceIconOption, isFinanceIconName } from '@/shared/finance-icons'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'

const NO_CATEGORY_VALUE = '__no_category__'

export type CategorySelectionFieldProps = {
    id: string
    label: string
    name?: string
    sections: SectionWithCategories[]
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
    ) => {
        const isMobile = useIsMobile()
        const [open, setOpen] = useState(false)
        const [search, setSearch] = useState('')
        const categories = sections.flatMap((section) =>
            section.categories.map((category) => ({
                sectionName: section.name,
                sectionColor: section.color,
                category,
            })),
        )
        const selectedCategoryEntry = categories.find(({ category }) => category.id === value)
        const selectedCategory = selectedCategoryEntry?.category
        const selectedCategoryIcon =
            selectedCategory && isFinanceIconName(selectedCategory.icon)
                ? getFinanceIconOption(selectedCategory.icon)
                : undefined
        const selectedCategoryColor =
            selectedCategoryIcon && isSemanticColor(selectedCategoryEntry?.sectionColor)
                ? selectedCategoryEntry.sectionColor
                : undefined
        const CategoryIcon = selectedCategoryIcon?.Component ?? Wallet
        const filteredSections = useMemo(() => {
            const query = search.trim().toLocaleLowerCase()
            return sections
                .map((section) => ({
                    section,
                    categories: section.categories.filter(
                        (category) =>
                            category.name.toLocaleLowerCase().includes(query) ||
                            section.name.toLocaleLowerCase().includes(query),
                    ),
                }))
                .filter(({ categories: filtered }) => filtered.length > 0)
        }, [sections, search])

        if (!isMobile) {
            const groups = sections
                .filter((section) => section.categories.length > 0)
                .map((section) => ({
                    label: section.isArchived ? `${section.name} (archived)` : section.name,
                    options: section.categories.map((category) => ({
                        value: category.id,
                        label: category.isArchived ? `${category.name} (archived)` : category.name,
                        disabled: category.isArchived && category.id !== (value ?? ''),
                    })),
                }))

            return (
                <SelectField
                    ref={ref}
                    id={id}
                    label={label}
                    name={name}
                    options={
                        includeNoCategory
                            ? [{ value: NO_CATEGORY_VALUE, label: 'No category' }]
                            : undefined
                    }
                    groups={groups}
                    value={includeNoCategory && value === null ? NO_CATEGORY_VALUE : value}
                    onValueChange={(nextValue) =>
                        onValueChange(
                            typeof nextValue === 'string' && nextValue !== NO_CATEGORY_VALUE
                                ? nextValue
                                : null,
                        )
                    }
                    onBlur={onBlur}
                    placeholder={includeNoCategory ? 'No category' : placeholder}
                    valueLabel={
                        selectedCategory
                            ? `${selectedCategory.name}${selectedCategory.isArchived ? ' (archived)' : ''}`
                            : undefined
                    }
                    description={description}
                    error={error}
                    required={required}
                    disabled={disabled}
                    className={className}
                    fieldClassName={fieldClassName}
                />
            )
        }

        const drawerValue = includeNoCategory && value === null ? NO_CATEGORY_VALUE : (value ?? '')
        const displayValue = selectedCategory
            ? `${selectedCategory.name}${selectedCategory.isArchived ? ' (archived)' : ''}`
            : includeNoCategory && value === null
              ? 'No category'
              : undefined

        const selectOption = (nextValue: string) => {
            onValueChange(nextValue === NO_CATEGORY_VALUE ? null : nextValue)
            setOpen(false)
        }

        const renderCategoryOption = (category: Category) => (
            <RadioGroupItem
                key={category.id}
                value={category.id}
                disabled={category.isArchived && category.id !== value}
                onClick={() => {
                    if (category.id === value) setOpen(false)
                }}
                className={cn(
                    'h-auto w-full justify-start gap-3 rounded-lg border border-border p-3',
                    'text-left text-foreground data-checked:border-primary data-checked:bg-primary-background',
                )}
            >
                <span className="min-w-0 flex-1 truncate">
                    {category.name}
                    {category.isArchived ? ' (archived)' : ''}
                </span>
            </RadioGroupItem>
        )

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
                    title="Select category"
                    trigger={
                        <SelectionFieldRow
                            ref={ref}
                            id={id}
                            label={label}
                            value={displayValue ?? placeholder}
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
                                selectedCategory ? (
                                    <span
                                        className={cn(
                                            'grid size-10 place-items-center rounded-full',
                                            selectedCategoryColor
                                                ? getSemanticColorClassName(selectedCategoryColor)
                                                : 'bg-muted text-muted-foreground',
                                        )}
                                        style={
                                            selectedCategoryColor
                                                ? {
                                                      color: `var(--${selectedCategoryColor}-foreground)`,
                                                  }
                                                : undefined
                                        }
                                    >
                                        <CategoryIcon className="size-5" />
                                    </span>
                                ) : undefined
                            }
                        />
                    }
                    search={{
                        label: 'Search categories',
                        value: search,
                        onChange: setSearch,
                    }}
                >
                    <RadioGroup
                        aria-label="Categories"
                        value={drawerValue}
                        onValueChange={selectOption}
                        className="gap-4"
                    >
                        {includeNoCategory ? (
                            <RadioGroupItem
                                value={NO_CATEGORY_VALUE}
                                onClick={() => {
                                    if (value === null) setOpen(false)
                                }}
                                className={cn(
                                    'h-auto w-full justify-start gap-3 rounded-lg border border-border p-3',
                                    'text-left text-foreground data-checked:border-primary data-checked:bg-primary-background',
                                )}
                            >
                                No category
                            </RadioGroupItem>
                        ) : null}
                        {filteredSections.map(({ section, categories: sectionCategories }) => (
                            <div key={section.id} className="space-y-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                    {section.name}
                                    {section.isArchived ? ' (archived)' : ''}
                                </p>
                                {sectionCategories.map((category) =>
                                    renderCategoryOption(category),
                                )}
                            </div>
                        ))}
                        {filteredSections.length === 0 ? (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                No categories match your search.
                            </p>
                        ) : null}
                    </RadioGroup>
                </SelectionDrawer>
            </FormField>
        )
    },
)

CategorySelectionField.displayName = 'CategorySelectionField'
