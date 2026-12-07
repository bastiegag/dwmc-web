import type { ReactNode } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import {
    Button,
    Drawer,
    DrawerBody,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHandle,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui'
import type { Budget } from '@/features/budgets/types/budget.types'
import { formatCurrency } from '@/lib/format-currency'

type BudgetCategoryDetailsDrawerProps = {
    budget: Budget
    onOpenChange: (open: boolean) => void
    onEdit: (budget: Budget) => void
    onViewTransactions: (budget: Budget) => void
    children?: ReactNode
}

const percentFormatter = new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 })

export const BudgetCategoryDetailsDrawer = ({
    budget,
    onOpenChange,
    onEdit,
    onViewTransactions,
    children,
}: BudgetCategoryDetailsDrawerProps) => {
    const isOverBudget = budget.isOverBudget || budget.remaining < 0
    const hasUsagePercent = budget.amount > 0 && Number.isFinite(budget.progress)
    const usageDescription = hasUsagePercent
        ? `${percentFormatter.format(Math.max(0, budget.progress))}% used`
        : 'Percentage unavailable because no positive budget limit is set.'

    return (
        <Drawer open onOpenChange={onOpenChange}>
            <DrawerContent className="lg:max-w-md">
                <DrawerHandle />
                <DrawerHeader className="flex-row items-start justify-between gap-3">
                    <div className="min-w-0">
                        <DrawerTitle>{budget.category.name} budget details</DrawerTitle>
                        <DrawerDescription>
                            {budget.category.section.name} · {budget.month}
                        </DrawerDescription>
                    </div>
                    <DrawerClose
                        render={
                            <Button
                                type="button"
                                variant="outlined"
                                icon
                                aria-label="Close budget details"
                            />
                        }
                    >
                        <X aria-hidden="true" />
                    </DrawerClose>
                </DrawerHeader>

                <DrawerBody className="space-y-5 py-4">
                    <dl className="grid grid-cols-2 gap-4">
                        <div className="min-w-0">
                            <dt className="text-sm text-muted-foreground">Planned</dt>
                            <dd className="mt-1 break-all font-semibold tabular-nums">
                                {formatCurrency(budget.amount)}
                            </dd>
                        </div>
                        <div className="min-w-0 text-right">
                            <dt className="text-sm text-muted-foreground">Spent</dt>
                            <dd className="mt-1 break-all font-semibold tabular-nums">
                                {formatCurrency(budget.spent)}
                            </dd>
                        </div>
                        <div className="min-w-0">
                            <dt className="text-sm text-muted-foreground">Remaining</dt>
                            <dd
                                className={`mt-1 break-all font-semibold tabular-nums ${isOverBudget ? 'text-destructive-border' : ''}`}
                            >
                                {formatCurrency(budget.remaining)}
                            </dd>
                        </div>
                        <div className="min-w-0 text-right">
                            <dt className="text-sm text-muted-foreground">Budget usage</dt>
                            <dd className="mt-1 break-words font-semibold tabular-nums">
                                {usageDescription}
                            </dd>
                        </div>
                        <div className="col-span-2 min-w-0">
                            <dt className="text-sm text-muted-foreground">Transactions</dt>
                            <dd className="mt-1 font-semibold">
                                {budget.transactionCount}{' '}
                                {budget.transactionCount === 1 ? 'transaction' : 'transactions'}
                            </dd>
                        </div>
                    </dl>

                    {isOverBudget ? (
                        <p
                            role="status"
                            className="flex items-start gap-2 text-sm font-medium text-destructive-border"
                        >
                            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                            Over budget by {formatCurrency(Math.abs(budget.remaining))}.
                        </p>
                    ) : null}
                </DrawerBody>

                <DrawerFooter className="mt-0 sm:flex-col-reverse">
                    <Button
                        type="button"
                        variant="outlined"
                        onClick={() => onViewTransactions(budget)}
                    >
                        View transactions
                    </Button>
                    <Button type="button" onClick={() => onEdit(budget)}>
                        Edit budget
                    </Button>
                </DrawerFooter>
                {children}
            </DrawerContent>
        </Drawer>
    )
}
