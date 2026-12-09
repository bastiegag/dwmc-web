import { ChevronRight, LockKeyhole, Tag } from 'lucide-react'

import type { Category } from '@/features/categories/types'

import { getFinanceIconOption } from '@/shared/finance-icons'
import {
    getSemanticColorClassName,
    isSemanticColor,
    type SemanticColor,
} from '@/shared/semantic-colors'

type CategoryItemProps = {
    category: Category
    sectionColor: SemanticColor
    onEdit: (category: Category) => void
}

export const CategoryItem = ({ category, sectionColor, onEdit }: CategoryItemProps) => {
    const Icon = getFinanceIconOption(category.icon)?.Component ?? Tag
    const colorClassName = isSemanticColor(sectionColor)
        ? getSemanticColorClassName(sectionColor)
        : undefined

    const content = (
        <>
            <span
                className={`grid size-9 shrink-0 place-items-center rounded-full ${colorClassName ?? 'bg-muted text-foreground'}`}
                style={
                    isSemanticColor(sectionColor)
                        ? { color: `var(--${sectionColor}-foreground)` }
                        : undefined
                }
                aria-hidden="true"
            >
                <Icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1 break-words text-sm font-medium">{category.name}</span>
            {category.isSystem ? (
                <span className="text-muted-foreground" aria-hidden="true">
                    <LockKeyhole className="size-4" />
                </span>
            ) : (
                <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                />
            )}
            {category.isSystem ? (
                <span className="sr-only">{category.name} is a protected category.</span>
            ) : null}
        </>
    )

    return (
        <li className="flex min-w-0 items-center gap-1 py-1">
            {category.isSystem ? (
                <div className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-2 text-left">
                    {content}
                </div>
            ) : (
                <button
                    type="button"
                    className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent/70 active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                    onClick={() => onEdit(category)}
                    aria-label={`Edit category ${category.name}`}
                >
                    {content}
                </button>
            )}
        </li>
    )
}
