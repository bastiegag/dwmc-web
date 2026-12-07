import { Plus } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { formatCurrency } from '@/lib/format-currency'
import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'
import type { Budget } from '@/features/budgets/types/budget.types'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'
import { BudgetCategoryItem } from './BudgetCategoryItem'

type BudgetSectionCardProps = {
    section: BudgetSectionGroup
    view: 'plan' | 'remaining'
    onEdit: (budget: Budget) => void
    onAddCategory: (sectionId: string) => void
}

export const BudgetSectionCard = ({
    section,
    view,
    onEdit,
    onAddCategory,
}: BudgetSectionCardProps) => {
    const colorClassName = isSemanticColor(section.sectionColor)
        ? getSemanticColorClassName(section.sectionColor)
        : undefined

    return (
        <Card className="min-w-0">
            <section aria-labelledby={`budget-section-${section.sectionId}`}>
                <header className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                        <span
                            className={`mt-1.5 size-3 shrink-0 rounded-full ${colorClassName ?? 'bg-muted'}`}
                            aria-hidden="true"
                        />
                        <div className="min-w-0">
                            <h2
                                id={`budget-section-${section.sectionId}`}
                                className="break-words text-base font-semibold leading-6"
                            >
                                {section.sectionName}
                                {section.isArchived ? (
                                    <Badge variant="secondary" className="ml-2 align-middle">
                                        Archived
                                    </Badge>
                                ) : null}
                            </h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {section.budgets.length}{' '}
                                {section.budgets.length === 1
                                    ? 'budgeted category'
                                    : 'budgeted categories'}
                            </p>
                        </div>
                    </div>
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

                {!section.isArchived ? (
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
                ) : null}
            </section>
        </Card>
    )
}
