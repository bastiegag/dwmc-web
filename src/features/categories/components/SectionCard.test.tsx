import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { createCategory, createSectionWithCategories } from '@/test/fixtures/domain'
import { render, screen } from '@/test/utils/render'

import { SectionCard } from './SectionCard'

describe('SectionCard', () => {
    it('renders the section and categories and edits from the pencil button', async () => {
        const user = userEvent.setup()
        const section = createSectionWithCategories(
            [
                createCategory({ name: 'Groceries' }),
                createCategory({ id: 'cat-2', name: 'Dining out' }),
            ],
            { name: 'Food and household essentials' },
        )
        const onEditSection = vi.fn()
        const onAddCategory = vi.fn()

        render(
            <SectionCard
                section={section}
                onEditSection={onEditSection}
                onAddCategory={onAddCategory}
                onEditCategory={vi.fn()}
            />,
        )

        expect(
            screen.getByRole('heading', { name: 'Food and household essentials' }),
        ).toBeInTheDocument()
        expect(screen.getByText('2 categories')).toBeInTheDocument()
        expect(screen.getByText('Groceries')).toBeInTheDocument()
        expect(screen.getByText('Dining out')).toBeInTheDocument()

        const editButton = screen.getByRole('button', {
            name: 'Edit section Food and household essentials',
        })
        expect(editButton).toHaveClass('min-h-11', 'min-w-11')
        await user.click(editButton)
        expect(onEditSection).toHaveBeenCalledWith(section)
        await user.click(
            screen.getByRole('button', { name: 'Add category to Food and household essentials' }),
        )
        expect(onAddCategory).toHaveBeenCalledWith(section.id)
    })

    it('protects system section and category records while keeping category creation available', async () => {
        const user = userEvent.setup()
        const category = createCategory({ isSystem: true })
        const section = createSectionWithCategories([category], { isSystem: true })
        const onEditSection = vi.fn()
        const onAddCategory = vi.fn()
        const onEditCategory = vi.fn()

        render(
            <SectionCard
                section={section}
                onEditSection={onEditSection}
                onAddCategory={onAddCategory}
                onEditCategory={onEditCategory}
            />,
        )

        expect(screen.getByText('Protected section')).toBeInTheDocument()
        expect(screen.getByText('Groceries is a protected category.')).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Edit section Food' })).not.toBeInTheDocument()
        expect(
            screen.queryByRole('button', { name: 'Edit category Groceries' }),
        ).not.toBeInTheDocument()
        await user.click(screen.getByRole('button', { name: 'Add category to Food' }))
        expect(onAddCategory).toHaveBeenCalledWith(section.id)
        expect(onEditSection).not.toHaveBeenCalled()
        expect(onEditCategory).not.toHaveBeenCalled()
        expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })
})
