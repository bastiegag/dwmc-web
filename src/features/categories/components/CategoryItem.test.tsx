import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@/test/utils/render'
import { createCategory } from '@/test/fixtures/domain'
import { CategoryItem } from './CategoryItem'

describe('CategoryItem', () => {
    it('renders the selected icon and edits the category from its full-row button', async () => {
        const user = userEvent.setup()
        const category = createCategory({
            name: 'A very long household category name',
            icon: 'house',
        })
        const onEdit = vi.fn()

        render(<CategoryItem category={category} sectionColor="success" onEdit={onEdit} />)

        expect(screen.getByText(category.name)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: `Edit category ${category.name}` })).toBeVisible()
        expect(screen.queryByRole('menu')).not.toBeInTheDocument()
        expect(document.querySelector('svg.lucide-house[aria-hidden="true"]')).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: `Edit category ${category.name}` }))
        expect(onEdit).toHaveBeenCalledWith(category)
    })

    it('marks archived categories while keeping the row edit action available', async () => {
        const user = userEvent.setup()
        const category = createCategory({ isArchived: true })
        const onEdit = vi.fn()

        render(<CategoryItem category={category} sectionColor="success" onEdit={onEdit} />)

        expect(screen.getByText('Archived')).toBeInTheDocument()
        await user.click(
            screen.getByRole('button', { name: `Edit category ${category.name} (archived)` }),
        )
        expect(onEdit).toHaveBeenCalledWith(category)
    })
})
