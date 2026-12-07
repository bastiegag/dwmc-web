import type { Budget } from '@/features/budgets/types/budget.types'
import type { BudgetSectionGroup } from '@/features/budgets/utils/group-budgets-by-section'
import { BudgetSectionCard } from './BudgetSectionCard'
import { BudgetRemainingSectionCard } from './BudgetRemainingSectionCard'

type BudgetListProps = {
    sections: BudgetSectionGroup[]
    view: 'plan' | 'remaining'
    onEdit: (budget: Budget) => void
    onSelectBudget?: (budget: Budget) => void
    onAddCategory: (sectionId: string) => void
}

export const BudgetList = ({
    sections,
    view,
    onEdit,
    onSelectBudget,
    onAddCategory,
}: BudgetListProps) => {
    return (
        <ul aria-label="Budget sections" className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {sections.map((section) => (
                <li key={section.sectionId} className="min-w-0">
                    {view === 'remaining' ? (
                        <BudgetRemainingSectionCard
                            section={section}
                            onSelectBudget={onSelectBudget ?? onEdit}
                            onAddCategory={onAddCategory}
                        />
                    ) : (
                        <BudgetSectionCard
                            section={section}
                            view={view}
                            onEdit={onEdit}
                            onAddCategory={onAddCategory}
                        />
                    )}
                </li>
            ))}
        </ul>
    )
}

export default BudgetList
