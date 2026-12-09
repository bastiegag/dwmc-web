import { LockKeyhole, Pencil, Plus } from 'lucide-react'

import { Button, Card } from '@/components/ui'

import type { SectionWithCategories } from '@/features/categories/types'

import { getSemanticColorClassName, isSemanticColor } from '@/shared/semantic-colors'

import { CategoryList } from './CategoryList'

type SectionCardProps = {
    section: SectionWithCategories
    onEditSection: (section: SectionWithCategories) => void
    onAddCategory: (sectionId: string) => void
    onEditCategory: (category: SectionWithCategories['categories'][number]) => void
}

export const SectionCard = ({
    section,
    onEditSection,
    onAddCategory,
    onEditCategory,
}: SectionCardProps) => {
    const colorClassName = isSemanticColor(section.color)
        ? getSemanticColorClassName(section.color)
        : undefined

    return (
        <Card className="min-w-0">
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
                                {section.isSystem ? (
                                    <span className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
                                        <LockKeyhole className="size-3.5" aria-hidden="true" />
                                        <span className="sr-only">Protected section</span>
                                    </span>
                                ) : null}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {section.categories.length}{' '}
                                {section.categories.length === 1 ? 'category' : 'categories'}
                            </p>
                        </div>
                    </div>

                    {!section.isSystem ? (
                        <Button
                            type="button"
                            variant="link"
                            icon
                            className="min-h-11 min-w-11 shrink-0"
                            aria-label={`Edit section ${section.name}`}
                            onClick={() => onEditSection(section)}
                        >
                            <Pencil aria-hidden="true" />
                        </Button>
                    ) : null}
                </header>
                <CategoryList
                    categories={section.categories}
                    sectionColor={section.color}
                    onEditCategory={onEditCategory}
                />
                <Button
                    type="button"
                    variant="link"
                    className="min-h-11 w-full justify-start"
                    aria-label={`Add category to ${section.name}`}
                    onClick={() => onAddCategory(section.id)}
                >
                    <Plus aria-hidden="true" />
                    Add category
                </Button>
            </section>
        </Card>
    )
}
