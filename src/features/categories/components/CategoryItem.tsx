import { useState } from 'react'
import { Archive, ChevronRight, MoreVertical, Pencil, Tag } from 'lucide-react'
import type { Category } from '@/features/categories/types'
import {
    Badge,
    ConfirmDialog,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui'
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
    onArchive: (category: Category) => Promise<void> | void
}

export const CategoryItem = ({ category, sectionColor, onEdit, onArchive }: CategoryItemProps) => {
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)
    const Icon = getFinanceIconOption(category.icon)?.Component ?? Tag
    const colorClassName = isSemanticColor(sectionColor)
        ? getSemanticColorClassName(sectionColor)
        : undefined

    return (
        <li className="flex min-w-0 items-center gap-1 py-1">
            <button
                type="button"
                className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-accent/70 active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                onClick={() => onEdit(category)}
                aria-label={`Edit category ${category.name}${category.isArchived ? ' (archived)' : ''}`}
            >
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
                <span className="min-w-0 flex-1 break-words text-sm font-medium">
                    {category.name}
                </span>
                {category.isArchived ? <Badge variant="secondary">Archived</Badge> : null}
                <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                />
            </button>

            <DropdownMenu>
                <DropdownMenuTrigger
                    aria-label={`More actions for category ${category.name}`}
                    className="inline-flex size-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent active:bg-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                >
                    <MoreVertical aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent positionerProps={{ align: 'end' }}>
                    <DropdownMenuItem onClick={() => onEdit(category)}>
                        <Pencil aria-hidden="true" />
                        Edit category
                    </DropdownMenuItem>
                    {!category.isArchived ? (
                        <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                onClick={() => setIsConfirmOpen(true)}
                                className="text-destructive focus:text-destructive"
                            >
                                <Archive aria-hidden="true" />
                                Archive category
                            </DropdownMenuItem>
                        </>
                    ) : null}
                </DropdownMenuContent>
            </DropdownMenu>

            <ConfirmDialog
                open={isConfirmOpen}
                onOpenChange={setIsConfirmOpen}
                title="Archive category?"
                description={
                    <>
                        This will archive <strong>{category.name}</strong>. Existing transactions
                        and budgets will remain associated with it.
                    </>
                }
                confirmLabel="Archive"
                pendingLabel="Archiving..."
                errorFallback="Unable to archive category. Please try again."
                variant="destructive"
                onConfirm={() => onArchive(category)}
            />
        </li>
    )
}
