import type { Meta, StoryObj } from '@storybook/react-vite'
import { fn } from 'storybook/test'
import type { SectionWithCategories } from '@/features/categories/types/section.types'
import { CategorySelectionField } from './CategorySelectionField'

const sections: SectionWithCategories[] = [
    {
        id: 'everyday',
        name: 'Everyday',
        color: 'primary',
        isArchived: false,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [
            {
                id: 'groceries',
                name: 'Groceries',
                icon: 'shopping-cart',
                sectionId: 'everyday',
                isArchived: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
            {
                id: 'dining',
                name: 'Dining',
                icon: 'utensils',
                sectionId: 'everyday',
                isArchived: false,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    },
    {
        id: 'archived',
        name: 'Archived',
        color: 'secondary',
        isArchived: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
        categories: [
            {
                id: 'old-category',
                name: 'Old category',
                icon: 'gift',
                sectionId: 'archived',
                isArchived: true,
                createdAt: '2026-01-01T00:00:00.000Z',
                updatedAt: '2026-01-01T00:00:00.000Z',
            },
        ],
    },
]

const meta = {
    title: 'Design System/Form Fields/Category Selection Field',
    component: CategorySelectionField,
    tags: ['autodocs'],
    args: {
        id: 'category',
        label: 'Category',
        sections,
        value: 'groceries',
        onValueChange: fn(),
    },
} satisfies Meta<typeof CategorySelectionField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const MobileDrawer: Story = {
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const DesktopSelect: Story = {
    parameters: { viewport: { defaultViewport: 'desktop' } },
}

export const OptionalNoCategory: Story = {
    args: { includeNoCategory: true, value: null, label: 'Category (optional)' },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}

export const Invalid: Story = {
    args: { error: 'Choose a category.' },
    parameters: { viewport: { defaultViewport: 'smallMobile' } },
}
