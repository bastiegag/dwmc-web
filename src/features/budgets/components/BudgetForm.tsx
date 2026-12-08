import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { CategorySelectionField, CurrencyInput, SelectField } from '@/components/form'
import { FormError } from '@/components/form/FormError'
import { Button, DrawerBody, DrawerFooter } from '@/components/ui'
import { MAX_MONEY_AMOUNT } from '@/shared/money'
import { formatMonthLabel } from '@/shared/month'
import type { Budget } from '@/features/budgets/types/budget.types'
import type { BudgetSection } from '@/features/budgets/types/budget.types'
import {
    budgetFormSchema,
    type BudgetFormInput,
    type BudgetFormValues,
} from '@/features/budgets/schemas/budget.schema'
import type { SectionWithCategories } from '@/features/categories/types'

type Props = {
    sections: SectionWithCategories[]
    budgetSections: Pick<BudgetSection, 'id' | 'name' | 'month'>[]
    initialValues: BudgetFormInput
    submitLabel: string
    allowBudgetSectionChange?: boolean
    budgetSectionLabel?: string
    existingBudgets?: Budget[]
    editingBudgetId?: string
    isPending?: boolean
    isArchivePending?: boolean
    isCategoriesLoading?: boolean
    isBudgetsFetching?: boolean
    isBudgetsError?: boolean
    hasBudgetSectionsData?: boolean
    isBudgetSectionsFetching?: boolean
    isBudgetSectionsError?: boolean
    onRetryBudgets?: () => void
    onRetryBudgetSections?: () => void
    errorMessage?: string | null
    onArchive?: () => void
    onSubmit: (values: BudgetFormValues) => Promise<void> | void
}

export const BudgetForm = ({
    sections,
    budgetSections,
    initialValues,
    submitLabel,
    allowBudgetSectionChange = false,
    budgetSectionLabel,
    existingBudgets,
    editingBudgetId,
    isPending = false,
    isArchivePending = false,
    isCategoriesLoading = false,
    isBudgetsFetching = false,
    isBudgetsError = false,
    hasBudgetSectionsData = true,
    isBudgetSectionsFetching = false,
    isBudgetSectionsError = false,
    onRetryBudgets,
    onRetryBudgetSections,
    errorMessage,
    onArchive,
    onSubmit,
}: Props) => {
    const {
        handleSubmit,
        control,
        reset,
        setValue,
        formState: { isSubmitting },
    } = useForm<BudgetFormInput, unknown, BudgetFormValues>({
        resolver: zodResolver(budgetFormSchema),
        mode: 'onBlur',
        defaultValues: initialValues,
    })

    useEffect(() => {
        reset(initialValues)
    }, [initialValues, reset])

    const selectedCategoryId = useWatch({ control, name: 'categoryId' })
    const hasBudgetData = existingBudgets !== undefined
    const budgetedCategoryIds = new Set(
        (existingBudgets ?? [])
            .filter((budget) => budget.id !== editingBudgetId)
            .map((budget) => budget.category.id),
    )
    const selectableSections = sections
        .map((section) => ({
            ...section,
            categories: section.categories.filter(
                (category) =>
                    category.id === initialValues.categoryId ||
                    (!category.isArchived && !budgetedCategoryIds.has(category.id)),
            ),
        }))
        .filter((section) => section.categories.length > 0)
    const selectableCategories = selectableSections.flatMap((section) => section.categories)
    const isSelectedCategoryAvailable = selectableCategories.some(
        (category) => category.id === selectedCategoryId,
    )
    const isDisabled = isPending || isSubmitting || isArchivePending
    const isBudgetQueryPending = isBudgetsFetching && !hasBudgetData
    const hasBudgetQueryError = isBudgetsError && !hasBudgetData && !isBudgetQueryPending
    const isBudgetSectionsQueryPending =
        allowBudgetSectionChange && isBudgetSectionsFetching && !hasBudgetSectionsData
    const hasBudgetSectionsQueryError =
        allowBudgetSectionChange &&
        isBudgetSectionsError &&
        !hasBudgetSectionsData &&
        !isBudgetSectionsQueryPending
    const isCategoryDisabled =
        isDisabled ||
        isCategoriesLoading ||
        isBudgetQueryPending ||
        hasBudgetQueryError ||
        selectableCategories.length === 0
    const categoryDescription = isCategoriesLoading
        ? 'Loading categories...'
        : isBudgetQueryPending
          ? 'Checking existing budgets for this month...'
          : hasBudgetQueryError
            ? 'Could not check existing budgets for this month.'
            : selectableCategories.length === 0
              ? 'No available categories for this month. Add a category in Categories or choose another section.'
              : undefined

    useEffect(() => {
        if (
            hasBudgetData &&
            !isCategoriesLoading &&
            selectedCategoryId &&
            !isSelectedCategoryAvailable
        ) {
            setValue('categoryId', '')
        }
    }, [
        hasBudgetData,
        isCategoriesLoading,
        isSelectedCategoryAvailable,
        selectedCategoryId,
        setValue,
    ])

    return (
        <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={handleSubmit(async (values) => await onSubmit(values))}
            noValidate
        >
            <fieldset
                disabled={isDisabled}
                className="flex min-h-0 min-w-0 flex-1 flex-col border-0 p-0"
            >
                <DrawerBody className="space-y-4 py-4">
                    <Controller
                        name="amount"
                        control={control}
                        render={({ field, fieldState }) => (
                            <CurrencyInput
                                id="budget-amount"
                                name={field.name}
                                ref={field.ref}
                                value={field.value ?? null}
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                label="Amount"
                                required
                                currency="CAD"
                                locale="fr-CA"
                                min="0"
                                max={MAX_MONEY_AMOUNT}
                                className="h-16 text-center text-3xl font-semibold tabular-nums"
                                error={fieldState.error?.message}
                            />
                        )}
                    />

                    <div className="space-y-4 rounded-lg bg-muted/40 p-3">
                        {allowBudgetSectionChange ? (
                            <Controller
                                name="budgetSectionId"
                                control={control}
                                render={({ field, fieldState }) => (
                                    <SelectField
                                        id="budget-section"
                                        label="Budget section"
                                        options={budgetSections.map((section) => ({
                                            value: section.id,
                                            label: section.name,
                                        }))}
                                        required
                                        value={field.value || null}
                                        onValueChange={field.onChange}
                                        onBlur={field.onBlur}
                                        ref={field.ref}
                                        disabled={
                                            isDisabled ||
                                            isBudgetSectionsQueryPending ||
                                            hasBudgetSectionsQueryError ||
                                            budgetSections.length === 0
                                        }
                                        error={fieldState.error?.message}
                                        placeholder="Select a budget section"
                                        description={
                                            isBudgetSectionsQueryPending
                                                ? 'Loading budget sections...'
                                                : hasBudgetSectionsQueryError
                                                  ? 'Could not load budget sections.'
                                                  : undefined
                                        }
                                    />
                                )}
                            />
                        ) : (
                            <div className="flex items-center justify-between gap-3 text-sm">
                                <span className="text-muted-foreground">Budget section</span>
                                <span className="font-medium">{budgetSectionLabel ?? '—'}</span>
                            </div>
                        )}
                        <Controller
                            name="categoryId"
                            control={control}
                            render={({ field, fieldState }) => {
                                return (
                                    <CategorySelectionField
                                        id="budget-category"
                                        label="Category"
                                        name={field.name}
                                        sections={selectableSections}
                                        required
                                        value={field.value || null}
                                        onValueChange={(value) => field.onChange(value ?? '')}
                                        onBlur={field.onBlur}
                                        ref={field.ref}
                                        disabled={isCategoryDisabled}
                                        error={fieldState.error?.message}
                                        description={categoryDescription}
                                        placeholder="Select a category"
                                    />
                                )
                            }}
                        />
                        <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="text-muted-foreground">Budget month</span>
                            <span className="font-medium tabular-nums">
                                {formatMonthLabel(initialValues.month)}
                            </span>
                        </div>
                    </div>
                </DrawerBody>
                <DrawerFooter className="mt-0">
                    <FormError message={errorMessage} />
                    {hasBudgetQueryError ? (
                        <div className="flex items-center justify-between gap-2 text-sm text-destructive">
                            <span>Could not check existing budgets for this month.</span>
                            {onRetryBudgets ? (
                                <Button
                                    type="button"
                                    variant="link"
                                    disabled={isBudgetsFetching}
                                    onClick={onRetryBudgets}
                                >
                                    Retry
                                </Button>
                            ) : null}
                        </div>
                    ) : null}
                    {hasBudgetSectionsQueryError ? (
                        <div className="flex items-center justify-between gap-2 text-sm text-destructive">
                            <span>Could not load budget sections.</span>
                            {onRetryBudgetSections ? (
                                <Button
                                    type="button"
                                    variant="link"
                                    disabled={isBudgetSectionsFetching}
                                    onClick={onRetryBudgetSections}
                                >
                                    Retry
                                </Button>
                            ) : null}
                        </div>
                    ) : null}
                    <Button
                        type="submit"
                        className="w-full"
                        disabled={isBudgetQueryPending || hasBudgetQueryError}
                        isLoading={isDisabled}
                        loadingText="Saving..."
                    >
                        {submitLabel}
                    </Button>
                    {onArchive ? (
                        <div className="border-t border-border/60 pt-4">
                            <Button
                                type="button"
                                color="destructive"
                                variant="outlined"
                                className="w-full"
                                disabled={isDisabled}
                                isLoading={isArchivePending}
                                loadingText="Archiving..."
                                onClick={onArchive}
                            >
                                Archive budget
                            </Button>
                        </div>
                    ) : null}
                </DrawerFooter>
            </fieldset>
        </form>
    )
}

export default BudgetForm
