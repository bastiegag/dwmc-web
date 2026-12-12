import { Wallet } from 'lucide-react'

import { getFinanceIconOption } from '@/shared/finance-icons'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'

export type FinanceSelectionBadgeProps = {
    icon?: unknown
    color?: unknown
    size?: 'selected' | 'option' | 'progress'
}

export const FinanceSelectionBadge = ({
    icon,
    color,
    size = 'option',
}: FinanceSelectionBadgeProps) => {
    const Icon =
        typeof icon === 'string' ? (getFinanceIconOption(icon)?.Component ?? Wallet) : Wallet
    const validColor = isSemanticColor(color) ? color : undefined

    return (
        <span
            className={`grid shrink-0 place-items-center rounded-full ${
                size === 'selected'
                    ? 'size-9'
                    : size === 'progress'
                      ? 'size-11 sm:size-12'
                      : 'size-7'
            } ${
                validColor
                    ? getSemanticColorClassName(validColor)
                    : 'bg-muted text-muted-foreground'
            }`}
            style={validColor ? { color: `var(--${validColor}-foreground)` } : undefined}
            aria-hidden="true"
        >
            <Icon className={size === 'progress' ? 'size-5' : 'size-4'} />
        </span>
    )
}
