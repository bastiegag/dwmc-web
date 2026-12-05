import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui'

export type PeriodNavigatorProps = {
    label: string
    subtitle?: string
    isSubtitleLoading?: boolean
    onPrevious?: () => void
    onNext?: () => void
    onPeriodClick?: () => void
    previousDisabled?: boolean
    nextDisabled?: boolean
}

export const PeriodNavigator = ({
    label,
    subtitle,
    isSubtitleLoading = false,
    onPrevious,
    onNext,
    onPeriodClick,
    previousDisabled = false,
    nextDisabled = false,
}: PeriodNavigatorProps) => {
    const subtitleContent = isSubtitleLoading ? (
        <span role="status">Loading…</span>
    ) : subtitle ? (
        <span role="status">{subtitle}</span>
    ) : null

    return (
        <div className="flex w-full items-center justify-between gap-2 rounded-full bg-card p-1 shadow-lg">
            <Button
                variant="link"
                className="size-10 rounded-full p-0 no-underline hover:bg-foreground/5 active:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                icon
                aria-label="Go to previous period"
                disabled={previousDisabled || !onPrevious}
                onClick={onPrevious}
            >
                <ChevronLeft aria-hidden="true" />
            </Button>

            <div className="min-w-0 flex-1 text-center">
                {onPeriodClick ? (
                    <div className="flex min-h-10 flex-col items-center justify-center">
                        <Button
                            variant="link"
                            className="h-auto max-w-full rounded-full px-2 py-1 text-foreground no-underline hover:bg-foreground/5 active:bg-foreground/10 whitespace-normal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                            aria-label={`Choose period: ${label}`}
                            onClick={onPeriodClick}
                        >
                            <span className="block max-w-full truncate text-sm font-medium leading-5 sm:text-base">
                                {label}
                            </span>
                        </Button>
                        <span
                            className="flex min-h-4 max-w-full justify-center truncate text-xs leading-4 text-muted-foreground"
                            aria-live="polite"
                        >
                            {subtitleContent}
                        </span>
                    </div>
                ) : (
                    <div className="flex min-h-10 min-w-0 flex-col justify-center">
                        <span
                            className="block max-w-full truncate text-sm font-medium leading-5 sm:text-base"
                            role="status"
                            aria-live="polite"
                        >
                            {label}
                        </span>
                        <span
                            className="flex min-h-4 max-w-full justify-center truncate text-xs leading-4 text-muted-foreground"
                            aria-live="polite"
                        >
                            {subtitleContent}
                        </span>
                    </div>
                )}
            </div>

            <Button
                variant="link"
                className="size-10 rounded-full p-0 no-underline hover:bg-foreground/5 active:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                icon
                aria-label="Go to next period"
                disabled={nextDisabled || !onNext}
                onClick={onNext}
            >
                <ChevronRight aria-hidden="true" />
            </Button>
        </div>
    )
}
