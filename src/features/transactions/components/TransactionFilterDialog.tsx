import { useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DatePickerField, NumberInputField, SelectField } from '@/components/form'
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
import { formatLocalDate, parseDateOnly } from '@/shared/date'
import {
    formatPeriodLabel,
    getNextPeriod,
    getPeriodRange,
    getPreviousPeriod,
    isValidCustomRange,
    isValidPeriod,
} from '@/shared/period'
import type { Period, PeriodMode } from '@/shared/period'
import { normalizeTransactionFilterValues } from '@/features/transactions/utils/transaction-url-state'

const PERIOD_MODES: Array<{ value: PeriodMode; label: string }> = [
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'yearly', label: 'Yearly' },
    { value: 'custom', label: 'Custom' },
]

const MONTHS = Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1).padStart(2, '0')
    const label = new Intl.DateTimeFormat('en-CA', { month: 'long', timeZone: 'UTC' }).format(
        new Date(Date.UTC(2020, index, 1)),
    )
    return { value: month, label }
})

const EMPTY_FILTERS: TransactionFilterValues = { search: '' }

const getContextDate = (period: Period): string => {
    switch (period.mode) {
        case 'weekly':
            return period.anchorDate
        case 'monthly':
            return `${period.month}-01`
        case 'yearly':
            return `${String(period.year).padStart(4, '0')}-01-01`
        case 'custom':
            return period.startDate
    }
}

const periodForMode = (period: Period, mode: PeriodMode): Period => {
    if (mode === period.mode) return period

    if (mode === 'custom') {
        const range =
            period.mode === 'custom'
                ? isValidCustomRange(period.startDate, period.endDate)
                    ? period
                    : { startDate: period.startDate, endDate: period.startDate }
                : getPeriodRange(period)
        return { mode: 'custom', startDate: range.startDate, endDate: range.endDate }
    }

    const contextDate = getContextDate(period)
    if (mode === 'weekly') return { mode, anchorDate: contextDate }
    if (mode === 'monthly') return { mode, month: contextDate.slice(0, 7) }
    return { mode: 'yearly', year: Number(contextDate.slice(0, 4)) }
}

type TransactionFilterDialogProps = {
    open: boolean
    period: Period
    filters: TransactionFilterValues
    accounts: Account[]
    sections: SectionWithCategories[]
    optionsState?: ReactNode
    onOpenChange: (open: boolean) => void
    onApply: (period: Period, filters: TransactionFilterValues) => void
}

export const TransactionFilterDialog = ({ open, ...dialogProps }: TransactionFilterDialogProps) => (
    <Dialog open={open} onOpenChange={dialogProps.onOpenChange}>
        {open ? (
            <TransactionFilterDialogContent
                key={JSON.stringify([dialogProps.period, dialogProps.filters])}
                {...dialogProps}
            />
        ) : null}
    </Dialog>
)

type TransactionFilterDialogContentProps = Omit<TransactionFilterDialogProps, 'open'>

const TransactionFilterDialogContent = ({
    period,
    filters,
    accounts,
    sections,
    optionsState,
    onOpenChange,
    onApply,
}: TransactionFilterDialogContentProps) => {
    const [activeTab, setActiveTab] = useState('period')
    const [draftPeriod, setDraftPeriod] = useState(period)
    const [draftFilters, setDraftFilters] = useState(filters)
    const [periodError, setPeriodError] = useState<string | null>(null)

    const updatePeriod = (nextPeriod: Period) => {
        setDraftPeriod(nextPeriod)
        setPeriodError(null)
    }

    const handleApply = () => {
        if (
            draftPeriod.mode === 'custom' &&
            !isValidCustomRange(draftPeriod.startDate, draftPeriod.endDate)
        ) {
            setPeriodError('End date must be on or after start date.')
            setActiveTab('period')
            return
        }
        if (!isValidPeriod(draftPeriod)) {
            setPeriodError('Choose a valid period before applying.')
            setActiveTab('period')
            return
        }

        onApply(draftPeriod, normalizeTransactionFilterValues(draftFilters))
        onOpenChange(false)
    }

    const handlePeriodShift = (direction: 'previous' | 'next') => {
        const nextPeriod =
            direction === 'previous' ? getPreviousPeriod(draftPeriod) : getNextPeriod(draftPeriod)
        if (nextPeriod) updatePeriod(nextPeriod)
    }

    const periodLabel = isValidPeriod(draftPeriod)
        ? formatPeriodLabel(draftPeriod)
        : 'Choose a valid period'

    return (
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] max-w-2xl flex-col gap-0 overflow-hidden p-0">
            <DialogHeader className="flex-row items-center justify-between gap-3 border-b border-border/60 px-4 py-4">
                <div className="min-w-0">
                    <DialogTitle>Period &amp; Filters</DialogTitle>
                    <DialogDescription className="sr-only">
                        Choose a transaction period and filters.
                    </DialogDescription>
                </div>
                <Button
                    type="button"
                    variant="link"
                    className="shrink-0 no-underline"
                    size="sm"
                    onClick={() => onOpenChange(false)}
                    aria-label="Close period and filters dialog"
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
                        <TabsTrigger value="period" className="flex-1">
                            Period
                        </TabsTrigger>
                        <TabsTrigger value="filters" className="flex-1">
                            Filters
                        </TabsTrigger>
                    </TabsList>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
                    <TabsContent value="period">
                        <div
                            role="group"
                            aria-label="Period type"
                            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                        >
                            {PERIOD_MODES.map(({ value, label }) => (
                                <Button
                                    key={value}
                                    type="button"
                                    variant={draftPeriod.mode === value ? 'contained' : 'outlined'}
                                    color={draftPeriod.mode === value ? 'primary' : 'default'}
                                    aria-pressed={draftPeriod.mode === value}
                                    onClick={() => updatePeriod(periodForMode(draftPeriod, value))}
                                >
                                    {label}
                                </Button>
                            ))}
                        </div>

                        <div className="mt-4 space-y-4">
                            {draftPeriod.mode === 'weekly' ? (
                                <>
                                    <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 p-2">
                                        <Button
                                            type="button"
                                            variant="link"
                                            icon
                                            aria-label="Previous week"
                                            onClick={() => handlePeriodShift('previous')}
                                            disabled={!getPreviousPeriod(draftPeriod)}
                                        >
                                            <ChevronLeft aria-hidden="true" />
                                        </Button>
                                        <p className="min-w-0 flex-1 text-center font-medium">
                                            {periodLabel}
                                        </p>
                                        <Button
                                            type="button"
                                            variant="link"
                                            icon
                                            aria-label="Next week"
                                            onClick={() => handlePeriodShift('next')}
                                            disabled={!getNextPeriod(draftPeriod)}
                                        >
                                            <ChevronRight aria-hidden="true" />
                                        </Button>
                                    </div>
                                    <DatePickerField
                                        id="period-week-date"
                                        label="Choose a date in the week"
                                        date={parseDateOnly(draftPeriod.anchorDate)}
                                        onSelect={(date) => {
                                            if (date)
                                                updatePeriod({
                                                    mode: 'weekly',
                                                    anchorDate: formatLocalDate(date),
                                                })
                                        }}
                                    />
                                </>
                            ) : null}

                            {draftPeriod.mode === 'monthly' ? (
                                <div className="flex items-end gap-2">
                                    <Button
                                        type="button"
                                        variant="link"
                                        icon
                                        aria-label="Previous month"
                                        onClick={() => handlePeriodShift('previous')}
                                        disabled={!getPreviousPeriod(draftPeriod)}
                                    >
                                        <ChevronLeft aria-hidden="true" />
                                    </Button>
                                    <SelectField
                                        id="period-month"
                                        label="Month"
                                        value={draftPeriod.month.slice(5, 7)}
                                        options={MONTHS}
                                        fieldClassName="min-w-0 flex-1"
                                        onValueChange={(value) => {
                                            if (typeof value !== 'string') return
                                            updatePeriod({
                                                mode: 'monthly',
                                                month: `${draftPeriod.month.slice(0, 4)}-${value}`,
                                            })
                                        }}
                                    />
                                    <NumberInputField
                                        id="period-month-year"
                                        label="Year"
                                        min={1}
                                        max={9999}
                                        step={1}
                                        format={{ useGrouping: false }}
                                        value={Number(draftPeriod.month.slice(0, 4))}
                                        fieldClassName="min-w-0 flex-1"
                                        onValueChange={(year) => {
                                            if (
                                                year === null ||
                                                !Number.isInteger(year) ||
                                                year < 1 ||
                                                year > 9999
                                            )
                                                return
                                            updatePeriod({
                                                mode: 'monthly',
                                                month: `${String(year).padStart(4, '0')}-${draftPeriod.month.slice(5, 7)}`,
                                            })
                                        }}
                                    />
                                    <Button
                                        type="button"
                                        variant="link"
                                        icon
                                        aria-label="Next month"
                                        onClick={() => handlePeriodShift('next')}
                                        disabled={!getNextPeriod(draftPeriod)}
                                    >
                                        <ChevronRight aria-hidden="true" />
                                    </Button>
                                </div>
                            ) : null}

                            {draftPeriod.mode === 'yearly' ? (
                                <div className="mx-auto flex max-w-sm items-end gap-2">
                                    <Button
                                        type="button"
                                        variant="link"
                                        icon
                                        aria-label="Previous year"
                                        onClick={() => handlePeriodShift('previous')}
                                        disabled={!getPreviousPeriod(draftPeriod)}
                                    >
                                        <ChevronLeft aria-hidden="true" />
                                    </Button>
                                    <NumberInputField
                                        id="period-year"
                                        label="Year"
                                        min={1}
                                        max={9999}
                                        step={1}
                                        format={{ useGrouping: false }}
                                        value={draftPeriod.year}
                                        fieldClassName="min-w-0 flex-1"
                                        onValueChange={(year) => {
                                            if (
                                                year === null ||
                                                !Number.isInteger(year) ||
                                                year < 1 ||
                                                year > 9999
                                            )
                                                return
                                            updatePeriod({ mode: 'yearly', year })
                                        }}
                                    />
                                    <Button
                                        type="button"
                                        variant="link"
                                        icon
                                        aria-label="Next year"
                                        onClick={() => handlePeriodShift('next')}
                                        disabled={!getNextPeriod(draftPeriod)}
                                    >
                                        <ChevronRight aria-hidden="true" />
                                    </Button>
                                </div>
                            ) : null}

                            {draftPeriod.mode === 'custom' ? (
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <DatePickerField
                                        id="period-start-date"
                                        label="Start date"
                                        date={parseDateOnly(draftPeriod.startDate)}
                                        onSelect={(date) => {
                                            if (date)
                                                updatePeriod({
                                                    ...draftPeriod,
                                                    startDate: formatLocalDate(date),
                                                })
                                        }}
                                    />
                                    <DatePickerField
                                        id="period-end-date"
                                        label="End date"
                                        error={periodError ?? undefined}
                                        aria-describedby={
                                            periodError ? 'period-range-description' : undefined
                                        }
                                        date={parseDateOnly(draftPeriod.endDate)}
                                        onSelect={(date) => {
                                            if (date)
                                                updatePeriod({
                                                    ...draftPeriod,
                                                    endDate: formatLocalDate(date),
                                                })
                                        }}
                                    />
                                    <p
                                        aria-live="polite"
                                        className="text-sm text-muted-foreground sm:col-span-2"
                                    >
                                        {periodLabel}
                                    </p>
                                </div>
                            ) : null}

                            {periodError && draftPeriod.mode !== 'custom' ? (
                                <p role="alert" className="text-sm text-destructive">
                                    {periodError}
                                </p>
                            ) : null}
                            {periodError && draftPeriod.mode === 'custom' ? (
                                <span id="period-range-description" className="sr-only">
                                    {periodError}
                                </span>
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
