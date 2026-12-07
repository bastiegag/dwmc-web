import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { CategorySelectionField, CurrencyInput } from '@/components/form'
import { FormError } from '@/components/form/FormError'
import { TextField } from '@/components/form/TextField'
import { Button, DrawerBody, DrawerFooter } from '@/components/ui'
import { MAX_MONEY_AMOUNT } from '@/shared/money'
import { useBudgets } from '@/features/budgets/hooks'
import {
    budgetFormSchema,
    type BudgetFormInput,
    type BudgetFormValues,
} from '@/features/budgets/schemas/budget.schema'
import type { SectionWithCategories } from '@/features/categories/types'

type Props = {
    sections: SectionWithCategories[]
    initialValues?: BudgetFormInput
    submitLabel: string
    isPending?: boolean
    isArchivePending?: boolean
    isCategoriesLoading?: boolean
    isOpen?: boolean
    errorMessage?: string | null
    onArchive?: () => void
    onSubmit: (values: BudgetFormValues) => Promise<void> | void
}

const defaultValues: BudgetFormInput = { categoryId: '', month: '', amount: '0' }

export const BudgetForm = ({
    sections,
    initialValues,
    submitLabel,
    isPending = false,
    isArchivePending = false,
    isCategoriesLoading = false,
    isOpen = true,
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
        defaultValues: initialValues ?? defaultValues,
    })

    useEffect(() => {
        reset(initialValues ?? defaultValues)
    }, [initialValues, reset])

    const selectedMonth = useWatch({ control, name: 'month' })
    const selectedCategoryId = useWatch({ control, name: 'categoryId' })
    const hasValidMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(selectedMonth)
    const monthBudgetsQuery = useBudgets(
        { month: hasValidMonth ? selectedMonth : undefined },
        isOpen && hasValidMonth,
    )
    const budgetedCategoryIds = new Set(
        monthBudgetsQuery.data?.map((budget) => budget.category.id) ?? [],
    )
    const selectableSections = sections
        .map((section) => ({
            ...section,
            categories: section.categories.filter(
                (category) =>
                    category.id === initialValues?.categoryId ||
                    (!category.isArchived && !budgetedCategoryIds.has(category.id)),
            ),
        }))
        .filter((section) => section.categories.length > 0)
    const selectableCategories = selectableSections.flatMap((section) => section.categories)
    const isSelectedCategoryAvailable = selectableCategories.some(
        (category) => category.id === selectedCategoryId,
    )
    const isDisabled = isPending || isSubmitting || isArchivePending
    const hasBudgetQueryError = isOpen && hasValidMonth && monthBudgetsQuery.isError
    const isBudgetQueryPending = isOpen && hasValidMonth && monthBudgetsQuery.isFetching
    const isCategoryDisabled =
        isDisabled ||
        isCategoriesLoading ||
        isBudgetQueryPending ||
        hasBudgetQueryError ||
        selectableCategories.length === 0
    const categoryDescription = isCategoriesLoading
        ? 'Loading categories...'
        : isBudgetQueryPending
          ? 'Checking existing budgets...'
          : hasBudgetQueryError
            ? 'Could not check existing budgets for this month.'
            : selectableCategories.length === 0
              ? 'No available categories for this month. Add a category in Categories or choose another section.'
              : undefined

    useEffect(() => {
        if (
            hasValidMonth &&
            !isBudgetQueryPending &&
            !hasBudgetQueryError &&
            selectedCategoryId &&
            selectedCategoryId !== initialValues?.categoryId &&
            !isSelectedCategoryAvailable
        ) {
            setValue('categoryId', '')
        }
    }, [
        hasBudgetQueryError,
        hasValidMonth,
        initialValues?.categoryId,
        isBudgetQueryPending,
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

                        <Controller
                            name="month"
                            control={control}
                            render={({ field, fieldState }) => (
                                <TextField
                                    id="budget-month"
                                    label="Month"
                                    type="month"
                                    required
                                    {...field}
                                    error={fieldState.error?.message}
                                />
                            )}
                        />
                    </div>
                </DrawerBody>
                <DrawerFooter className="mt-0">
                    <FormError message={errorMessage} />
                    {hasBudgetQueryError ? (
                        <div className="flex items-center justify-between gap-2 text-sm text-destructive">
                            <span>Could not check existing budgets for this month.</span>
                            <Button
                                type="button"
                                variant="link"
                                disabled={monthBudgetsQuery.isFetching}
                                onClick={() => void monthBudgetsQuery.refetch()}
                            >
                                Retry
                            </Button>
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
