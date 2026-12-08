import { Pencil, Plus } from 'lucide-react'
import { Button, Card } from '@/components/ui'
import { formatCurrency } from '@/lib/format-currency'
import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'
import type { Budget } from '@/features/budgets/types/budget.types'
import { BudgetCategoryItem } from './BudgetCategoryItem'

type BudgetSectionCardProps = {
    section: BudgetSectionGroup
    view: 'plan' | 'remaining'
    onEdit: (budget: Budget) => void
    onAddCategory: (sectionId: string) => void
    onEditSection?: (sectionId: string) => void
}

export const BudgetSectionCard = ({
    section,
    view,
    onEdit,
    onAddCategory,
    onEditSection,
}: BudgetSectionCardProps) => {
    return (
        <Card className="min-w-0">
            <section aria-labelledby={`budget-section-${section.sectionId}`}>
                <header className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                        <span
                            className="mt-1.5 size-3 shrink-0 rounded-full bg-muted"
                            aria-hidden="true"
                        />
                        <div className="min-w-0">
                            <h2
                                id={`budget-section-${section.sectionId}`}
                                className="break-words text-base font-semibold leading-6"
                            >
                                {section.sectionName}
                            </h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {section.budgets.length}{' '}
                                {section.budgets.length === 1
                                    ? 'budgeted category'
                                    : 'budgeted categories'}
                            </p>
                        </div>
                    </div>
                    {onEditSection ? (
                        <Button
                            type="button"
                            variant="outlined"
                            icon
                            aria-label={`Edit ${section.sectionName} budget section`}
                            onClick={() => onEditSection(section.sectionId)}
                        >
                            <Pencil aria-hidden="true" />
                        </Button>
                    ) : null}
                    <div className="shrink-0 text-right">
                        <p className="text-xs text-muted-foreground">Total planned</p>
                        <p className="mt-1 break-all text-base font-semibold tabular-nums">
                            {formatCurrency(section.totalPlanned)}
                        </p>
                    </div>
                </header>

                {section.budgets.length > 0 ? (
                    <ul
                        aria-label={`${section.sectionName} budget categories`}
                        className="mt-3 divide-y divide-border/60"
                    >
                        {section.budgets.map((budget) => (
                            <BudgetCategoryItem
                                key={budget.id}
                                budget={budget}
                                view={view}
                                onEdit={onEdit}
                            />
                        ))}
                    </ul>
                ) : (
                    <p className="py-5 text-center text-sm text-muted-foreground">
                        No budgets in this section yet.
                    </p>
                )}

                <div className="mt-2 border-t border-border/60 pt-2">
                    <Button
                        type="button"
                        variant="link"
                        className="min-h-11 w-full justify-start"
                        aria-label={`Add category to ${section.sectionName} budget`}
                        onClick={() => onAddCategory(section.sectionId)}
                    >
                        <Plus aria-hidden="true" />
                        Add category
                    </Button>
                </div>
            </section>
        </Card>
    )
}
