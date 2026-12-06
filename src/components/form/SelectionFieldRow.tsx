import { forwardRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SelectionFieldRowProps extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'aria-label' | 'children' | 'value'
> {
    label: string
    value: ReactNode
    ariaValueLabel?: string
    leading?: ReactNode
}

export const SelectionFieldRow = forwardRef<HTMLButtonElement, SelectionFieldRowProps>(
    ({ label, value, ariaValueLabel, leading, disabled, className, ...props }, ref) => (
        <button
            {...props}
            ref={ref}
            type="button"
            disabled={disabled}
            aria-label={`${label}: ${ariaValueLabel ?? (typeof value === 'string' ? value : '')}`}
            className={cn(
                'flex min-h-14 w-full min-w-0 items-center gap-3 border-b border-border/60 px-1 py-2',
                'text-left text-sm text-foreground transition-colors motion-reduce:transition-none',
                'hover:bg-accent/40 active:bg-accent/70 focus-visible:outline-none',
                'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                'disabled:cursor-not-allowed disabled:opacity-50',
                'data-[invalid=true]:border-destructive',
                className,
            )}
        >
            {leading ? (
                <span className="shrink-0" aria-hidden="true">
                    {leading}
                </span>
            ) : null}
            <span className="min-w-0 flex-1 truncate font-medium">{value}</span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
    ),
)

SelectionFieldRow.displayName = 'SelectionFieldRow'
