import { useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { NumberInputField, SelectField } from '@/components/form'
import {
    Button,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/components/ui'
import type { Account } from '@/features/accounts'
import type { SectionWithCategories } from '@/features/categories/types'
import TransactionFilters from '@/features/transactions/components/TransactionFilters'
import type { TransactionFilterValues } from '@/features/transactions/types/transaction.types'
import { addMonths, formatMonthLabel, isValidMonth } from '@/shared/month'
import { normalizeTransactionFilterValues } from '@/features/transactions/utils/transaction-url-state'

const MONTHS = Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1).padStart(2, '0')
    const label = new Intl.DateTimeFormat('en-CA', { month: 'long', timeZone: 'UTC' }).format(
        new Date(Date.UTC(2020, index, 1)),
    )
    return { value: month, label }
})

const EMPTY_FILTERS: TransactionFilterValues = { search: '' }

type TransactionFilterDialogProps = {
    open: boolean
    month: string
    filters: TransactionFilterValues
    accounts: Account[]
    sections: SectionWithCategories[]
    optionsState?: ReactNode
    onOpenChange: (open: boolean) => void
    onApply: (month: string, filters: TransactionFilterValues) => void
}

export const TransactionFilterDialog = ({ open, ...dialogProps }: TransactionFilterDialogProps) => (
    <Dialog open={open} onOpenChange={dialogProps.onOpenChange}>
        {open ? (
            <TransactionFilterDialogContent
                key={JSON.stringify([dialogProps.month, dialogProps.filters])}
                {...dialogProps}
            />
        ) : null}
    </Dialog>
)

type TransactionFilterDialogContentProps = Omit<TransactionFilterDialogProps, 'open'>

const TransactionFilterDialogContent = ({
    month,
    filters,
    accounts,
    sections,
    optionsState,
    onOpenChange,
    onApply,
}: TransactionFilterDialogContentProps) => {
    const [activeTab, setActiveTab] = useState('month')
    const [draftMonth, setDraftMonth] = useState(month)
    const [draftFilters, setDraftFilters] = useState(filters)
    const [monthError, setMonthError] = useState<string | null>(null)

    const updateMonth = (nextMonth: string) => {
        setDraftMonth(nextMonth)
        setMonthError(null)
    }

    const handleApply = () => {
        if (!isValidMonth(draftMonth)) {
            setMonthError('Choose a valid month before applying.')
            setActiveTab('month')
            return
        }

        onApply(draftMonth, normalizeTransactionFilterValues(draftFilters))
        onOpenChange(false)
    }

    const handleMonthShift = (delta: number) => {
        if (isValidMonth(draftMonth)) updateMonth(addMonths(draftMonth, delta))
    }

    const monthLabel = isValidMonth(draftMonth)
        ? formatMonthLabel(draftMonth, 'en-CA')
        : 'Choose a valid month'
    const displayedMonth = isValidMonth(draftMonth) ? draftMonth : month

    return (
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0">
            <DialogHeader className="flex-row items-center justify-between gap-3 border-b border-border/60 px-4 py-4">
                <div className="min-w-0">
                    <DialogTitle>Month &amp; Filters</DialogTitle>
                    <DialogDescription className="sr-only">
                        Choose a transaction month and filters.
                    </DialogDescription>
                </div>
                <Button
                    type="button"
                    variant="link"
                    className="shrink-0 no-underline"
                    size="sm"
                    onClick={() => onOpenChange(false)}
                    aria-label="Close month and filters dialog"
                >
                    Close
                </Button>
            </DialogHeader>

            <Tabs
                value={activeTab}
                onValueChange={(value) => {
                    if (value) setActiveTab(value)
                }}
                className="flex min-h-0 flex-1 flex-col"
            >
                <div className="border-b border-border/60 px-4 pt-3">
                    <TabsList className="w-full">
                        <TabsTrigger value="month" className="flex-1">
                            Month
                        </TabsTrigger>
                        <TabsTrigger value="filters" className="flex-1">
                            Filters
                        </TabsTrigger>
                    </TabsList>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
                    <TabsContent value="month">
                        <div role="group" aria-label="Transaction month" className="space-y-4">
                            <div className="flex items-end gap-2">
                                <Button
                                    type="button"
                                    variant="link"
                                    icon
                                    aria-label="Previous month"
                                    onClick={() => handleMonthShift(-1)}
                                    disabled={!isValidMonth(draftMonth)}
                                >
                                    <ChevronLeft aria-hidden="true" />
                                </Button>
                                <SelectField
                                    id="transaction-month"
                                    label="Month"
                                    value={displayedMonth.slice(5, 7)}
                                    options={MONTHS}
                                    fieldClassName="min-w-0 flex-1"
                                    onValueChange={(value) => {
                                        if (typeof value !== 'string') return
                                        updateMonth(`${displayedMonth.slice(0, 4)}-${value}`)
                                    }}
                                />
                                <NumberInputField
                                    id="transaction-month-year"
                                    label="Year"
                                    min={1}
                                    max={9999}
                                    step={1}
                                    format={{ useGrouping: false }}
                                    value={Number(displayedMonth.slice(0, 4))}
                                    fieldClassName="min-w-0 flex-1"
                                    onValueChange={(year) => {
                                        if (
                                            year === null ||
                                            !Number.isInteger(year) ||
                                            year < 1 ||
                                            year > 9999
                                        )
                                            return
                                        updateMonth(
                                            `${String(year).padStart(4, '0')}-${displayedMonth.slice(5, 7)}`,
                                        )
                                    }}
                                />
                                <Button
                                    type="button"
                                    variant="link"
                                    icon
                                    aria-label="Next month"
                                    onClick={() => handleMonthShift(1)}
                                    disabled={!isValidMonth(draftMonth)}
                                >
                                    <ChevronRight aria-hidden="true" />
                                </Button>
                            </div>
                            <p aria-live="polite" className="text-sm text-muted-foreground">
                                {monthLabel}
                            </p>
                            {monthError ? (
                                <p role="alert" className="text-sm text-destructive">
                                    {monthError}
                                </p>
                            ) : null}
                        </div>
                    </TabsContent>

                    <TabsContent value="filters">
                        {optionsState}
                        <TransactionFilters
                            accounts={accounts}
                            sections={sections}
                            values={draftFilters}
                            onChange={setDraftFilters}
                        />
                    </TabsContent>
                </div>
            </Tabs>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                <Button
                    type="button"
                    variant="link"
                    className="no-underline"
                    onClick={() => setDraftFilters(EMPTY_FILTERS)}
                >
                    Reset
                </Button>
                <div className="flex items-center gap-2">
                    <Button type="button" variant="outlined" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button type="button" color="primary" onClick={handleApply}>
                        Apply
                    </Button>
                </div>
            </div>
        </DialogContent>
    )
}

export default TransactionFilterDialog
