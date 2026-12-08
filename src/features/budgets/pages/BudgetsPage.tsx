import { useMemo, useState, useCallback } from 'react'
import { Alert, Button, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui'
import { QueryState } from '@/components/feedback'
import {
    useBudgets,
    useBudgetSections,
    useCreateBudget,
    useCreateBudgetSection,
    useDeleteBudget,
    useDeleteBudgetSection,
    useUpdateBudget,
    useUpdateBudgetSection,
} from '@/features/budgets/hooks'
import { useSections } from '@/features/categories'
import BudgetList from '@/features/budgets/components/BudgetList'
import BudgetDialog from '@/features/budgets/components/BudgetDialog'
import { BudgetSectionDialog } from '@/features/budgets/components/BudgetSectionDialog'
import { BudgetPlanningSummary } from '@/features/budgets/components/BudgetPlanningSummary'
import { BudgetRemainingSummary } from '@/features/budgets/components/BudgetRemainingSummary'
import { BudgetCategoryDetailsDialog } from '@/features/budgets/components/BudgetCategoryDetailsDialog'
import EmptyBudgetsState from '@/features/budgets/components/EmptyBudgetsState'
import type { Budget, BudgetSection } from '@/features/budgets/types/budget.types'
import type {
    BudgetFormInput,
    BudgetFormValues,
    BudgetSectionFormValues,
} from '@/features/budgets/schemas/budget.schema'
import { useSelectedMonth } from '@/shared/month'
import { usePrimaryAction } from '@/shared/primary-action'
import { PageHeader } from '@/components/layout'
import { getErrorMessage } from '@/shared/errors'
import { groupBudgetsBySection } from '@/features/budgets/utils/group-budgets-by-section'

type BudgetView = 'plan' | 'remaining'
type BudgetSectionRef = Pick<BudgetSection, 'id' | 'name' | 'month'>

export const BudgetsPage = () => {
    const { month } = useSelectedMonth()

    const [activeBudget, setActiveBudget] = useState<Budget | null>(null)
    const [detailsBudgetId, setDetailsBudgetId] = useState<string | null>(null)
    const [scopeSection, setScopeSection] = useState<BudgetSectionRef | null>(null)
    const [dialogMonth, setDialogMonth] = useState(month)
    const [activeView, setActiveView] = useState<BudgetView>('plan')
    const [isDialogOpen, setDialogOpen] = useState(false)
    const [formError, setFormError] = useState<string | null>(null)
    const [activeSection, setActiveSection] = useState<BudgetSectionRef | null>(null)
    const [sectionDialogMonth, setSectionDialogMonth] = useState(month)
    const [isSectionDialogOpen, setSectionDialogOpen] = useState(false)
    const [sectionFormError, setSectionFormError] = useState<string | null>(null)

    const budgetsQuery = useBudgets({ month, includeArchived: true })
    const budgetSectionsQuery = useBudgetSections(month)
    const categorySectionsQuery = useSections({ includeArchived: true })

    const createMutation = useCreateBudget()
    const updateMutation = useUpdateBudget()
    const deleteMutation = useDeleteBudget()
    const createSectionMutation = useCreateBudgetSection()
    const updateSectionMutation = useUpdateBudgetSection()
    const deleteSectionMutation = useDeleteBudgetSection()

    const dialogMonthQuery = useBudgets(
        { month: dialogMonth, includeArchived: true },
        isDialogOpen && dialogMonth !== month,
    )
    const dialogBudgetsQuery = dialogMonth === month ? budgetsQuery : dialogMonthQuery
    const dialogBudgetSectionsQuery = useBudgetSections(
        dialogMonth,
        isDialogOpen && dialogMonth !== month,
    )
    const dialogSectionsQuery =
        dialogMonth === month ? budgetSectionsQuery : dialogBudgetSectionsQuery

    const budgets = useMemo(() => budgetsQuery.data ?? [], [budgetsQuery.data])
    const activeBudgets = useMemo(() => budgets.filter((budget) => !budget.isArchived), [budgets])
    const budgetSections = useMemo(() => budgetSectionsQuery.data ?? [], [budgetSectionsQuery.data])
    const categorySections = useMemo(
        () => categorySectionsQuery.data ?? [],
        [categorySectionsQuery.data],
    )
    const groupedSections = useMemo(
        () => groupBudgetsBySection(activeBudgets, budgetSections),
        [activeBudgets, budgetSections],
    )
    const remainingSections = useMemo(
        () => groupedSections.filter((section) => section.budgets.length > 0),
        [groupedSections],
    )
    const detailsBudget = useMemo(
        () => activeBudgets.find((budget) => budget.id === detailsBudgetId) ?? null,
        [activeBudgets, detailsBudgetId],
    )
    const hasBudgetsData = budgetsQuery.data !== undefined
    const hasBudgetSectionsData = budgetSectionsQuery.data !== undefined
    const hasPlanData = hasBudgetsData && (hasBudgetSectionsData || activeBudgets.length > 0)
    const hasNoBudgets = hasBudgetsData && hasBudgetSectionsData && activeBudgets.length === 0

    const openCreate = useCallback((section: BudgetSectionRef) => {
        setDialogMonth(section.month)
        setActiveBudget(null)
        setDetailsBudgetId(null)
        setScopeSection(section)
        setFormError(null)
        setDialogOpen(true)
    }, [])

    const openAddSection = useCallback(() => {
        setSectionDialogMonth(month)
        setActiveSection(null)
        setSectionFormError(null)
        setSectionDialogOpen(true)
    }, [month])

    const openEditSection = useCallback(
        (sectionId: string) => {
            const group = groupedSections.find((section) => section.sectionId === sectionId)
            const persisted = budgetSections.find((section) => section.id === sectionId)
            const budgetMetadata = group?.budgets[0]?.budgetSection
            const sectionName = persisted?.name ?? group?.sectionName ?? budgetMetadata?.name
            if (!sectionName) return

            setSectionDialogMonth(month)
            setActiveSection({ id: sectionId, name: sectionName, month })
            setSectionFormError(null)
            setSectionDialogOpen(true)
        },
        [budgetSections, groupedSections, month],
    )

    usePrimaryAction(null)

    const openEdit = (budget: Budget) => {
        setDialogMonth(budget.month)
        setActiveBudget(budget)
        setDetailsBudgetId(null)
        setScopeSection(null)
        setFormError(null)
        setDialogOpen(true)
    }

    const openDetails = (budget: Budget) => {
        setDetailsBudgetId(budget.id)
        setActiveBudget(null)
        setScopeSection(null)
        setFormError(null)
    }

    const handleSubmit = async (values: BudgetFormValues) => {
        setFormError(null)
        try {
            if (activeBudget) {
                await updateMutation.mutateAsync({
                    id: activeBudget.id,
                    month: activeBudget.month,
                    input: {
                        categoryId: values.categoryId,
                        budgetSectionId: values.budgetSectionId,
                        amount: values.amount,
                    },
                })
            } else {
                await createMutation.mutateAsync(values)
            }
            setDialogOpen(false)
            setActiveBudget(null)
            setDetailsBudgetId(null)
            setScopeSection(null)
        } catch (err) {
            setFormError(getErrorMessage(err, 'Unable to save budget. Please try again.'))
        }
    }

    const handleArchive = async () => {
        if (!activeBudget) return
        await deleteMutation.mutateAsync({ id: activeBudget.id, month: activeBudget.month })
        setDialogOpen(false)
        setActiveBudget(null)
        setDetailsBudgetId(null)
        setScopeSection(null)
    }

    const handleSectionSubmit = async (values: BudgetSectionFormValues) => {
        setSectionFormError(null)
        try {
            if (activeSection) {
                await updateSectionMutation.mutateAsync({
                    id: activeSection.id,
                    month: sectionDialogMonth,
                    input: { name: values.name },
                })
            } else {
                await createSectionMutation.mutateAsync({
                    name: values.name,
                    month: sectionDialogMonth,
                })
            }
            setSectionDialogOpen(false)
            setActiveSection(null)
        } catch (err) {
            setSectionFormError(getErrorMessage(err, 'Unable to save budget section.'))
        }
    }

    const handleDeleteSection = async () => {
        if (!activeSection) return
        await deleteSectionMutation.mutateAsync({
            id: activeSection.id,
            month: sectionDialogMonth,
        })
        setSectionDialogOpen(false)
        setActiveSection(null)
    }

    const dialogInitialValues = useMemo<BudgetFormInput | undefined>(() => {
        if (!activeBudget) {
            return scopeSection
                ? {
                      categoryId: '',
                      budgetSectionId: scopeSection.id,
                      month: dialogMonth,
                      amount: '0',
                  }
                : undefined
        }
        return {
            categoryId: activeBudget.category.id,
            budgetSectionId: activeBudget.budgetSectionId,
            month: activeBudget.month,
            amount: String(activeBudget.amount),
        }
    }, [activeBudget, dialogMonth, scopeSection])

    const dialogBudgetSections = useMemo<BudgetSectionRef[]>(() => {
        const available = (dialogSectionsQuery.data ?? [])
            .filter((section) => section.month === dialogMonth)
            .map(({ id, name, month: sectionMonth }) => ({
                id,
                name,
                month: sectionMonth,
            }))
        const fallbackSections = [activeBudget?.budgetSection, scopeSection].filter(
            (section): section is BudgetSectionRef =>
                section !== null &&
                section !== undefined &&
                section.month === dialogMonth &&
                !available.some((candidate) => candidate.id === section.id),
        )
        return [...available, ...fallbackSections]
    }, [activeBudget, dialogMonth, dialogSectionsQuery.data, scopeSection])

    const dialogSectionName =
        dialogBudgetSections.find((section) => section.id === dialogInitialValues?.budgetSectionId)
            ?.name ?? activeBudget?.budgetSection.name
    const dialogCategorySections = categorySections.filter((section) => {
        if (activeBudget) {
            return !section.isArchived || section.id === activeBudget.category.sectionId
        }
        return !section.isArchived
    })
    const sectionInitialValues = useMemo(
        () => ({
            name: activeSection?.name ?? '',
            month: sectionDialogMonth,
        }),
        [activeSection, sectionDialogMonth],
    )
    const canDeleteSection =
        activeSection !== null &&
        groupedSections.find((section) => section.sectionId === activeSection.id)?.budgets
            .length === 0

    const handleDialogOpenChange = useCallback((open: boolean) => {
        if (!open) {
            setDialogOpen(false)
            setActiveBudget(null)
            setScopeSection(null)
            setFormError(null)
        }
    }, [])

    const handleSectionDialogOpenChange = useCallback((open: boolean) => {
        if (!open) {
            setSectionDialogOpen(false)
            setActiveSection(null)
            setSectionFormError(null)
        }
    }, [])

    return (
        <section className="space-y-6" aria-labelledby="budgets-heading">
            <PageHeader
                id="budgets-heading"
                title="Budgets"
                description="Plan monthly spending by category and section."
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
                    {hasPlanData ? <BudgetPlanningSummary sections={groupedSections} /> : null}
                    {hasPlanData && groupedSections.length > 0 ? (
                        <BudgetList
                            sections={groupedSections}
                            view="plan"
                            onEdit={openEdit}
                            onAddCategory={(sectionId) => {
                                const section = groupedSections.find(
                                    (item) => item.sectionId === sectionId,
                                )
                                if (section) {
                                    openCreate({
                                        id: section.sectionId,
                                        name: section.sectionName,
                                        month,
                                    })
                                }
                            }}
                            onEditSection={openEditSection}
                        />
                    ) : null}
                    {hasNoBudgets && groupedSections.length === 0 ? (
                        <EmptyBudgetsState month={month} />
                    ) : null}
                    {hasPlanData ? (
                        <div className="flex justify-center">
                            <Button onClick={openAddSection}>Add section</Button>
                        </div>
                    ) : null}
                </TabsContent>

                <TabsContent value="remaining" className="space-y-4">
                    {hasPlanData ? <BudgetRemainingSummary sections={groupedSections} /> : null}
                    {hasPlanData && remainingSections.length > 0 ? (
                        <BudgetList
                            sections={remainingSections}
                            view="remaining"
                            onSelectBudget={openDetails}
                        />
                    ) : null}
                    {hasNoBudgets ? <EmptyBudgetsState month={month} readOnly /> : null}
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

            <QueryState
                isLoading={
                    hasBudgetsData &&
                    activeBudgets.length === 0 &&
                    budgetSectionsQuery.isLoading &&
                    !hasBudgetSectionsData
                }
                isError={false}
                loadingLabel="Loading budget sections"
                errorTitle="Could not load budget sections"
                fallbackErrorMessage="Please refresh and try again."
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

            {budgetSectionsQuery.isError ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Could not load budget sections"
                    description="Existing budgets remain available using their saved section details."
                    action={{
                        label: 'Retry',
                        disabled: budgetSectionsQuery.isFetching,
                        onClick: () => void budgetSectionsQuery.refetch(),
                    }}
                    className="mb-0"
                />
            ) : null}

            {categorySectionsQuery.isError ? (
                <Alert
                    variant="warning"
                    role="status"
                    title="Could not load categories"
                    description="Existing budgets remain available, but category choices may be incomplete."
                    action={{
                        label: 'Retry',
                        disabled: categorySectionsQuery.isFetching,
                        onClick: () => void categorySectionsQuery.refetch(),
                    }}
                    className="mb-0"
                />
            ) : null}

            {detailsBudget ? (
                <BudgetCategoryDetailsDialog
                    budget={detailsBudget}
                    onOpenChange={(open) => {
                        if (!open) setDetailsBudgetId(null)
                    }}
                />
            ) : null}

            <BudgetDialog
                open={isDialogOpen}
                mode={activeBudget ? 'edit' : 'create'}
                sections={dialogCategorySections}
                budgetSections={dialogBudgetSections}
                budgetSectionLabel={dialogSectionName}
                categoryName={activeBudget?.category.name}
                initialValues={dialogInitialValues}
                defaultMonth={dialogMonth}
                existingBudgets={dialogBudgetsQuery.data}
                editingBudgetId={activeBudget?.id}
                isCategoriesLoading={categorySectionsQuery.isLoading}
                isBudgetsFetching={dialogBudgetsQuery.isFetching}
                isBudgetsError={dialogBudgetsQuery.isError}
                onRetryBudgets={() => void dialogBudgetsQuery.refetch()}
                hasBudgetSectionsData={dialogSectionsQuery.data !== undefined}
                isBudgetSectionsFetching={dialogSectionsQuery.isFetching}
                isBudgetSectionsError={dialogSectionsQuery.isError}
                onRetryBudgetSections={() => void dialogSectionsQuery.refetch()}
                isPending={createMutation.isPending || updateMutation.isPending}
                isArchivePending={deleteMutation.isPending}
                errorMessage={formError}
                onOpenChange={handleDialogOpenChange}
                onSubmit={handleSubmit}
                onArchive={activeBudget ? handleArchive : undefined}
            />

            <BudgetSectionDialog
                open={isSectionDialogOpen}
                mode={activeSection ? 'edit' : 'create'}
                initialValues={sectionInitialValues}
                canDelete={canDeleteSection}
                isPending={createSectionMutation.isPending || updateSectionMutation.isPending}
                isDeletePending={deleteSectionMutation.isPending}
                errorMessage={sectionFormError}
                onOpenChange={handleSectionDialogOpenChange}
                onSubmit={handleSectionSubmit}
                onDelete={activeSection ? handleDeleteSection : undefined}
            />
        </section>
    )
}

export default BudgetsPage
