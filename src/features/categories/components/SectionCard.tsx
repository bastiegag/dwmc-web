import { useState } from 'react'
import { Archive, MoreVertical, Pencil } from 'lucide-react'
import type { SectionWithCategories } from '@/features/categories/types'
import {
    Badge,
    Card,
    ConfirmDialog,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui'
import { CategoryList } from './CategoryList'
import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'

type SectionCardProps = {
    section: SectionWithCategories
    onEditSection: (section: SectionWithCategories) => void
    onArchiveSection: (section: SectionWithCategories) => Promise<void> | void
    onEditCategory: (category: SectionWithCategories['categories'][number]) => void
    onArchiveCategory: (
        category: SectionWithCategories['categories'][number],
    ) => Promise<void> | void
}

export const SectionCard = ({
    section,
    onEditSection,
    onArchiveSection,
    onEditCategory,
    onArchiveCategory,
}: SectionCardProps) => {
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)
    const colorClassName = isSemanticColor(section.color)
        ? getSemanticColorClassName(section.color)
        : undefined

    return (
        <Card className="min-w-0 border border-border shadow-sm">
            <section aria-labelledby={`section-${section.id}-heading`} className="space-y-2">
                <header className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span
                            className={`mt-1.5 size-3 shrink-0 rounded-full border border-border ${colorClassName ?? 'bg-muted'}`}
                            aria-hidden="true"
                        />
                        <div className="min-w-0">
                            <h2
                                id={`section-${section.id}-heading`}
                                className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold leading-6"
                            >
                                <span className="break-words">{section.name}</span>
                                {section.isArchived ? (
                                    <Badge variant="secondary">Archived</Badge>
                                ) : null}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {section.categories.length}{' '}
                                {section.categories.length === 1 ? 'category' : 'categories'}
                            </p>
                        </div>
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger
                            aria-label={`More actions for section ${section.name}`}
                            className="inline-flex size-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent active:bg-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:transition-none"
                        >
                            <MoreVertical aria-hidden="true" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent positionerProps={{ align: 'end' }}>
                            <DropdownMenuItem onClick={() => onEditSection(section)}>
                                <Pencil aria-hidden="true" />
                                Edit section
                            </DropdownMenuItem>
                            {!section.isArchived ? (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={() => setIsConfirmOpen(true)}
                                        className="text-destructive focus:text-destructive"
                                    >
                                        <Archive aria-hidden="true" />
                                        Archive section
                                    </DropdownMenuItem>
                                </>
                            ) : null}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </header>
                <CategoryList
                    categories={section.categories}
                    sectionColor={section.color}
                    onEditCategory={onEditCategory}
                    onArchiveCategory={onArchiveCategory}
                />
            </section>

            <ConfirmDialog
                open={isConfirmOpen}
                onOpenChange={setIsConfirmOpen}
                title="Archive section?"
                description={
                    <>
                        This will archive <strong>{section.name}</strong> and all categories in it.
                        Existing transactions and budgets will remain associated with those
                        categories.
                    </>
                }
                confirmLabel="Archive"
                pendingLabel="Archiving..."
                errorFallback="Unable to archive section. Please try again."
                variant="destructive"
                onConfirm={() => onArchiveSection(section)}
            />
        </Card>
    )
}
