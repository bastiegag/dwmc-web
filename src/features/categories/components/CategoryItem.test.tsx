import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor, within } from '@/test/utils/render'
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

        render(
            <CategoryItem
                category={category}
                sectionColor="success"
                onEdit={onEdit}
                onArchive={vi.fn()}
            />,
        )

        expect(screen.getByText(category.name)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: `Edit category ${category.name}` })).toBeVisible()
        expect(screen.queryByRole('menuitem', { name: 'Archive category' })).not.toBeInTheDocument()
        expect(document.querySelector('svg.lucide-house[aria-hidden="true"]')).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: `Edit category ${category.name}` }))
        expect(onEdit).toHaveBeenCalledWith(category)
    })

    it('marks archived categories and omits the archive action', async () => {
        const user = userEvent.setup()
        const category = createCategory({ isArchived: true })

        render(
            <CategoryItem
                category={category}
                sectionColor="success"
                onEdit={vi.fn()}
                onArchive={vi.fn()}
            />,
        )

        expect(screen.getByText('Archived')).toBeInTheDocument()
        await user.click(
            screen.getByRole('button', { name: `More actions for category ${category.name}` }),
        )
        expect(screen.queryByRole('menuitem', { name: 'Archive category' })).not.toBeInTheDocument()
    })

    it('keeps archive failures in the confirmation dialog', async () => {
        const user = userEvent.setup()
        const onArchive = vi.fn().mockRejectedValue(new Error('Archive failed'))
        const category = createCategory()

        render(
            <CategoryItem
                category={category}
                sectionColor="success"
                onEdit={vi.fn()}
                onArchive={onArchive}
            />,
        )

        await user.click(
            screen.getByRole('button', { name: 'More actions for category Groceries' }),
        )
        await user.click(await screen.findByRole('menuitem', { name: 'Archive category' }))
        const dialog = screen.getByRole('alertdialog')
        expect(dialog).toHaveTextContent(
            'Existing transactions and budgets will remain associated with it.',
        )
        await user.click(within(dialog).getByRole('button', { name: 'Archive' }))

        expect(await within(dialog).findByRole('alert')).toHaveTextContent('Archive failed')
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
        expect(onArchive).toHaveBeenCalledTimes(1)
    })

    it('prevents duplicate archive requests and dismissals while pending', async () => {
        const user = userEvent.setup()
        let finishArchive: (() => void) | undefined
        const onArchive = vi.fn(
            () =>
                new Promise<void>((resolve) => {
                    finishArchive = resolve
                }),
        )
        const category = createCategory()

        render(
            <CategoryItem
                category={category}
                sectionColor="success"
                onEdit={vi.fn()}
                onArchive={onArchive}
            />,
        )

        const menuTrigger = screen.getByRole('button', {
            name: 'More actions for category Groceries',
        })
        await user.click(menuTrigger)
        await user.click(await screen.findByRole('menuitem', { name: 'Archive category' }))
        const dialog = screen.getByRole('alertdialog')
        const confirmButton = within(dialog).getByRole('button', { name: 'Archive' })
        await user.click(confirmButton)
        await waitFor(() => expect(confirmButton).toBeDisabled())

        await user.keyboard('{Escape}')
        await user.click(document.body)
        expect(screen.getByRole('alertdialog')).toBeInTheDocument()
        expect(onArchive).toHaveBeenCalledTimes(1)

        finishArchive?.()
        await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
        expect(menuTrigger).toHaveFocus()
    })
})
