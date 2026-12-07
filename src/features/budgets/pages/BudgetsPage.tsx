import { useMemo, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui'
import { QueryState } from '@/components/feedback'
import {
    useBudgets,
    useCreateBudget,
    useUpdateBudget,
    useDeleteBudget,
} from '@/features/budgets/hooks'
import { useSections } from '@/features/categories'
import BudgetList from '@/features/budgets/components/BudgetList'
import BudgetDialog from '@/features/budgets/components/BudgetDialog'
import { BudgetPlanningSummary } from '@/features/budgets/components/BudgetPlanningSummary'
import { BudgetRemainingSummary } from '@/features/budgets/components/BudgetRemainingSummary'
import { BudgetCategoryDetailsDrawer } from '@/features/budgets/components/BudgetCategoryDetailsDrawer'
import EmptyBudgetsState from '@/features/budgets/components/EmptyBudgetsState'
import type { Budget } from '@/features/budgets/types/budget.types'
import type { BudgetFormInput, BudgetFormValues } from '@/features/budgets/schemas/budget.schema'
import { useSelectedMonth } from '@/shared/month'
import { usePrimaryAction } from '@/shared/primary-action'
import { PageHeader } from '@/components/layout'
import { getErrorMessage } from '@/shared/errors'
import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

type BudgetView = 'plan' | 'remaining'

export const BudgetsPage = () => {
    const { month } = useSelectedMonth()
    const navigate = useNavigate()

    const [activeBudget, setActiveBudget] = useState<Budget | null>(null)
    const [detailsBudgetId, setDetailsBudgetId] = useState<string | null>(null)
    const [scopeSectionId, setScopeSectionId] = useState<string | null>(null)
    const [dialogMonth, setDialogMonth] = useState(month)
    const [activeView, setActiveView] = useState<BudgetView>('plan')
    const budgetsQuery = useBudgets({ month })
    const sectionsQuery = useSections({ includeArchived: true })

    const createMutation = useCreateBudget()
    const updateMutation = useUpdateBudget()
    const deleteMutation = useDeleteBudget()

    const [isDialogOpen, setDialogOpen] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)
    const dialogMonthQuery = useBudgets(
        { month: dialogMonth },
        isDialogOpen && dialogMonth !== month,
    )
    const dialogBudgetsQuery = dialogMonth === month ? budgetsQuery : dialogMonthQuery

    const openCreate = useCallback(
        (sectionId: string | null = null) => {
            setDialogMonth(month)
            setActiveBudget(null)
            setDetailsBudgetId(null)
            setScopeSectionId(sectionId)
            setFormError(null)
            setDialogOpen(true)
        },
        [month],
    )

    usePrimaryAction({
        label: 'Add budget',
        onClick: () => openCreate(),
    })

    const budgets = useMemo(() => budgetsQuery.data ?? [], [budgetsQuery.data])
    const sections = useMemo(() => sectionsQuery.data ?? [], [sectionsQuery.data])
    const detailsBudget = useMemo(
        () => budgets.find((budget) => budget.id === detailsBudgetId) ?? null,
        [budgets, detailsBudgetId],
    )
    const groupedSections = useMemo(
        () => groupBudgetsBySection(budgets, sections),
        [budgets, sections],
    )
    const hasBudgetsData = budgetsQuery.data !== undefined

    const openEdit = (budget: Budget) => {
        setDialogMonth(budget.month)
        setActiveBudget(budget)
        setDetailsBudgetId(null)
        setScopeSectionId(null)
        setFormError(null)
        setDialogOpen(true)
    }

    const openDetails = (budget: Budget) => {
        setDetailsBudgetId(budget.id)
        setActiveBudget(null)
        setScopeSectionId(null)
        setFormError(null)
    }

    const openEditFromDetails = (budget: Budget) => {
        setDialogMonth(budget.month)
        setActiveBudget(budget)
        setScopeSectionId(null)
        setFormError(null)
        setDialogOpen(true)
    }

    const viewTransactions = (budget: Budget) => {
        const search = new URLSearchParams({
            month: budget.month,
            categoryId: budget.category.id,
        })
        setDetailsBudgetId(null)
        navigate({ pathname: '/transactions/list', search: `?${search.toString()}` })
    }

    const handleSubmit = async (values: BudgetFormValues) => {
        setFormError(null)
        try {
            if (activeBudget) {
                await updateMutation.mutateAsync({
                    id: activeBudget.id,
                    input: { categoryId: values.categoryId, amount: values.amount },
                })
            } else {
                await createMutation.mutateAsync(values)
            }
            setDialogOpen(false)
            setActiveBudget(null)
            setDetailsBudgetId(null)
            setScopeSectionId(null)
        } catch (err) {
            setFormError(getErrorMessage(err, 'Unable to save budget. Please try again.'))
        }
    }

    const handleArchive = async () => {
        if (!activeBudget) return
        await deleteMutation.mutateAsync(activeBudget.id)
        setDialogOpen(false)
        setActiveBudget(null)
        setDetailsBudgetId(null)
        setScopeSectionId(null)
    }

    const dialogSections = useMemo(
        () =>
            sections.filter((section) => {
                if (scopeSectionId) return section.id === scopeSectionId && !section.isArchived
                if (activeBudget) {
                    return !section.isArchived || section.id === activeBudget.category.sectionId
                }
                return !section.isArchived
            }),
        [activeBudget, scopeSectionId, sections],
    )

    const dialogInitialValues = useMemo<BudgetFormInput | undefined>(() => {
        if (!activeBudget) return undefined
        return {
            categoryId: activeBudget.category.id,
            month: activeBudget.month,
            amount: String(activeBudget.amount),
        }
    }, [activeBudget])

    const handleDialogOpenChange = useCallback((open: boolean) => {
        if (!open) {
            setDialogOpen(false)
            setActiveBudget(null)
            setScopeSectionId(null)
            setFormError(null)
        }
    }, [])

    const isBudgetedListEmpty =
        hasBudgetsData &&
        sectionsQuery.data !== undefined &&
        budgets.length === 0 &&
        groupedSections.length === 0

    return (
        <section className="space-y-6" aria-labelledby="budgets-heading">
            <PageHeader
                id="budgets-heading"
                title="Budgets"
                description="Plan monthly spending by category and section."
                actions={
                    <Button className="hidden lg:inline-flex" onClick={() => openCreate()}>
                        Add budget
                    </Button>
                }
            />

            <Tabs value={activeView} onValueChange={(value) => setActiveView(value as BudgetView)}>
                <TabsList aria-label="Budget views" className="text-foreground">
                    <TabsTrigger value="plan" className="text-foreground">
                        Plan
                    </TabsTrigger>
                    <TabsTrigger value="remaining" className="text-foreground">
                        Remaining
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="plan" className="space-y-4">
                    {hasBudgetsData ? <BudgetPlanningSummary sections={groupedSections} /> : null}
                    {hasBudgetsData && groupedSections.length > 0 ? (
                        <BudgetList
                            sections={groupedSections}
                            view="plan"
                            onEdit={openEdit}
                            onAddCategory={(sectionId) => openCreate(sectionId)}
                        />
                    ) : null}
                    {isBudgetedListEmpty ? <EmptyBudgetsState month={month} /> : null}
                </TabsContent>

                <TabsContent value="remaining" className="space-y-4">
                    {hasBudgetsData ? <BudgetRemainingSummary sections={groupedSections} /> : null}
                    {hasBudgetsData && groupedSections.length > 0 ? (
                        <BudgetList
                            sections={groupedSections}
                            view="remaining"
                            onEdit={openEdit}
                            onSelectBudget={openDetails}
                            onAddCategory={(sectionId) => openCreate(sectionId)}
                        />
                    ) : null}
                    {isBudgetedListEmpty ? <EmptyBudgetsState month={month} /> : null}
                </TabsContent>
            </Tabs>

            <QueryState
                isLoading={budgetsQuery.isLoading && !hasBudgetsData}
                isError={budgetsQuery.isError && !hasBudgetsData}
                loadingLabel="Loading budgets"
                errorTitle="Could not load budgets"
                errorMessage={getErrorMessage(budgetsQuery.error, '')}
                fallbackErrorMessage="Please refresh and try again."
                onRetry={() => void budgetsQuery.refetch()}
            />

            {budgetsQuery.isError && hasBudgetsData ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Budget list refresh failed"
                    description={
                        getErrorMessage(budgetsQuery.error, '') || 'Please try again in a moment.'
                    }
                    action={{
                        label: 'Retry',
                        disabled: budgetsQuery.isFetching,
                        onClick: () => void budgetsQuery.refetch(),
                    }}
                    className="mb-0"
                />
            ) : null}

            {sectionsQuery.isError && !sectionsQuery.data ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Could not load sections"
                    description="Existing budgets remain available, but category choices may be incomplete."
                    action={{
                        label: 'Retry',
                        disabled: sectionsQuery.isFetching,
                        onClick: () => void sectionsQuery.refetch(),
                    }}
                    className="mb-0"
                />
            ) : null}

            {detailsBudget ? (
                <BudgetCategoryDetailsDrawer
                    budget={detailsBudget}
                    onOpenChange={(open) => {
                        if (!open) setDetailsBudgetId(null)
                    }}
                    onEdit={openEditFromDetails}
                    onViewTransactions={viewTransactions}
                >
                    <BudgetDialog
                        open={isDialogOpen}
                        mode="edit"
                        sections={dialogSections}
                        categoryName={activeBudget?.category.name}
                        initialValues={dialogInitialValues}
                        defaultMonth={dialogMonth}
                        existingBudgets={dialogBudgetsQuery.data}
                        editingBudgetId={activeBudget?.id}
                        isCategoriesLoading={sectionsQuery.isLoading}
                        isBudgetsFetching={dialogBudgetsQuery.isFetching}
                        isBudgetsError={dialogBudgetsQuery.isError}
                        onRetryBudgets={() => void dialogBudgetsQuery.refetch()}
                        isPending={createMutation.isPending || updateMutation.isPending}
                        isArchivePending={deleteMutation.isPending}
                        errorMessage={formError}
                        onOpenChange={handleDialogOpenChange}
                        onSubmit={handleSubmit}
                        onArchive={activeBudget ? handleArchive : undefined}
                    />
                </BudgetCategoryDetailsDrawer>
            ) : (
                <BudgetDialog
                    open={isDialogOpen}
                    mode={activeBudget ? 'edit' : 'create'}
                    sections={dialogSections}
                    categoryName={activeBudget?.category.name}
                    initialValues={dialogInitialValues}
                    defaultMonth={dialogMonth}
                    existingBudgets={dialogBudgetsQuery.data}
                    editingBudgetId={activeBudget?.id}
                    isCategoriesLoading={sectionsQuery.isLoading}
                    isBudgetsFetching={dialogBudgetsQuery.isFetching}
                    isBudgetsError={dialogBudgetsQuery.isError}
                    onRetryBudgets={() => void dialogBudgetsQuery.refetch()}
                    isPending={createMutation.isPending || updateMutation.isPending}
                    isArchivePending={deleteMutation.isPending}
                    errorMessage={formError}
                    onOpenChange={handleDialogOpenChange}
                    onSubmit={handleSubmit}
                    onArchive={activeBudget ? handleArchive : undefined}
                />
            )}
        </section>
    )
}

export default BudgetsPage
